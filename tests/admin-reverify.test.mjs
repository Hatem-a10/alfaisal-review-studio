import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('a stale owner sign-in is refreshed in place with an emailed code, then retried once',()=>{
 const s=read('public/admin-control-center.mjs');
 assert.match(s,/if\(!response\.ok&&data\.reauthenticate===true&&!retried&&await reverifyIdentity\(globalThis.Clerk,data.emailChallenge\)\)return request\(path,options,true\)/);
 assert.match(s,/session\.startVerification\(\{level:'first_factor'\}\)/);
 assert.match(s,/session\.prepareFirstFactorVerification\(\{strategy:'email_code',emailAddressId\}\)/);
 assert.match(s,/session\.attemptFirstFactorVerification\(\{strategy:'email_code',code:/);
 assert.match(s,/attempt\?\.status!=='complete'/);
 assert.match(s,/session\.getToken\(\{skipCache:true\}\)/);
});

test('the server still requires a recent first-factor verification for owner step-up',()=>{
 const s=read('lib/admin-control.mjs');
 assert.match(s,/if\(env\.REVIEW_STUDIO_OWNER_REAUTH==='1'\)return user\.recentReauth===true;/);
 assert.match(s,/reauthenticate:true\},428\)/);
 assert.match(read('lib/managed-auth.mjs'),/age>=0&&age<10/);
});

test('signed-out sync no longer opens the ChatGPT sign-in dialog',()=>{
 assert.doesNotMatch(read('public/student-profile.mjs'),/Sign in with ChatGPT|signin-with-chatgpt/);
 assert.match(read('public/profile-entry.js'),/function signedOut\(\)\{authenticated=false\}/);
 assert.doesNotMatch(read('public/index.html'),/id="syncSignIn" href="\/signin-with-chatgpt/);
});

import {ownerReverify} from '../lib/admin-control.mjs';
import {betterAuthChallenge} from '../public/admin-control-center.mjs';

const account={email:'owner@example.test',id:'synthetic-owner'};
const env={REVIEW_STUDIO_AUTH_PROVIDER:'better-auth',REVIEW_STUDIO_OWNER_REAUTH:'1',MAIL_FROM:'test@example.test',RESEND_API_KEY:'synthetic'};
test('a stale Better Auth owner gets an email challenge without any credentials',async()=>{
 const owner={email:account.email,subject:account.id};
 const stale=ownerReverify(env,owner);
 assert.equal(stale.status,428);
 assert.equal(stale.headers.get('cache-control'),'no-store');
 assert.deepEqual((await stale.json()).emailChallenge,account);
 assert.equal(ownerReverify(env,{...owner,recentReauth:true}),null);
 assert.equal((await ownerReverify({...env,MAIL_FROM:''},owner).json()).emailChallenge,undefined);
});

test('Better Auth confirms the same account before sending and after signing in',async()=>{
 const posts=[];
 let current=account;
 const challenge=await betterAuthChallenge(account,async(path,options)=>{
  assert.equal(options.credentials,'same-origin');
  if(options.body)posts.push([path,JSON.parse(options.body)]);
  return Response.json({user:current});
 });
 await challenge.send();
 await challenge.verify('123456');
 assert.deepEqual(posts,[
  ['/api/auth/email-otp/send-verification-otp',{email:account.email,type:'sign-in'}],
  ['/api/auth/sign-in/email-otp',{email:account.email,otp:'123456'}]
 ]);
 current={...account,id:'another'};
 await assert.rejects(challenge.verify('123456'),/account changed/);
 assert.equal(posts.length,2);
});

test('a rejected code or different session cannot authorize a retry',async()=>{
 for(const failure of ['rejected','changed']){
  let submitted=false;
  const challenge=await betterAuthChallenge(account,async(path)=>{
   if(path.endsWith('sign-in/email-otp')){
    submitted=true;
    if(failure==='rejected')return Response.json({}, {status:400});
    return Response.json({user:account});
   }
   return Response.json({user:submitted?{...account,id:'other'}:account});
  });
  await assert.rejects(challenge.verify('123456'),/Check the code|account changed/);
 }
});
