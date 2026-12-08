import assert from 'node:assert/strict';
import test from 'node:test';
import {bookletRepeatCount,groupBookletRepeats} from '../public/booklet-repeats.mjs';
import {bookletAnnotation,bookletEntry,previousBooklet,resolveBookletNavigation,selectBooklet} from '../public/phase2-practice-core.mjs';
import {bookletRepeatBadge} from '../public/phase2-practice.mjs';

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
