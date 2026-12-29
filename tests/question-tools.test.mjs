import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=readFileSync(new URL('../public/question-tools.js',import.meta.url),'utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(src,ctx);
const core=ctx.QuestionToolsCore;
const q={id:'q1',question:'Which <i>ion</i>\tcrosses?',options:['Na+','K+','Cl−'],answer:1,explanation:'Potassium leaks out.\nAt rest.'};

test('an Anki card has the stem and options on the front and the escaped answer and explanation on the back',()=>{
 const c=core.ankiCard(q);
 assert.equal(c.front,'Which ion crosses?<br><br>A. Na+<br>B. K+<br>C. Cl−');
 assert.equal(c.back,'<b>B. K+</b><br><br>Potassium leaks out.<br>At rest.');
 assert.doesNotMatch(c.front+c.back,/\t/);
 const cut=core.ankiCard({...q,removedChoices:[0]});
 assert.match(cut.front,/<br>A\. K\+<br>B\. Cl−$/);assert.match(cut.back,/^<b>A\. K\+<\/b>/);
});

test('the Anki import file declares tab separation, HTML and a deck, one note per line',()=>{
 const file=core.ankiFile([q,{...q,id:'q2',question:'a & b'}]);
 const lines=file.trim().split('\n');
 assert.deepEqual(lines.slice(0,4),['#separator:tab','#html:true','#deck:Alfaisal.Review · missed questions','#notetype:Basic']);
 assert.equal(lines.length,6);assert.ok(lines.slice(4).every(l=>l.split('\t').length===2));
 assert.match(lines[5],/^a &amp; b/);
});

test('timing finds slow wrong answers and quick wrong answers against the average',()=>{
 const exam={questions:[{},{},{},{}],answers:{0:1,1:0,2:0,3:1},xp:{activeMs:{0:10000,1:90000,2:2000,3:30000}}};
 const t=core.timing(exam,(_,a)=>a===1);
 assert.equal(t.avg,33000);
 assert.equal(t.slowWrong.map(r=>r.i).join(),'1');
 assert.equal(t.quickWrong.map(r=>r.i).join(),'2');
 assert.equal(core.seconds(90000),'1 min 30 s');assert.equal(core.seconds(4400),'4 s');
});

test('notes and flags merge by their own timestamps and a cleared note cannot return from an older copy',()=>{
 const a={q:{note:'old',noteAt:'2026-01-01T00:00:00Z',flagged:true,flagAt:'2026-01-03T00:00:00Z'}};
 const m=core.mergeNotes(a,{q:{note:'new',noteAt:'2026-01-02T00:00:00Z',flagged:false,flagAt:'2026-01-02T00:00:00Z'}});
 assert.equal(m.q.note,'new');assert.equal(m.q.flagged,true);
 const cleared=core.mergeNotes({q:{note:'x',noteAt:'2026-01-01T00:00:00Z'}},{q:{note:'',noteAt:'2026-01-02T00:00:00Z'}});
 assert.equal(cleared.q.note,'');
 assert.equal(core.mergeNotes(cleared,{q:{note:'x',noteAt:'2026-01-01T00:00:00Z'}}).q.note,'');
});

test('question tools stay out of an active timed mock and the overlay ignores typing and the exam screen',()=>{
 assert.match(src,/prefix==='mock'&&!finished\)return html/);
 assert.match(src,/e\.target\.closest\?\.\('input,textarea,select/);
 assert.match(src,/xp-exam-active/);
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('question-tools.js')>html.indexOf('smart-review.js'));
});
