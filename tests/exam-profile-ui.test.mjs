import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {runInNewContext} from 'node:vm';
const read=f=>fs.readFileSync('public/'+f,'utf8');
test('Examplify hides explanations until an explicitly checked past-paper answer or Cheat Mode reveal',()=>{
 const s=read('examplify-mode.js'),question=s.slice(s.indexOf('function question(){'),s.indexOf('function hasAttachment'));
 const gate=question.indexOf('${checked||cheatEnabled()&&d.showAnswer');
 assert.ok(gate>0);
 assert.match(question.slice(0,gate),/checked=isOriginal\(\)&&paperAnswerChecked\(q.id\)/);
 const strict=question.slice(0,gate);
 for(const hint of ['repeatBadge','repeatLabel','sourceRefs','sourceExplanation','reviewedExplanation','q.kind','q.reasons','q.explanation'])assert.ok(!strict.includes(hint),hint);
 assert.ok(question.includes('highlighted(q.question'));
 assert.ok(question.includes('q.options.map'));
 assert.match(question.slice(gate),/xp-answer-reveal/);
 const paper=read('original-exams.js'),logic=paper.slice(paper.indexOf('let paperMode='),paper.indexOf('function paperAnswerTiming('));
 const originalRun={startedAt:'attempt-1',answers:{q:0}};
 const check=runInNewContext(logic+";({checkPaperAnswer,paperAnswerChecked,paperAfterEach,enable:()=>{paperMode='each'}})",{originalRun,saveOriginalRun:()=>{},localStorage:{getItem:()=> 'end'}});
 const q={id:'q',options:['A','B']};
 assert.equal(check.checkPaperAnswer(q),false,'explicit end mode never checks a question early');
 const defaultMode=runInNewContext(logic+';paperAfterEach()',{originalRun,localStorage:{getItem:()=>null}});assert.equal(defaultMode,true,'new previous-paper sessions default to after each');
 check.enable();
 assert.equal(check.paperAnswerChecked(q.id),false,'choosing an option alone does not reveal the key');
 assert.equal(check.checkPaperAnswer(q),true);
 assert.equal(check.paperAnswerChecked(q.id),true);
 assert.equal(check.paperAnswerChecked('another'),false);
 assert.deepEqual({...originalRun.checked},{q:0},'a checked answer is saved with the attempt');
 delete originalRun.checked;
 assert.equal(check.paperAnswerChecked(q.id),false,'feedback does not carry to another attempt');
});
test('optional profile preferences and profile reset preserve progress stores',()=>{const s=read('student-profile.mjs'),reset=s.slice(s.indexOf('export function groups'),s.indexOf('function appearance'));assert.match(reset,/Reset profile/);assert.match(reset,/setup\(\{reset:true,\.\.\.StudentProfile\.reviewSetupContext\(\)\}\)/);assert.match(reset,/if\(p\)\{await StudentProfile\.addSetupReviews\(p\)/);assert.match(reset,/labGroup/);assert.match(reset,/englishFrequency/);assert.doesNotMatch(reset,/localStorage\.removeItem|StudyVault|location.reload|state\s*=|planStudent|newStudentPlan/)});
test('stepped onboarding covers profile, class, appearance and review progress, and reset can be cancelled',()=>{const s=read('student-profile.mjs');assert.match(s,/mountGradientPicker\(bar,/);assert.match(s,/data-appearance/);assert.match(s,/const steps=\[\['you','You'\],\['class','Class'\],\['look','Look'\],\.\.\.\(items\.length\?\[\['progress','Reviews'\]\]:\[\]\)\]/);assert.match(s,/if\(step<sections\.length-1\)\{show\(step\+1\);return\}/);assert.match(s,/name="englishEnabled"/);assert.match(s,/data-review-options/);assert.match(s,/Go to Home/);assert.match(s,/settings.theme=settings.theme/);assert.match(s,/settings\.accentPalette=g\.id;settings\.accent=g\.b\}else settings\.accentAuto=true;applyTheme\(\)/);assert.match(s,/accentPalette:settings\.accentPalette\}/);assert.match(s,/finish\(null\)/);assert.match(s,/if\(reset\)cancel\(\)/);assert.match(read('student-profile.css'),/student-appearance.*display:flex/)});


test('paper undo clears the checked answer, keeps other answers and cannot modify a completed attempt',()=>{
 const paper=read('original-exams.js'),logic=paper.slice(paper.indexOf('let paperMode='),paper.indexOf('function paperAnswerTiming('));
 const originalRun={startedAt:'run',answers:{q:0,other:1}};let saved=0;
 const api=runInNewContext(logic+';({checkPaperAnswer,undoPaperAnswer,paperWasLast,paperAnswerChecked})',{originalRun,localStorage:{getItem:()=>null},originalAnswerCount:()=>{},saveOriginalRun:()=>saved++});
 assert.equal(api.checkPaperAnswer({id:'q',options:['A','B']}),true);assert.equal(api.paperWasLast('q'),true);
 assert.equal(api.undoPaperAnswer('q'),true);assert.deepEqual(originalRun.answers,{other:1});assert.equal(api.paperAnswerChecked('q'),false);assert.equal(api.paperWasLast('q'),false);assert.equal(saved,2);
 originalRun.finishedAt='finished';assert.equal(api.undoPaperAnswer('other'),false);assert.deepEqual(originalRun.answers,{other:1});
});
