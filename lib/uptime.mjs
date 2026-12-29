// Checks the live site from the staging Worker's timer, because GitHub skips most runs of a 15-minute schedule and because
// this keeps working when the live Worker is broken. Two failed checks in a row email the owners; so does the recovery.
import {mailConfigured,sendMail} from './mail.mjs';
const SITE='https://alfaisal.review',STATE='uptime/state.json';

/** One look at the public sign-in pages and, through `check=database`, the live database. Returns '' when healthy. */
export async function probe(fetcher=fetch,now=Date.now()){
 const get=(path,init)=>fetcher(SITE+path+(path.includes('?')?'&':'?')+'uptime='+now,{redirect:'manual',signal:AbortSignal.timeout(20000),...init});
 try{
  const [root,signIn,config]=await Promise.all([get('/'),get('/auth/sign-in'),get('/auth/config?check=database')]);
  if(config.status===503&&(await config.clone().json().catch(()=>null))?.database===false)return 'The database is not answering.';
  if(root.status!==303||!(root.headers.get('location')||'').includes('/auth/sign-in'))return 'The home page answered '+root.status+' instead of sending visitors to sign in.';
  if(signIn.status!==200)return 'The sign-in page answered '+signIn.status+'.';
  if(config.status!==200||!await config.json().then(x=>!!x,()=>false))return 'The app answered '+config.status+' or an unreadable reply.';
  return '';
 }catch(error){return error?.name==='TimeoutError'?'The site took longer than 20 seconds to answer.':'The site could not be reached.'}
}

export async function checkUptime(env,now=Date.now(),{fetcher=fetch,mail=sendMail}={}){
 const problem=await probe(fetcher,now),at=new Date(now).toISOString();
 const saved=await env.BUCKET.get(STATE),before=saved?await saved.json():{failures:0};
 const failures=problem?before.failures+1:0;
 let {since,alerted}=before;
 if(problem&&!before.failures)since=at;
 // The flag is saved only after the mail went out, so a failed send is tried again at the next check.
 const notify=(subject,text)=>notifyOwners(env,subject,text,mail);
 const riyadh=iso=>new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})+' Riyadh time';
 try{
  if(failures>=2&&!alerted){await notify('Alfaisal.Review is down',problem+'\n\nFirst seen: '+riyadh(since)+'.\nSite: '+SITE+'\n\nIf a release caused it, run the Production rollback workflow on GitHub.');alerted=true}
  else if(!problem&&alerted){await notify('Alfaisal.Review is working again','The site is answering normally.\n\nIt was down from '+riyadh(since)+' to '+riyadh(at)+'.');alerted=false}
 }catch(error){console.error('uptime email failed',error?.message)}
 const state=problem||alerted?{failures,since,alerted,problem}:{failures:0};
 if(!saved||JSON.stringify(state)!==JSON.stringify(before))await env.BUCKET.put(STATE,JSON.stringify(state));
 return state;
}

export async function notifyOwners(env,subject,text,mail=sendMail){
  if(!mailConfigured(env))throw Error('Email is not set up');
  const ids=[env.REVIEW_STUDIO_OWNER_USER_ID,...(env.REVIEW_STUDIO_CO_OWNER_IDS||'').split(',')].map(x=>x?.trim()).filter(Boolean);
  const {results}=await env.DB.prepare('SELECT DISTINCT email FROM "user" WHERE id IN ('+ids.map(()=>'?').join()+')').bind(...ids).all();
  if(!results.length)throw Error('No owner email found');
  for(const {email} of results)await mail(env,{to:email,subject,text});
}
