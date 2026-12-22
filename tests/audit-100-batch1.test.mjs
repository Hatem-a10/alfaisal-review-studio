import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const load=name=>fs.readFileSync('public/'+name,'utf8');

test('a two-part transcript starts with its first half',()=>{
 const find=vm.runInNewContext(load('library-list.js')+';libraryMaterials');
 const item={id:'GIT-A5',course:'GIT',sourceIds:['b','a']};
 const sources=[['b','A3 · Transcript · B'],['a','A3 · Transcript · A']].map(([id,name])=>({id,name,course:'GIT',kind:'Lecture transcript',lectureIds:['GIT-A5'],topicIds:['GIT-A5'],url:'/'+id+'.pdf'}));
 const found=find(item,{...item,sources:['b','a']},sources).transcript.map(entry=>entry.source.id);
 assert.deepEqual([...found],['a','b']);
});

test('a save problem reaches the page after 30 seconds and leaves with the next cloud save',()=>{
 const code=load('schedule-ui.js'),start=code.indexOf('let unsavedTimer'),end=code.indexOf('function showUnsaved');
 let due=null,shown=0,alert=null;
 const ctx={setTimeout:(f,ms)=>{assert.equal(ms,30000);due=f;return 1},clearTimeout:()=>{due=null},showUnsaved:()=>{shown++;alert={remove:()=>{alert=null}}},document:{getElementById:()=>alert}};
 const watch=vm.runInNewContext(code.slice(start,end)+';watchUnsaved',ctx);
 watch(true,false,'Cloud unavailable');watch(false,false,'Syncing…');watch(true,false,'Cloud unavailable');
 assert.equal(shown,0);due();assert.equal(shown,1);
 watch(false,true,'Cloud saved');assert.equal(alert,null);
 watch(true,false,'Sign in');watch(false,true,'Cloud saved');assert.equal(due,null);
});

test('a practical lists its own course files',()=>{
 const code=load('learn-nest.js'),start=code.indexOf(' function labFiles(m){'),end=code.indexOf(' function ospePage(c)');
 const asked=[],ctx={window:{reviewTermPack:c=>{asked.push(c)}},labSource:()=>[{id:'h',name:'Handout.pdf',url:'/h.pdf'}],libraryLookup:c=>({c}),libraryDocuments:()=>[],libraryMaterials:()=>({transcript:[]}),libraryDocumentURL:s=>s.url};
 const files=vm.runInNewContext(code.slice(start,end)+';labFiles',ctx)({id:'REN-LAB-1',course:'REN'});
 assert.deepEqual(asked,['REN']);assert.equal(files[0].url,'/h.pdf');
});
