import test from 'node:test';
import assert from 'node:assert/strict';
import {checkUptime,probe} from '../lib/uptime.mjs';

const site=({root=303,config=200,database=true}={})=>async url=>{
 const path=new URL(url).pathname;
 if(path==='/')return new Response(null,{status:root,headers:{location:'https://alfaisal.review/auth/sign-in'}});
 return path==='/auth/config'?Response.json({database},{status:config}):new Response('page');
};
function env(){
 const objects=new Map();
 return {RESEND_API_KEY:'k',MAIL_FROM:'a@example.test',REVIEW_STUDIO_OWNER_USER_ID:'one',REVIEW_STUDIO_CO_OWNER_IDS:'two, three',
  BUCKET:{get:async k=>objects.has(k)?{json:async()=>JSON.parse(objects.get(k))}:null,put:async(k,v)=>{objects.set(k,v)}},
  DB:{prepare:sql=>({bind:(...ids)=>({all:async()=>{assert.match(sql,/IN \(\?,\?,\?\)/);assert.deepEqual(ids,['one','two','three']);return {results:[{email:'owner@example.test'}]}}})})}};
}

test('the probe names what is wrong, and an older live version without the database answer still counts as healthy',async()=>{
 assert.equal(await probe(site()),'');
 assert.equal(await probe(async url=>new URL(url).pathname==='/auth/config'?Response.json({provider:'better-auth'}):site()(url)),'');
 assert.match(await probe(site({config:503,database:false})),/database/);
 assert.match(await probe(site({root:500})),/500/);
 assert.match(await probe(async()=>{throw Error('dns')}),/could not be reached/);
});

test('owners get one email after two failures in a row and one on recovery, and a failed send is retried',async()=>{
 const e=env(),sent=[],five=300000;let refuse=true;
 const mail=async(_env,message)=>{if(refuse)throw Error('mail down');sent.push(message.subject)};
 const run=(n,options)=>checkUptime(e,Date.UTC(2026,11,23)+n*five,{fetcher:site(options),mail});
 await run(0,{root:500});await run(1);assert.deepEqual(sent,[],'one bad check is not an outage');
 await run(2,{root:500});assert.equal((await run(3,{root:500})).alerted,undefined);
 refuse=false;await run(4,{root:500});await run(5,{root:500});
 assert.deepEqual(sent,['Alfaisal.Review is down']);
 await run(6);await run(7);assert.deepEqual(sent,['Alfaisal.Review is down','Alfaisal.Review is working again']);
});
