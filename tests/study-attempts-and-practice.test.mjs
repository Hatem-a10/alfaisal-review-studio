import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mergeAttemptEntries, originalAttemptId, recentAttempts} from '../public/attempt-history.mjs';
import {bookletMatchesLecture, decodeEntities, instructorLectureIds, sourcePracticeQuestion} from '../public/learning-practice-sources.mjs';

test('completed mocks and past papers share a five-attempt list with older starred exceptions',()=>{
 const rows=Array.from({length:7},(_,i)=>({
  id:i%2===0?'mock:'+i:originalAttemptId({setId:'paper-1',startedAt:'start-'+i}),
  at:new Date(2026,10,i+1).toISOString(),
 }));
 const stars={[rows[0].id]:{starred:true,at:'2026-11-08'},[rows[4].id]:{starred:true,at:'2026-11-08'}};
 assert.deepEqual(recentAttempts([rows[4],...rows],stars),[...rows.slice(2).reverse(),rows[0]]);
 const unstarred=mergeAttemptEntries(stars,{[rows[0].id]:{starred:false,at:'2026-11-09'}});
 assert.deepEqual(recentAttempts(rows,unstarred),rows.slice(2).reverse());
 assert.equal(mergeAttemptEntries(unstarred,stars)[rows[0].id].starred,false);
});

test('booklet mapping uses explicit lecture and repeated-source associations',()=>{
 assert.equal(bookletMatchesLecture({lectureIds:['CVP-P1']},'CVP-P1'),true);
 const renal={group:'P3 & P4: Glomerular filtration',sourceLocations:[{section:'P2: Clearance'}]};
 for(const id of ['REN-P2','REN-P3','REN-P4'])assert.equal(bookletMatchesLecture(renal,id),true);
 assert.equal(bookletMatchesLecture(renal,'REN-P1'),false);
 assert.equal(bookletMatchesLecture({group:'P3: Glomerular filtration I & P4: Glomerular filtration II'},'REN-P4'),true);
 assert.equal(bookletMatchesLecture({group:'A6: The Anatomy of the Kidney II'},'REN-A4'),true);
 assert.equal(bookletMatchesLecture({group:'A6: The Anatomy of the Kidney II',sourceLocations:[{section:'A6'}]},'REN-A6'),false);
 assert.equal(bookletMatchesLecture({group:'A4: Histological organization of the Kidney & A5: Histology of the Nephron'},'REN-A6'),true);
 assert.equal(bookletMatchesLecture({group:'MOL 10: Cell membranes'},'MOL-1'),false);
 assert.equal(bookletMatchesLecture({group:'MOL 10: Cell membranes'},'MOL-10'),true);
});

test('instructor questions follow their own verified lecture mappings and preserve source keys',()=>{
 const first={id:'ren-19-anzhelika-635616-018ac149c0196457',source:'ren-19-anzhelika-635616',answer:1,acceptedAnswers:[0,1],options:['A','B'],figures:[{image:'/figure.jpg'}]};
 const second={id:'ren-19-anzhelika-635616-88113a1852c1a689',source:first.source};
 assert.deepEqual(instructorLectureIds(first),['REN-P3']);
 assert.deepEqual(instructorLectureIds(second),['REN-P4']);
 assert.deepEqual(instructorLectureIds({...first,source:'other'}),[]);
 const converted=sourcePracticeQuestion(first,'REN-P3','Anzhelika’s Questions');
 assert.equal(converted.id,first.id);
 assert.equal(converted.answer,1);
 assert.deepEqual(converted.acceptedAnswers,[0,1]);
 assert.equal(converted.figures,first.figures);
 assert.equal(converted.preserveOptionOrder,true);
 assert.deepEqual(converted.reasons,['','']);
});

test('imported question text shows real characters instead of HTML entities',()=>{
 const q=sourcePracticeQuestion({id:'x',question:'Which is &quot;myogenic&quot;?',options:['Ca- channels','&quot;funny&quot; channels','Na&#43; &amp; K&#x2B;'],explanation:'It&#39;s &lt;fast&gt;',reasons:['','&quot;funny&quot; is I&#8203;f','']},'REN-P1','Anzhelika’s Questions');
 assert.equal(q.question,'Which is "myogenic"?');
 assert.deepEqual(q.options,['Ca- channels','"funny" channels','Na+ & K+']);
 assert.equal(q.explanation,"It's <fast>");
 assert.equal(q.reasons[1],'"funny" is I\u200bf');
 assert.equal(decodeEntities('A &unknown; &amp;quot; B'),'A &unknown; &quot; B');
 assert.equal(decodeEntities(undefined),undefined);
});

test('Renal booklet sections with older session numbers use the current lesson titles',()=>{
 const match=(group,legacy,code)=>bookletMatchesLecture({group,sourceLocations:[{section:legacy}]},'REN-'+code);
 const cases=[
  ['P7: Urine Concentration and Dilution','P7',['P7','P8'],['P9']],
  ['P8: Regulation of Volume and ion-Concentrations in ECF & ICF','P8',['P9'],['P7','P8','P10']],
  ['P9; P10; P11: Acid and Base and Buffering; Acid/Base Buffering & Compensations I & II','P9',['P10','P11','P12'],['P8','P9','P13']],
  ['P12: Bladder Structure and Micturition','P12',['P13'],['P12']],
  ['A15: Medical Images in Renal Anatomy','A15',['A16'],['A15']],
 ];
 for(const [group,legacy,expected,excluded] of cases){
  for(const code of expected)assert.ok(match(group,legacy,code),group+' should match '+code);
  for(const code of excluded)assert.equal(match(group,legacy,code),false,group+' should not match '+code);
 }
});
