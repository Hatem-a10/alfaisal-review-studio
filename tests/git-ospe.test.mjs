import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGitOspe} from '../public/git-ospe.mjs';
import {workspaceRoute} from '../public/course-workspace-core.mjs';
import {practicalResumeEntries} from '../public/study-next-core.mjs';
import {OspeCore} from '../public/ospe-core.mjs';

test('GIT stations load from the private pack, and doubtful keys stay out of timed circuits',async t=>{
 const real=globalThis.fetch;t.after(()=>{globalThis.fetch=real});
 const parts=[{prompt:'Name A.',answer:'Stomach'}];
 const pack={version:1,stations:[
  {id:'a',category:'dry',title:'A',page:2,image:'data:image/webp;base64,AAAA',imageTask:{width:10,height:10,masks:[],arrows:[]},parts},
  {id:'b',category:'wet',title:'B',page:3,note:'Check this key.',hold:true,parts},
 ]};
 globalThis.fetch=async()=>({ok:true,json:async()=>pack});
 const loaded=await loadGitOspe();
 assert.equal(loaded.stations[0].parts[0].marks,1);
 assert.equal(loaded.stations[1].correction,'Check this key.');
 assert.deepEqual(OspeCore.circuit(loaded.stations,20,90).slots,[{station:'a'}]);
 globalThis.fetch=async()=>({ok:true,json:async()=>({version:1,stations:[{...pack.stations[0],imageTask:null}]})});
 await assert.rejects(loadGitOspe());
 globalThis.fetch=async()=>({ok:false});
 await assert.rejects(loadGitOspe());
});

test('GIT stations have their own address and resume entry; MOL 2 has none',()=>{
 assert.deepEqual(workspaceRoute('#git/ospe'),{course:'GIT',view:'ospe'});
 assert.equal(workspaceRoute('#mol125/ospe'),null);
 const at=new Date().toISOString();
 const draft={id:'r',at,startedAt:at,seconds:90,slots:[{station:'a'}]};
 assert.deepEqual(practicalResumeEntries({drafts:{'ospe-current:GIT':draft,'ospe-current':draft}}).map(x=>x.course).sort(),['CVP','GIT']);
});
