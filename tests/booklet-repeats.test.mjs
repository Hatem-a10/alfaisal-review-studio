import assert from 'node:assert/strict';
import test from 'node:test';
import {bookletRepeatCount,groupBookletRepeats,groupBookletVariants} from '../public/booklet-repeats.mjs';
import {bookletAnnotation,bookletEntry,bookletGroupEntry,previousBooklet,resolveBookletNavigation,selectBooklet} from '../public/phase2-practice-core.mjs';
import {bookletCheckResult,bookletRepeatBadge,bookletVersionPicker} from '../public/phase2-practice.mjs';

const stem='Which response is most likely to occur when the pressure in the renal artery rises suddenly during the initial phase of this described laboratory experiment?';
const first={id:'first',type:'mcq',page:2,number:5,group:'P1',discipline:'Physiology',
 question:stem,options:['Increased resistance','Increased filtration','Decreased resistance'],answer:0,
 sourceLocations:[{page:2,section:'P1',number:5},{page:6,section:'P1',number:12}]};
const copy={...first,id:'copy',page:13,number:6,group:'P2',discipline:'Anatomy',
 question:stem.replace('laboratory','physiology'),options:[first.options[2],first.options[0],first.options[1]],
 answer:1,legacyChoices:{old:[1,0,2]},sourceLocations:undefined};

test('repeat groups retain source appearances, use one study card and show the total occurrence count',()=>{
 const pack={questions:[first,copy]};
 const before=structuredClone(pack);
 const grouped=groupBookletRepeats(pack);
 const [question]=grouped.questions;
 assert.equal(grouped.questions.length,1);
 assert.equal(grouped.counts.mcq,1);
 assert.equal(question.id,'first');
 assert.deepEqual(question.sourceLocations.map(loc=>loc.page),[2,6,13]);
 assert.equal(bookletRepeatCount(question),3);
 assert.match(bookletRepeatBadge(question),/title="Appears 3 times in the source booklet">×3</);
 assert.equal(bookletRepeatBadge(copy),'');
 assert.match(bookletRepeatBadge(groupBookletRepeats({questions:[first]}).questions[0]),/×2/);
 assert.equal(groupBookletRepeats(pack),grouped);
 assert.deepEqual(pack,before);
});

test('conflicting answer keys, figures, case context or written rubrics stay in separate questions',()=>{
 const variants=[
  {...copy,answer:0},
  {...copy,acceptedAnswers:[1,2]},
  {...copy,figures:[{image:'/different.jpg'}]},
  {...copy,contextQuestionIds:['earlier-subpart']},
  {...copy,caseText:'Different patient'},
  {...copy,options:['Increased resistance','Another choice','Decreased resistance'],answer:0},
 ];
 for(const variant of variants)assert.equal(groupBookletRepeats({questions:[first,variant]}).questions.length,2);
 const written={id:'written',type:'saq',page:2,question:'Identify the structure at A.',printedAnswer:'Cortex'};
 const imageQuestion={...written,id:'ospe',type:'ospe'};
 assert.equal(groupBookletRepeats({questions:[written,{...written,id:'w2',page:7}]}).questions.length,1);
 assert.equal(groupBookletRepeats({questions:[written,{...written,id:'w2',printedAnswer:'Medulla'},imageQuestion]}).questions.length,3);
});

test('saved copy results, reordered selections, flags, notes and navigation carry to the grouped question',()=>{
 const {questions}=groupBookletRepeats({questions:[first,copy]});
 const [question]=questions;
 const entries={old:{answer:0,correct:true,completed:true,at:'2026-12-01'}};
 const annotations={copy:{flagged:true,flagAt:'2026-12-01'},old:{note:'Study this again',noteAt:'2026-12-02'}};
 const nav={bookletViewId:'copy',bookletHistory:['old','first'],bookletRandomOrder:['copy','old'],
  filter:'completed',bookletDiscipline:'Anatomy',booklet:entries,bookletAnnotations:annotations};
 const before=structuredClone(nav);
 const state=resolveBookletNavigation(questions,nav);
 assert.equal(bookletEntry(question,entries).answer,0);
 assert.equal(bookletAnnotation(question,annotations).note,'Study this again');
 assert.equal(selectBooklet(questions,state).question.id,'first');
 assert.equal(selectBooklet(questions,{...state,filter:'flagged'}).list.length,1);
 assert.equal(selectBooklet(questions,{...state,filter:'unanswered'}).list.length,0);
 assert.deepEqual(state.bookletRandomOrder,['first']);
 assert.deepEqual(state.bookletHistory,['first']);
 assert.equal(previousBooklet(questions,state).bookletViewId,'first');
 assert.deepEqual(nav,before);
});

test('a reviewed Renal family uses Main while preserving every variant and its independent grade',()=>{
 const alternative={...copy,question:stem,options:['Increased resistance','Increased filtration','Reduced perfusion'],answer:2,
  figures:[{image:'/alternative.jpg'}],sourceLocations:undefined};
 const other={...first,id:'unrelated',question:'Another question'};
 const source=[alternative,other,first];
 const [group,next]=groupBookletVariants(source,[['first','copy']]);
 assert.equal(group.id,'first');
 assert.equal(next.id,'unrelated');
 assert.deepEqual(group.bookletVersions,[first,alternative]);
 assert.equal(bookletRepeatCount(group),3);
 const entries={copy:bookletCheckResult(alternative,2)};
 assert.equal(bookletCheckResult(first,2).correct,false);
 assert.equal(bookletGroupEntry(group,entries).correct,true);
 assert.equal(bookletEntry(group.bookletVersions[0],entries),undefined);
 assert.equal(bookletEntry(group.bookletVersions[1],entries).answer,2);
 const state=resolveBookletNavigation([group,next],{filter:'completed',booklet:entries,bookletViewId:'copy'});
 assert.equal(state.bookletViewId,'first');
 assert.deepEqual(selectBooklet([group,next],state).list,[group]);
 assert.deepEqual(selectBooklet([group,next],{...state,filter:'flagged',bookletAnnotations:{copy:{flagged:true,flagAt:'2026-12-01'}}}).list,[group]);
 const html=bookletVersionPicker(group,alternative,'/source.pdf',entries);
 assert.match(html,/<summary[^>]+Question versions[^>]*>.*×3/);
 assert.match(html,/data-booklet-version="first" aria-pressed="false">Main/);
 assert.match(html,/data-booklet-version="copy" aria-pressed="true">Alternative 1 · p\. 13 · Correct/);
 assert.match(html,/href="\/source\.pdf#page=13"/);
 assert.equal(source.length,3);
 assert.equal(source[0].figures[0].image,'/alternative.jpg');
});

test('an incomplete or rewritten family never hides its remaining source questions',()=>{
 const changed={...copy,question:'A replacement question asks something else.'};
 assert.deepEqual(groupBookletVariants([first,changed],[['first','copy']]),[first,changed]);
 assert.deepEqual(groupBookletVariants([first],[['first','copy']]),[first]);
});

test('standalone Renal groups choice-only variants and gives changed keys or contexts their own cards',()=>{
 const main={...first,id:'ren-booklet-p34-q51'};
 const alternative={...first,id:'ren-booklet-p34-q53',page:13,options:['Increased resistance','Decreased filtration'],sourceLocations:undefined};
 const distinct={...alternative,id:'ren-booklet-p35-q57',page:15,answer:1,caseText:'Different experimental setup'};
 const pack={questions:[main,alternative,distinct]};
 const standalone=groupBookletRepeats(pack,'REN');
 const lesson=groupBookletRepeats(pack,'REN',{lesson:true});
 assert.deepEqual(standalone.questions.map(q=>q.id),[main.id,distinct.id]);
 assert.deepEqual(standalone.questions[0].bookletVersions.map(q=>q.id),[main.id,alternative.id]);
 assert.equal(standalone.questions[1],distinct);
 assert.deepEqual(lesson.questions[0].bookletVersions.map(q=>q.id),[main.id,distinct.id,alternative.id]);
 const progress={bookletViewId:distinct.id,booklet:{[distinct.id]:{answer:1,correct:true,completed:true}}};
 const resumed=resolveBookletNavigation(standalone.questions,progress);
 assert.equal(selectBooklet(standalone.questions,resumed).question.id,distinct.id);
 assert.equal(bookletGroupEntry(standalone.questions[0],progress.booklet),undefined);
});

test('reviewed Renal written repeats retain one card, both source IDs and prior self-check progress',()=>{
 const main={id:'ren-booklet-b19-ospe-p264-2',type:'ospe',page:264,question:'Name X and Y.',
  figures:[{image:'/clear.jpg'}],lectureIds:['REN-A7'],sourceExplanation:'Two junctions.'};
 const duplicate={...main,id:'ren-booklet-ospe-p284-1',page:284,question:'Identify the marked junctions.',
  figures:[{image:'/older-crop.jpg'}],lectureIds:['REN-A16']};
 const distinct={...main,id:'separate-station',figures:[{image:'/another.jpg'}]};
 const pack={questions:[duplicate,distinct,main]};
 const {questions,counts}=groupBookletRepeats(pack,'REN');
 assert.deepEqual(questions.map(q=>q.id),[main.id,distinct.id]);
 assert.deepEqual(questions[0].lectureIds,['REN-A7','REN-A16']);
 assert.deepEqual(questions[0].sourceLocations.map(location=>location.page),[264,284]);
 assert.equal(counts.ospe,2);
 const saved={completed:true,correct:true,answer:'My written answer'};
 assert.deepEqual(bookletGroupEntry(questions[0],{[duplicate.id]:saved}),saved);
 assert.equal(resolveBookletNavigation(questions,{bookletViewId:duplicate.id}).bookletViewId,main.id);
 assert.equal(groupBookletRepeats(pack,'MOL').counts.ospe,3);
 assert.equal(pack.questions.length,3);
});

test('MOL near-identical retyped questions group with the same key; a different key stays separate',()=>{
 const base={id:'a',type:'mcq',page:1,number:1,question:'A double-stranded RNA genome from a virus contains 15% uracil. What is the percentage of guanine in this genome?',options:['35','15','30','70'],answer:0};
 const retyped={...base,id:'b',page:2,question:base.question.replace('percentage','percent-age').replace('What','what'),options:['35','25','15','70']};
 const otherKey={...base,id:'c',page:3,options:['35','15','30','70'],answer:2};
 const grouped=groupBookletRepeats({questions:[base,retyped,otherKey]},'MOL');
 assert.deepEqual(grouped.questions.map(q=>q.id),['a','c']);
 assert.equal(bookletRepeatCount(grouped.questions[0]),2);
 assert.equal(groupBookletRepeats({questions:[base,retyped]},'REN').questions.length,2);
});

test('owner totals count a booklet repeat and its legacy copies once, just like Practice',async()=>{
 const {bookletCounts}=await import('../lib/admin-booklet-progress.mjs');
 assert.deepEqual(bookletCounts({questions:[first,copy]},'MOL',{first:{completed:true,correct:false},old:{completed:true,correct:true}}),
  {course:'MOL',solved:1,attempted:1,total:1,selfChecked:0});
});
