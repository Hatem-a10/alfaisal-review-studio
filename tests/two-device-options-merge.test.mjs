import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const T=Date.parse('2026-12-21T18:00:00Z'),iso=ms=>new Date(ms).toISOString();
function device(){
 const data=new Map();
 const Storage=function(){};Storage.prototype.getItem=k=>data.get(k)??null;Storage.prototype.setItem=(k,v)=>{data.set(k,String(v))};Storage.prototype.removeItem=k=>{data.delete(k)};
 const context=createContext({Storage,localStorage:new Storage()});
 runInContext(read('question-tools.js'),context);
 return runInContext(read('study-vault.js')+'\nStudyVault',context);
}
const vault=device(),plain=v=>JSON.parse(JSON.stringify(v));
const copy=(value,at)=>({version:1,stores:{options:{value,at:iso(at)}}});
// Whichever copy is handed over first, and whichever was touched last, both devices end with the same answers.
const both=(a,b)=>{const one=vault.merge(copy(a,T),copy(b,T+9)),two=vault.merge(copy(b,T+9),copy(a,T));assert.deepEqual(plain(one),plain(two));return plain(one.stores.options.value)};

test('review cards from both devices survive, each with its latest answer',()=>{
 const phone={spacedReview:{v:1,cards:{a:{last:5,due:50},b:{last:9,due:90},c:{last:7,due:70}}}},laptop={spacedReview:{v:1,cards:{b:{last:2,due:20,l:'GIT-A1'},d:{last:3,due:30}}}};
 assert.deepEqual(both(phone,laptop).spacedReview.cards,{a:{last:5,due:50},b:{last:9,due:90,l:'GIT-A1'},c:{last:7,due:70},d:{last:3,due:30}});
});
test('an undone review card stays gone until its question is answered again',()=>{
 const undone={spacedReview:{v:1,cards:{},removed:{a:10}}};
 assert.deepEqual(both(undone,{spacedReview:{v:1,cards:{a:{last:9}}}}).spacedReview.cards,{});
 assert.deepEqual(both(undone,{spacedReview:{v:1,cards:{a:{last:11}}}}).spacedReview.cards,{a:{last:11}});
});
test('half-finished sets keep the answers from both devices, and a finished set is not reopened',()=>{
 const a={questionSetProgress:{'A1|__all':{t:5,a:{q1:{c:0},q2:{c:1}}},'A2|__all':{t:4,a:{z:{c:1}}},'A3|__all':{t:8,r:8,a:{}}}};
 const b={questionSetProgress:{'A1|__all':{t:9,a:{q2:{c:3},q3:{c:2}}},'A3|__all':{t:6,a:{old:{c:1}}}}};
 const sets=both(a,b).questionSetProgress;
 assert.deepEqual(sets['A1|__all'].a,{q1:{c:0},q2:{c:3},q3:{c:2}});
 assert.deepEqual(sets['A2|__all'].a,{z:{c:1}});
 assert.deepEqual(sets['A3|__all'],{t:8,r:8,a:{}});
});
test('question notes merge by their own time and a deleted note stays deleted',()=>{
 const a={questionNotes:{q:{note:'kept',noteAt:iso(T)},gone:{note:'',noteAt:iso(T+5)}}},b={questionNotes:{p:{flagged:true,flagAt:iso(T)},gone:{note:'old',noteAt:iso(T)}}};
 const notes=both(a,b).questionNotes;
 assert.equal(notes.q.note,'kept');assert.equal(notes.p.flagged,true);assert.equal(notes.gone.note,'');
});
test('any other saved map keeps entries from both devices without a rule of its own',()=>{
 const merged=both({futureMap:{a:1},learnCourses:{CVP:true},formulaPractice:{round:1,answers:{x:1}},trackingSince:'2026-11-01'},{futureMap:{b:2},learnCourses:{REN:false},formulaPractice:{round:2,answers:{y:2}},trackingSince:'2026-12-21'});
 assert.deepEqual(merged.futureMap,{a:1,b:2});assert.deepEqual(merged.learnCourses,{CVP:true,REN:false});
 assert.deepEqual(merged.formulaPractice,{round:2,answers:{x:1,y:2}});assert.equal(merged.trackingSince,'2026-11-01');
});
test('automatic daily stamps are saved without making an old copy the newest',()=>{
 const own=device();own.set('options',{goal:20});
 const before=own.snapshot().stores.options.at;
 for(const end=Date.now()+5;Date.now()<end;);
 own.set('options',{goal:20,stamp:1},{automatic:true});
 assert.equal(own.snapshot().stores.options.at,before);assert.equal(own.read('options').stamp,1);
 own.set('options',{goal:40,stamp:1});
 assert.notEqual(own.snapshot().stores.options.at,before);
});
test('a sync refreshes the wrong answers and mock history even while a study page is held still',()=>{
 const code=read('study-workflows.js');
 assert.match(code,/if\(window\.studySessionStable\)\{window\.studySessionRefreshPending=true;hydrateAnswerLists\(\);return\}/);
 const body=code.slice(code.indexOf('function hydrateAnswerLists'),code.indexOf('function hydrateStudyStores'));
 const context=createContext({wrongBank:{entries:[],exams:[]},etHistory:[],ExamEngine:{usable:()=>true},StudyVault:{read:name=>name==='wrongBank'?{entries:[{question:{id:'q'},choice:1}],exams:[]}:[{id:'m',total:4,correct:2}]}});
 runInContext(body+'\nhydrateAnswerLists()',context);
 assert.equal(context.wrongBank.entries.length,1);assert.equal(context.etHistory.length,1);
});
