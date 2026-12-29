// Called after a synthetic sign-in in isolated-browser-smoke. No configurable target.
import assert from 'node:assert/strict';
export async function loadCheck(context,origin){
 assert.equal(origin,'https://localhost:8787');
 const paths=['/api/account-key','/api/progress','/staging/session'];
 for(const concurrency of [1,4,12]){
  const results=[],start=performance.now();
  await Promise.all(Array.from({length:concurrency},async(_,stream)=>{
   for(let i=0;i<12;i++){
    const path=paths[(stream+i)%paths.length],then=performance.now();
    const response=await context.request.get(origin+path,{maxRedirects:0,timeout:15000});
    try{
     assert.equal(response.status(),200,path+' failed with '+response.status());
     await response.json();
     results.push(performance.now()-then);
    }finally{await response.dispose()}
   }
  }));
  results.sort((a,b)=>a-b);
  console.log('Local synthetic load',JSON.stringify({concurrency,requests:results.length,
   p50Ms:Math.round(results[Math.ceil(results.length*.5)-1]),p95Ms:Math.round(results[Math.ceil(results.length*.95)-1]),
   requestsPerSecond:Math.round(1000*results.length/(performance.now()-start))}));
 }
}
