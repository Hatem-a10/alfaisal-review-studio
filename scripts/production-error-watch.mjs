// Watches production Worker errors after a release and flags a spike.
//
//   node scripts/production-error-watch.mjs [--since <ISO time>] [--minutes 15] [--worker review-studio-production]
//
// Reads only aggregated counts (requests, errors by outcome) from the Cloudflare GraphQL Analytics API:
// no request URLs, headers, logs or account data. Compares the window after the release with the hour
// before it. Exits 1 on a spike so the workflow run fails and GitHub notifies the owner. It never rolls back.
// Needs CLOUDFLARE_API_TOKEN with "Account Analytics: Read" and CLOUDFLARE_ACCOUNT_ID. Without that
// permission it prints a warning and exits 0, so a missing permission never fails a release.
import {fileURLToPath} from 'node:url';
import {appendFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

// A spike: at least MIN_ERRORS errors, and an error rate above both the floor and RATIO x the hour before.
export const RULES={minErrors:5,floorRate:0.005,ratio:3};

export function assessErrors(before,after,rules=RULES){
 const rate=w=>w.requests>0?w.errors/w.requests:0;
 const baseline=rate(before),current=rate(after);
 const threshold=Math.max(rules.floorRate,baseline*rules.ratio);
 const spike=after.errors>=rules.minErrors&&current>threshold;
 return {spike,baselineRate:baseline,currentRate:current,threshold};
}

const QUERY=`query($account:String!,$script:String!,$start:Time!,$end:Time!){viewer{accounts(filter:{accountTag:$account}){
 workersInvocationsAdaptive(limit:100,filter:{scriptName:$script,datetime_geq:$start,datetime_leq:$end}){sum{requests errors}dimensions{status}}}}}`;

export async function windowCounts({token,account,script,start,end,fetchImpl=fetch}){
 const response=await fetchImpl('https://api.cloudflare.com/client/v4/graphql',{method:'POST',
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify({query:QUERY,variables:{account,script,start:start.toISOString(),end:end.toISOString()}})});
 const body=await response.json().catch(()=>({}));
 if(!response.ok||body.errors?.length)throw Object.assign(Error('Analytics query failed: '+(body.errors?.map(e=>e.message).join('; ')||response.status)),{auth:response.status===401||response.status===403||/auth|permission/i.test(JSON.stringify(body.errors||''))});
 const rows=body.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive||[];
 const out={requests:0,errors:0,byStatus:{}};
 for(const r of rows){out.requests+=r.sum.requests;out.errors+=r.sum.errors;if(r.sum.errors)out.byStatus[r.dimensions.status]=(out.byStatus[r.dimensions.status]||0)+r.sum.errors}
 return out;
}

async function main(){
 const args=Object.fromEntries(process.argv.slice(2).reduce((a,v,i,all)=>(v.startsWith('--')&&a.push([v.slice(2),all[i+1]]),a),[]));
 const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID;
 const script=args.worker||'review-studio-production',minutes=Number(args.minutes||15);
 const since=args.since?new Date(args.since):new Date();
 if(!token||!account){console.log('::warning::Error watch skipped: CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing.');return}
 if(Number.isNaN(since.getTime())||!(minutes>0&&minutes<=120))throw Error('Bad --since or --minutes');
 const end=new Date(since.getTime()+minutes*60000);
 let before;
 try{before=await windowCounts({token,account,script,start:new Date(since.getTime()-3600000),end:since})}
 catch(error){if(error.auth){console.log('::warning::Error watch skipped: the Cloudflare token needs "Account Analytics: Read". '+error.message);return}throw error}
 console.log(`Hour before release: ${before.errors} errors / ${before.requests} requests`);
 let after,verdict;
 // Analytics lag by a minute or two, so keep polling until the window has closed and settled.
 while(true){
  const now=new Date(),done=now.getTime()>=end.getTime()+120000;
  after=await windowCounts({token,account,script,start:since,end:now<end?now:end});
  verdict=assessErrors(before,after);
  console.log(`${now.toISOString()} since release: ${after.errors} errors / ${after.requests} requests (${(verdict.currentRate*100).toFixed(2)}%, alert above ${(verdict.threshold*100).toFixed(2)}%)`);
  if(verdict.spike||done)break;
  await delay(Math.min(180000,Math.max(5000,end.getTime()+120000-now.getTime())));
 }
 const lines=['### Error watch after release',
  `- Window: ${since.toISOString()} + ${minutes} min on \`${script}\``,
  `- Hour before: ${before.errors} errors / ${before.requests} requests (${(verdict.baselineRate*100).toFixed(2)}%)`,
  `- Since release: ${after.errors} errors / ${after.requests} requests (${(verdict.currentRate*100).toFixed(2)}%)`,
  `- Errors by outcome: ${Object.entries(after.byStatus).map(([k,v])=>k+' '+v).join(', ')||'none'}`,
  verdict.spike?'- **Error spike.** Check Workers logs, then roll back if needed: Actions > Production rollback (see docs/cloudflare/ROLLBACK.md).':'- No spike.'];
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
 console.log(lines.join('\n'));
 if(verdict.spike){console.log('::error::Error spike on '+script+' after the release.');process.exitCode=1}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main();
