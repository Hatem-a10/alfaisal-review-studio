'use strict';
/* Examplify-style practice presentation. The existing exam engine owns grading and time. */
(()=>{
 const preferenceKey=KEY+'-examplify-style',themeKey=KEY+'-examplify-theme';
 let examTheme='dark';try{examTheme=localStorage.getItem(themeKey)==='light'?'light':'dark'}catch{}
 let cheat=false;try{cheat=localStorage.getItem(KEY+'-exam-cheat')==='1'}catch{}
 let lastActiveAt=Date.now(),tool='',filter='all',highlightTool='',ink='yellow',hidden=false,reviewing=false,calc='0',calcFresh=true,colorMenu=false,notices=false,lastQuestionKey=null,calcView='classic',angleMode='DEG',inverse=false;
 let preferred=false;try{preferred=localStorage.getItem(preferenceKey)==='1'}catch{}
 const colors={red:'#ffc2bd',yellow:'#fff29a',green:'#b9efc1',blue:'#bde6ff',pink:'#fac4df'};
 if(colors[typeof etExam!=='undefined'?etExam?.xp?.ink:null])ink=etExam.xp.ink;
 const penColors={red:'#e64c4c',yellow:'#edff00',green:'#70ec57',blue:'#5ec9ff',pink:'#e23482'};
 const lightPenColors={red:'#df1735',yellow:'#d2bd28',green:'#97d416',blue:'#205e9b',pink:'#d71967'};
 const activePenColor=()=>examTheme==='light'?lightPenColors[ink]:penColors[ink];
 const deviceTime=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'});
 const annotationOutline=()=>examTheme==='dark'?'#f4f4ed':'#50565a';
 function penIcon(cursor=false){
  const body=cursor?'none':activePenColor();
  const outline=cursor?annotationOutline():examTheme==='dark'?'none':'#77714e';
  return `<svg viewBox="0 0 32 32" width="29" height="29" aria-hidden="true"><path d="M9 17.5 21.4 5l6.3 6.3L15.2 24l-4.4-.3-1.5-1.5Z" fill="${body}" stroke="${outline}" stroke-width="1.5" stroke-linejoin="round"/><path d="m9.3 21.5 5.1 3.4-3.4 2.3-6.2.8 2-4.3z" fill="${cursor?outline:body}" stroke="${outline}" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
 }
 function annotationCursor(){
  const erasing=highlightTool==='erase';
  const icon=(erasing?eraseIcon():penIcon(true)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  return `url('data:image/svg+xml,${encodeURIComponent(icon)}') ${erasing?'11 23':'4 25'}, text`;
 }
 function selectedAnswerIcon(){return '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.2 4.2L19 6.5"/></svg>'}
 function eraseIcon(){
  const outline=annotationOutline();
  return `<svg viewBox="0 0 32 32" width="29" height="29" aria-hidden="true"><path d="M17.5 4.4 27.6 14.5 17 25.1h-5.2L4.1 17.4Z" fill="none" stroke="${outline}" stroke-width="1.5" stroke-linejoin="round"/><path d="m4.1 17.4 5.9-5.9 10.1 10.1-3.1 3.5h-5.2Z" fill="${outline}"/><path d="M13 25.4h11.5" fill="none" stroke="${outline}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
 }
 function chevronIcon(){return '<svg viewBox="0 0 20 26" width="15" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 5 8 8-8 8"/></svg>'}
 function examEyeIcon(off){return `<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z" fill="currentColor"/><circle cx="12" cy="12" r="4" fill="var(--xp-option)"/><circle cx="12" cy="12" r="2" fill="currentColor"/>${off?'<path d="m3 3 18 18" stroke="var(--xp-option)" stroke-width="4"/><path d="m3 3 18 18" stroke="currentColor" stroke-width="2"/>':''}</svg>`}
 function palette(){return `<div class="xp-palette" role="group" aria-label="Highlighter colors">${Object.keys(colors).map(c=>`<button type="button" data-xp-color="${c}" aria-label="${c[0].toUpperCase()+c.slice(1)} highlighter" aria-pressed="${ink===c}" style="--swatch:${examTheme==='light'?lightPenColors[c]:penColors[c]}"><span></span></button>`).join('')}</div>`}
 let originalAdapterRun=null,originalAdapter=null,originalKeyboardChoice=null;
 function isOriginal(){return typeof originalRun!=='undefined'&&typeof etPracticeTab!=='undefined'&&view==='practice'&&etPracticeTab==='original'&&!!originalRun&&!originalRun.finishedAt&&(typeof visibleOriginalRun!=='function'||visibleOriginalRun())}
 function exam(){
   if(!isOriginal())return typeof etExam==='undefined'||globalThis.reviewCourseScope!=='CVP'&&globalThis.reviewArchivedStudyItem?.(etExam)?null:etExam;
   if(originalAdapterRun===originalRun&&originalAdapter&&originalAdapter.questions.length===originalRun.ids.length)return originalAdapter;
   const run=originalRun,questions=run.ids.map(id=>originalQuestionById(id)).filter(Boolean).map(q=>({...q,options:q.options||[],letters:q.letters||[],figures:q.figures||[]}));
   const answers=new Proxy({}, {get(_t,p){if(typeof p==='symbol')return undefined;return questions[Number(p)]?run.answers[questions[Number(p)].id]:undefined},set(_t,p,v){if(questions[Number(p)])run.answers[questions[Number(p)].id]=v;return true},deleteProperty(_t,p){if(questions[Number(p)])delete run.answers[questions[Number(p)].id];return true},ownKeys(){return questions.map((q,i)=>Object.prototype.hasOwnProperty.call(run.answers,q.id)?String(i):null).filter(x=>x!==null)},getOwnPropertyDescriptor(){return {configurable:true,enumerable:true}}});
   const xp=run.xp??={};xp.flags??={};
   originalAdapterRun=run;originalAdapter={questions,answers,flags:xp.flags,xp,get presentation(){return xp.presentation},set presentation(v){xp.presentation=v},get deadline(){return xp.deadline},get pausedAt(){return xp.pausedAt},get scope(){return examSetTitle(ORIGINAL_EXAMS.sets.find(s=>s.id===run.setId))},get finishedAt(){return run.finishedAt},original:true};return originalAdapter;
 }
 function answered(i){const e=exam(),v=e.answers[i],q=e.questions[i];return !!q&&(Number.isInteger(v)&&v>=0&&v<q.options.length||!q.options.length&&typeof v==='string'&&v.trim().length>0)}
 function countAnswered(){return exam().questions.reduce((n,_q,i)=>n+(answered(i)?1:0),0)}
 function remaining(){return Number.isFinite(exam().deadline)?ExamEngine.remaining(exam()):Infinity}
 function clockTarget(){return isOriginal()?originalRun.xp:etExam}
 function track(){const now=Date.now(),e=exam();if(e&&active()&&view==='practice'&&(isOriginal()||etPracticeTab==='mock')&&!hidden&&!reviewing&&!document.hidden&&document.hasFocus()&&!Number.isFinite(e.pausedAt))ExamEngine.addActiveTime(e,data().current,Math.min(2000,Math.max(0,now-lastActiveAt)));lastActiveAt=now}
 function questionAnswer(q){
  if(!q.options.length&&(q.reviewedExplanation||q.sourceExplanation||q.printedAnswer))return '<p><strong>Model answer</strong></p>';
  const choices=q.options.flatMap((option,index)=>ExamEngine.isCorrect(q,index)?[esc(q.letters?.[index]||String.fromCharCode(65+index))+'. '+esc(isOriginal()?originalOptionLabel(q,option):option)]:[]);
  return choices.length?'<p><strong>'+ (choices.length===1?'Correct answer: ':'Accepted answers: ')+choices.join(' / ')+'</strong></p>':'<p>No usable answer key is available; self-check this question.</p>';
 }
 function finish(reason){track();reviewing=false;hidden=false;tool='';filter='all';if(!isOriginal()){etFinishExam(reason);return}const run=originalRun;if(!run||run.finishedAt)return;run.finishedAt=new Date().toISOString();run.xp.reason=reason;run.xp.presentation='classic';delete run.xp.snapshotAnswers;saveOriginalRun();render();toast(reason==='expired'?'Time expired · answers are ready to review':'Answers revealed · assessment results are separate from lesson progress')}
 function cancel(){if(!isOriginal())return etCancelExam();if(!confirm('Cancel this exam view? Answers entered since opening it will be discarded; your earlier saved original-set answers will remain.'))return false;const run=originalRun;run.answers={...(run.xp.snapshotAnswers||{})};run.xp={presentation:'classic'};originalAdapterRun=null;originalAdapter=null;saveOriginalRun();render();return true}
 function cheatEnabled(){return !!(isOriginal()?originalRun.xp?.cheatMode:etExam?.cheatMode)}
 function unlockFromCalculator(expression){
  if(expression.trim()!=='6767'||!active()||tool!=='calculator'||remaining()<=0)return false;
  clockTarget().cheatMode=true;
  save();
  render();
  notify('Cheat Mode enabled for this practice attempt.');
  return true;
 }
 function active(){return view==='practice'&&(isOriginal()||etPracticeTab==='mock'&&!etMockLanding)&&!!exam()&&(!isOriginal()||exam().questions.length===originalRun.ids.length)&&!exam().finishedAt&&exam().presentation==='examplify'}
 function data(){const e=exam();e.xp??={};const d=e.xp;d.current=Number.isInteger(d.current)?Math.max(0,Math.min(e.questions.length-1,d.current)):0;d.strikes??={};d.highlights??={};d.textSize=Number.isFinite(d.textSize)?Math.max(14,Math.min(26,d.textSize)):18;return d}
 function save(){if(isOriginal())saveOriginalRun();else etSaveExam()}
 function notify(message){const n=$('#xpAlarmNotice');if(n){n.hidden=false;n.textContent=message}else toast(message)}
 function mode(on){track();lastQuestionKey=null;if(!exam())return;if(!on&&isOriginal())originalRun.classicPosition=instructorPosition=data().current;if(!on&&Number.isFinite(exam().pausedAt))ExamEngine.setPaused(clockTarget(),false);exam().presentation=on?'examplify':'classic';hidden=false;save();render()}
 const oldOriginalWorkspace=typeof originalWorkspace==='function'?originalWorkspace:null;
 if(oldOriginalWorkspace)originalWorkspace=function(){
   if(visibleOriginalRun()&&!originalRun.finishedAt&&originalRun.xp?.presentation==='examplify'&&originalRun.ids.every(originalQuestionById)){if(colors[originalRun.xp.ink])ink=originalRun.xp.ink;return markup()}
   let html=oldOriginalWorkspace();
   if(visibleOriginalRun()&&!originalRun.finishedAt){
    const deadline=originalRun.xp?.deadline;
    const timer=deadline?`<strong id="xpOriginalCountdown" role="timer" aria-label="Time remaining">${etTime(Math.max(0,Math.ceil((deadline-Date.now())/1000)))}</strong>`:`<button type="button" class="paper-clock" popovertarget="paperTimerSetup" aria-label="Optional Examplify timer" title="Optional Examplify timer"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button>
     <div popover id="paperTimerSetup"><label>Timer (minutes)<input id="xpOriginalMinutes" type="number" min="0" max="360" value="0" step="1"></label><button type="button" popovertarget="paperTimerSetup" popovertargetaction="hide">Done</button></div>`;
    const action=originalRun.xp?.snapshotAnswers?'Resume':'Open in';
    const launch=`<button type="button" data-xp-action="enter-original" class="primary" aria-label="${action} Examplify mode"><span>${action} </span>Examplify<span> mode</span></button>${timer}`;
    html=html.replace('<!--paper-launch-->',launch);
   }
   return html;
 };
 const oldPanel=etMockPanel;
 etMockPanel=function(){let html=oldPanel();if(!exam()||etMockLanding&&exam()?.finishedAt)html=html.replace('<!--mock-modes-->',`<label class="xp-mode-choice"><input type="checkbox" id="xpModePreference" ${preferred?'checked':''}><span>Examplify</span></label><label class="xp-mode-choice"><input type="checkbox" id="xpCheatPreference" ${cheat?'checked':''}><span>Cheat Mode</span></label>`);return html};
 const oldRunning=etRunningExam;
 etRunningExam=function(){if(!exam().presentation){exam().presentation=preferred?'examplify':'classic';save()}if(!active())return `<div class="xp-classic-switch"><button type="button" data-xp-action="enter">Open Examplify-style mode</button></div>`+oldRunning();return markup()};
 function highlighted(text,field){const ranges=data().highlights[data().current]?.[field]||[],edges=new Set([0,text.length]);ranges.forEach(r=>{if(Number.isInteger(r.start)&&Number.isInteger(r.end)){edges.add(Math.max(0,Math.min(text.length,r.start)));edges.add(Math.max(0,Math.min(text.length,r.end)))}});const sorted=[...edges].sort((a,b)=>a-b);return sorted.slice(0,-1).map((a,i)=>{const b=sorted[i+1],r=ranges.slice().reverse().find(r=>a>=r.start&&b<=r.end);return r?`<mark style="background:${colors[r.color]||colors.yellow}">${esc(text.slice(a,b))}</mark>`:esc(text.slice(a,b))}).join('')}
 function nav(){const run=exam(),position=data().current;return run.questions.map((q,i)=>{const v=run.answers[i],isAnswered=!!q&&(Number.isInteger(v)&&v>=0&&v<q.options.length||!q.options.length&&typeof v==='string'&&v.trim().length>0),flag=!!run.flags[i],current=i===position;if(filter==='flagged'&&!flag||filter==='unanswered'&&isAnswered||filter==='answered'&&!isAnswered)return '';return `<button type="button" data-xp-jump="${i}" class="${isAnswered?'xp-answered':''} ${current?'xp-current':''}" aria-current="${current?'step':'false'}" aria-label="Question ${i+1}, ${isAnswered?'answered':'unanswered'}${flag?', flagged':''}">${i+1}${flag?'<span class="xp-flag-marker" aria-hidden="true">⚑</span>':''}</button>`}).join('')||'<small>No questions match.</small>'}
 function question(){const d=data(),i=d.current,q=exam().questions[i],answer=exam().answers[i],struck=d.strikes[i]||[],letter=j=>q.letters?.[j]||String.fromCharCode(65+j),checked=isOriginal()&&paperAnswerChecked(q.id);return `<div class="xp-question-toolbar"><label class="xp-question-picker">Question <select id="xpQuestionPick" aria-label="Go to question">${exam().questions.map((_,j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1}</option>`).join('')}</select></label><button type="button" data-xp-action="flag" aria-keyshortcuts="F" aria-pressed="${!!exam().flags[i]}" class="xp-flag-button ${exam().flags[i]?'xp-flag-on':''}">${exam().flags[i]?'Unflag question':'Flag question'}</button><button type="button" class="xp-icon-button xp-pen" data-xp-action="highlight" aria-keyshortcuts="H" aria-pressed="${highlightTool==='highlight'}" aria-label="Highlighter" title="Highlighter · ${ink}">${penIcon()}</button><button type="button" class="xp-icon-button" data-xp-action="erase" aria-keyshortcuts="X" aria-pressed="${highlightTool==='erase'}" aria-label="Eraser" title="Eraser">${eraseIcon()}</button><div class="xp-palette-anchor"><button type="button" class="xp-icon-button xp-color-chevron" data-xp-action="colors" aria-expanded="${colorMenu}" aria-label="Choose highlighter color" title="Highlighter colors">${chevronIcon()}</button>${colorMenu?palette():''}</div><details class="xp-question-menu"><summary aria-label="Question options" title="Question options"><svg width="27" height="12" viewBox="0 0 27 12" aria-hidden="true" fill="currentColor"><circle cx="5" cy="6" r="3"/><circle cx="13.5" cy="6" r="3"/><circle cx="22" cy="6" r="3"/></svg></summary><div><button type="button" data-xp-action="clearAnswer" ${answered(i)?'':'disabled'}>Clear response</button><button type="button" data-xp-action="clearHighlights">Clear highlights</button><button type="button" data-xp-action="review">Review exam</button></div></details></div><article class="xp-question" data-question-id="${esc(q.id)}"${window.reviewReportAttrs?.(q,isOriginal()?{paper:originalRun.setId}:{})||''} data-question-context="active-exam" data-annotation-tool="${highlightTool}" style="--xp-text-size:${d.textSize}px${highlightTool?';--xp-annotation-cursor:'+esc(annotationCursor()):''}">${q.caseText?`<div class="xp-case" data-xp-text="case">${highlighted(q.caseText,'case')}</div>`:''}<h2 data-xp-text="stem">${highlighted(q.question,'stem')}</h2>${hasAttachment(q)&&tool!=='attachment'?`<button type="button" class="xp-open-attachment" data-xp-action="attachment">▣ Question attachment</button>`:''}<p class="xp-selection">${Number.isInteger(answer)?'Currently Selected: <strong>'+esc(letter(answer))+'</strong>':q.options.length?'Answers: '+esc(letter(0))+' - '+esc(letter(q.options.length-1)):'Written response'}</p>${q.options.length?`<div class="xp-options" role="radiogroup" aria-label="Answer choices">${q.options.map((o,j)=>`<div class="xp-option ${answer===j?'xp-selected':''} ${struck.includes(j)?'xp-eliminated':''}"><label><input type="radio" name="xp-answer-${i}" data-xp-answer="${j}" value="${j}" ${answer===j?'checked':''} ${checked||struck.includes(j)?'disabled':''}><span class="xp-letter">${esc(letter(j))}</span><span data-xp-text="option-${j}">${highlighted(isOriginal()?originalOptionLabel(q,o):o,'option-'+j)}</span></label><button type="button" class="xp-option-mark ${answer===j?'xp-option-mark-selected':''}" data-xp-eliminate="${j}" ${checked?'disabled':''} aria-pressed="${struck.includes(j)}" aria-label="${answer===j?'Selected answer; click to eliminate':struck.includes(j)?'Restore eliminated':'Eliminate'} option ${esc(letter(j))}">${answer===j?selectedAnswerIcon():examEyeIcon(struck.includes(j))}</button></div>`).join('')}</div>`:`<label class="xp-written-label">Your answer<textarea data-xp-written ${checked?'readonly':''} rows="6" maxlength="5000">${esc(typeof answer==='string'?answer:'')}</textarea></label>`}${checked||cheatEnabled()&&d.showAnswer?`<section class="xp-answer-reveal" role="status">${checked&&q.options.length&&Number.isInteger(q.answer)?`<p><strong>${ExamEngine.isCorrect(q,answer)?'Correct':'Review your answer'}</strong></p>`:''}${questionAnswer(q)}${isOriginal()&&/^(?:original-)?mol-/i.test(q.id)&&typeof originalOptionRationales==='function'?originalOptionRationales(q):''}${q.reviewedExplanation||q.explanation||q.sourceExplanation||(!q.options.length?q.printedAnswer:'')?`<p>${esc(q.reviewedExplanation||q.explanation||q.sourceExplanation||(!q.options.length?q.printedAnswer:''))}</p>`:''}</section>`:''}</article>`}
 function hasAttachment(q){return !!(q?.image||q?.figures?.length)}
 function syncAttachment(){const e=exam(),d=data(),q=e.questions[d.current],key=(isOriginal()?'original:'+originalRun.setId:'mock:'+e.id)+':'+d.current;if(lastQuestionKey!==key){lastQuestionKey=key;if(hasAttachment(q))tool='attachment';else if(tool==='attachment')tool=''}}
 function practiceNotice(){return `<section class="xp-notice-dialog" role="dialog" aria-modal="true" aria-label="Practice instructions"><h2>Practice instructions</h2><p>Your timer continues while this exam is hidden or while you use the Tool Kit. ${isOriginal()?'Original questions retain the supplied wording and printed keys. Questions without a usable key require self-checking.':'Unanswered questions are excluded from your score.'}</p><h3>Keyboard shortcuts</h3><ul><li><kbd>A–E</kbd> or <kbd>1–8</kbd>: select an answer</li><li><kbd>F</kbd>: flag or unflag the question</li><li><kbd>H</kbd>: toggle highlighter · <kbd>X</kbd>: toggle eraser</li><li><kbd>T</kbd>: open or close Tool Kit · <kbd>R</kbd>: review exam</li><li><kbd>Esc</kbd>: close instructions, review or tools</li><li><kbd>←</kbd> / <kbd>→</kbd>: move between questions</li><li><kbd>Enter</kbd>: go to the next question</li><li><kbd>?</kbd>: open these instructions</li></ul><p>Shortcuts pause while you type in a field or use a dialog.</p><button type="button" data-xp-action="closeNotice">Close</button></section>`}
 function calculatorMarkup(){
  const keys=[angleMode==='DEG'?'Radian':'Degrees','INV','AC',inverse?'asin':'sin',inverse?'acos':'cos',inverse?'atan':'tan','π','n!','log','ln','√','1/x','xʸ','7','8','9','(',')','4','5','6','×','÷','1','2','3','+','−','0','.','EE','Del','='];
  const keyboard=calcView==='keyboard';
  return `<div class="xp-calculator"><div class="xp-calc-mode" role="group" aria-label="Calculator mode"><button type="button" data-xp-calc-view="keyboard" aria-pressed="${keyboard}">Keyboard Friendly</button><button type="button" data-xp-calc-view="classic" aria-pressed="${!keyboard}">Classic</button></div>${keyboard?keyboardCalculator():`<div class="xp-calc-display"><small>${angleMode}</small><span>Ans=</span><output id="xpCalcDisplay" aria-live="polite">${esc(calc)}</output></div><div class="xp-calc-keys">${keys.map(k=>`<button type="button" data-xp-calc="${k}" ${k==='INV'?`aria-pressed="${inverse}"`:''}>${k}</button>`).join('')}</div>`}</div>`;
 }
 let keyboardCalc={expression:'',entries:[]};
 const calcUndo=[],calcRedo=[];
 const keyboardKeys=[
  ['(','('],[')',')'],['√','Square root'],['^','Power'],['÷','Divide'],
  ['7','7'],['8','8'],['9','9'],['×','Multiply'],
  ['4','4'],['5','5'],['6','6'],['−','Subtract'],
  ['1','1'],['2','2'],['3','3'],['+','Add'],
  ['0','0'],['.','Decimal point'],['ans','Last answer'],['=','Evaluate']
 ];
 const keyboardKeyFaces={'^':'a<sup>b</sup>','=':'↵'};
 function historyMarkup(){
  return keyboardCalc.entries.map(({expression,result})=>`<div><span>${esc(expression)}</span><output>${esc(result)}</output></div>`).join('');
 }
 function keyboardCalculator(){
  return `<div class="xp-keyboard-calculator">
   <div class="xp-calc-history" id="xpCalcHistory" role="log" aria-label="Calculation history">${historyMarkup()}</div>
   <input id="xpCalcInput" aria-label="Calculator expression" value="${esc(keyboardCalc.expression)}" maxlength="100" autocomplete="off" spellcheck="false">
   <div class="xp-calc-edit">
    <button type="button" data-xp-calc="undo" aria-label="Undo" ${calcUndo.length?'':'disabled'}>↶</button>
    <button type="button" data-xp-calc="redo" aria-label="Redo" ${calcRedo.length?'':'disabled'}>↷</button>
    <button type="button" data-xp-calc="clear-all" ${keyboardCalc.expression||keyboardCalc.entries.length?'':'disabled'}>Clear all</button>
    <button type="button" data-xp-calc="backspace" aria-label="Backspace" ${keyboardCalc.expression?'':'disabled'}>⌫</button>
   </div>
   <div class="xp-keyboard-keys">${keyboardKeys.map(([key,label])=>`<button type="button" data-xp-calc="${key}" class="${/^[0-9.]$/.test(key)?'xp-calc-number':''}" aria-label="${label}">${keyboardKeyFaces[key]||key}</button>`).join('')}</div>
  </div>`;
 }
 function rememberCalculation(state){
  calcUndo.push(keyboardCalc);
  if(calcUndo.length>100)calcUndo.shift();
  calcRedo.length=0;
  keyboardCalc=state;
 }
 function updateKeyboardCalculator({historyChanged=false,focus=false,caret}={}){
  const input=$('#xpCalcInput');
  if(!input)return;
  if(input.value!==keyboardCalc.expression)input.value=keyboardCalc.expression;
  if(focus){input.focus({preventScroll:true});if(caret!==undefined)input.setSelectionRange(caret,caret);}
  if(historyChanged){
   const history=$('#xpCalcHistory');
   history.innerHTML=historyMarkup();
   history.scrollTop=history.scrollHeight;
  }
  const editState={undo:!calcUndo.length,redo:!calcRedo.length,'clear-all':!keyboardCalc.expression&&!keyboardCalc.entries.length,backspace:!keyboardCalc.expression};
  Object.entries(editState).forEach(([key,disabled])=>{$('.xp-calc-edit [data-xp-calc="'+key+'"]').disabled=disabled});
 }
 function keyboardCalcKey(key){
  const {expression,entries}=keyboardCalc,input=$('#xpCalcInput');
  let caret=input.selectionStart,historyChanged=false;
  if(key==='undo'||key==='redo'){
   const [from,to]=key==='undo'?[calcUndo,calcRedo]:[calcRedo,calcUndo];
   if(!from.length)return;
   to.push(keyboardCalc);
   keyboardCalc=from.pop();
   caret=keyboardCalc.expression.length;
   historyChanged=keyboardCalc.entries!==entries;
  }else if(key==='clear-all'){
   rememberCalculation({expression:'',entries:[]});historyChanged=true;caret=0;
  }else if(key==='='){
   if(!expression.trim())return;
   let result;
   try{result=calculate(expression)}catch{result='Error'}
   const next=[...entries.slice(-99),{expression,result}];
   rememberCalculation({expression:result==='Error'?expression:'',entries:next});
   if(unlockFromCalculator(expression))return;
   historyChanged=true;caret=keyboardCalc.expression.length;
  }else{
   const end=input.selectionEnd;
   if(key==='backspace'&&caret===end)caret=Math.max(0,caret-1);
   const answer=entries.findLast(entry=>typeof entry.result==='number')?.result;
   if(key==='ans'&&answer===undefined)return;
   const insert=key==='backspace'?'':key==='ans'?(answer<0?'('+answer+')':String(answer)):key==='√'?'√(':key;
   const next=expression.slice(0,caret)+insert+expression.slice(end);
   if(next.length>100)return;
   if(next!==expression)rememberCalculation({expression:next,entries});
   caret+=insert.length;
  }
  updateKeyboardCalculator({historyChanged,focus:true,caret});
 }
 let toolkitWidth,toolkitDrag;
 function toolkitLimit(root){
  if(root.clientWidth<=760)return Math.max(160,root.clientWidth-65);
  return Math.max(260,Math.min(root.clientWidth*.6,root.clientWidth-(root.querySelector('.xp-nav')?.offsetWidth||0)-280));
 }
 function resizeToolkit(handle,width){
  const root=handle.closest('#xpExam');
  toolkitWidth=Math.max(160,Math.min(toolkitLimit(root),Math.round(width)));
  root.style.setProperty('--xp-toolkit-width',toolkitWidth+'px');
  handle.setAttribute('aria-valuenow',String(toolkitWidth));
  handle.setAttribute('aria-valuemax',String(toolkitLimit(root)));
 }
 document.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('.xp-toolkit-resize');
  if(!handle||event.button!==0)return;
  const width=handle.parentElement.clientWidth;
  toolkitDrag={id:event.pointerId,x:event.clientX,width};
  handle.setPointerCapture(event.pointerId);
  event.preventDefault();
 });
 document.addEventListener('pointermove',event=>{
  if(!toolkitDrag||event.pointerId!==toolkitDrag.id)return;
  const handle=event.target.closest('.xp-toolkit-resize');
  if(handle)resizeToolkit(handle,toolkitDrag.width+toolkitDrag.x-event.clientX);
 });
 document.addEventListener('lostpointercapture',event=>{
  if(event.pointerId===toolkitDrag?.id)toolkitDrag=null;
 });
 document.addEventListener('keydown',event=>{
  const handle=event.target.closest('.xp-toolkit-resize');
  if(!handle||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();event.stopImmediatePropagation();
  const width=handle.parentElement.clientWidth;
  resizeToolkit(handle,event.key==='Home'?160:event.key==='End'?Infinity:width+(event.key==='ArrowLeft'?24:-24));
 },true);
 function toolkit(){const d=data(),q=exam().questions[d.current],tabs=[['tools','Tools'],...(hasAttachment(q)?[['attachment','Question attachment']]:[]),['calculator','Calculators']];return `<section class="xp-toolkit" aria-label="Exam toolkit"><div class="xp-toolkit-resize" role="separator" aria-orientation="vertical" aria-label="Resize Tool Kit" tabindex="0" aria-valuemin="160" aria-valuenow="${toolkitWidth||350}"></div><div class="xp-tool-tabs">${tabs.map(([id,label])=>`<button type="button" data-xp-tool="${id}" aria-pressed="${tool===id}">${label}</button>`).join('')}</div><div class="xp-tool-content">${tool==='calculator'?calculatorMarkup():tool==='attachment'&&hasAttachment(q)?`<div class="xp-attachment-heading">Question #${d.current+1} attachment</div><div class="xp-figure-viewport">${q.image?`<img class="xp-zoom-image" src="${esc(q.image)}" alt="${esc(q.imageAlt||'Question figure')}">`:''}${(q.figures||[]).map(f=>`<figure><img class="xp-zoom-image" src="${esc(f.image)}" alt="${esc(f.label?'Option '+f.label+' figure':'Original question figure')}"><figcaption>${f.label?'Option '+esc(f.label)+' · ':''}Source page ${esc(f.page||q.page)}</figcaption></figure>`).join('')}</div><label class="xp-zoom-label">Zoom <input id="xpImageZoom" aria-label="Attachment zoom" type="range" min="50" max="250" value="100" step="10"></label>`:`<div class="xp-tools"><section><h3>Timers</h3><p><span class="xp-clock-icon">◷</span> <strong id="xpToolCountdown">${Number.isFinite(remaining())?etTime(remaining()):'Untimed'}</strong> <span>Time Remaining</span></p><details><summary>⊕ Add Alarm</summary><label>Remind me when minutes remain<input id="xpAlarm" type="number" min="1" max="360" value="${d.alarm||''}" placeholder="e.g. 5"></label></details>${cheatEnabled()?`<label class="xp-pause-row"><input id="xpPauseTimer" type="checkbox" ${Number.isFinite(exam().pausedAt)?'checked':''}><span>Pause timer</span></label>`:''}</section><section><h3>Adjust Text Size</h3><label class="xp-size-row"><span>Aa</span><input id="xpTextSize" aria-label="Question text size" type="range" min="14" max="26" value="${d.textSize}"><span>Aa</span></label><small id="xpSizeLabel">${d.textSize}px</small></section>${isOriginal()&&ORIGINAL_EXAMS.sources.find(s=>s.id===q.source)?.url?`<p class="xp-tool-note"><a href="${esc(ORIGINAL_EXAMS.sources.find(s=>s.id===q.source)?.url||'#')}#page=${esc(q.page||1)}" target="_blank" rel="noopener noreferrer">Open original source PDF · page ${esc(q.page||1)} ↗</a></p>`:''}<button type="button" data-xp-action="fullscreen">Toggle browser fullscreen</button></div>`}</div><button type="button" class="xp-close-toolkit" data-xp-action="closeTool">Close Toolkit</button></section>`}
 function courseTitle(){const term=globalThis.reviewTermPack?.(exam().course||exam().scope)&&globalThis.reviewCourseConfig?.(exam().course||exam().scope)?.label;if(term)return term;const ids=exam().questions.flatMap(q=>q.lectureIds||[]),cvp=ids.some(id=>id.startsWith('CVP-')),mol=ids.some(id=>id.startsWith('MOL-'));return cvp&&mol?'MOL & CVP':cvp?'CVP':mol?'MOL':/^CVP/.test(exam().scope||'')?'CVP':'PRACTICE'}
 function examTitle(){
  const source=isOriginal()?exam().scope:courseTitle()+' MOCK EXAM';
  const profile=typeof StudentProfile==='undefined'?null:StudentProfile.identity();
  const name=(profile?.name||'Student').toUpperCase();
  const number=profile?.number?.replace(/^#+/,'').trim();
  const title=source+' - '+name+(number?' ('+number+')':'');
  return `<div class="xp-exam-name" title="${esc(title)}"><span class="xp-exam-source">${esc(source)}</span> <span class="xp-exam-student"><span class="xp-exam-student-name">- ${esc(name)}</span>${number?` <span class="xp-exam-student-number">(${esc(number)})</span>`:''}</span></div>`;
 }
 function markup(){syncAttachment();const d=data(),total=exam().questions.length,n=countAnswered(),timed=Number.isFinite(exam().deadline);return `<section id="xpExam" ${toolkitWidth?`style="--xp-toolkit-width:${toolkitWidth}px"`:''} data-exam-theme="${examTheme}" class="xp-exam" aria-label="Examplify-style practice mock"><div class="xp-status" title="Simulated device status"><span class="xp-battery" aria-label="Simulated battery 80 percent, charging"><svg viewBox="0 0 16 23" width="14" height="20" aria-hidden="true"><path d="M5.5 1h5v2.2H13c.8 0 1.4.7 1.4 1.5v15.8c0 .8-.6 1.5-1.4 1.5H3c-.8 0-1.4-.7-1.4-1.5V4.7c0-.8.6-1.5 1.4-1.5h2.5z" fill="currentColor"/><path d="M9 5 5 12h2.4l-.6 6L11 10H8.7z" fill="#c2e6f0"/></svg><span>80%</span></span><span id="xpDeviceClock">${deviceTime.format()}</span><svg viewBox="0 0 27 24" width="20" height="18" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-label="Simulated Wi-Fi off"><path d="M2 7c5.8-5 17.2-5 23 0M6.5 11c4-3.2 10-3.2 14 0M10.5 15.5c1.7-1.4 4.3-1.4 6 0M13.5 20h.1M3 2l20 20"/></svg></div><div class="xp-topbar"><div class="xp-brand"><span class="xp-wordmark" role="img" aria-label="Examplify"></span></div>${examTitle()}<div class="xp-time"><span>${timed?'TIME REMAINING':'UNTIMED'}</span><strong ${timed?'':'hidden'} id="${isOriginal()?'xpOriginalCountdown':'etCountdown'}" role="timer" aria-label="Time remaining">${Number.isFinite(remaining())?etTime(remaining()):''}</strong></div><details class="xp-controls"><summary><span>Exam controls</span><svg class="xp-controls-arrow" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg></summary><div class="xp-controls-menu">${isOriginal()?paperAnswerTiming():''}<button type="button" data-xp-action="theme" aria-pressed="${examTheme==='dark'}"><span>${examTheme==='dark'?'Select Light Mode ☼':'Select Dark Mode ☾'}</span></button><button type="button" data-xp-action="notice">Practice instructions</button><button type="button" data-xp-action="hide">Hide Exam</button><button type="button" data-xp-action="classic">Return to standard view</button><button type="button" data-xp-action="cancel">Cancel exam</button><button type="button" data-xp-action="submit">Submit Exam</button></div></details><button type="button" class="xp-toolkit-toggle" data-xp-action="toolkit" aria-keyshortcuts="T" aria-expanded="${!!tool}">Tool Kit ⋮</button></div>${cheatEnabled()?`<button type="button" class="xp-view-answer" data-xp-action="viewAnswer" aria-pressed="${!!d.showAnswer}">${d.showAnswer?'Hide answer':'View answer'}</button>`:''}<div id="xpAlarmNotice" role="status" hidden></div><div class="xp-body ${tool?'xp-tools-open':''}"><div class="xp-nav" aria-label="Question navigation"><label>Filter<select id="xpFilter" aria-label="Filter questions"><option value="all" ${filter==='all'?'selected':''}>All</option><option value="unanswered" ${filter==='unanswered'?'selected':''}>Unanswered</option><option value="flagged" ${filter==='flagged'?'selected':''}>Flagged</option><option value="answered" ${filter==='answered'?'selected':''}>Answered</option></select></label><div id="xpNumbers">${nav()}</div></div><div class="xp-question-scroll" id="xpQuestionScroll">${question()}</div>${tool?toolkit():''}</div><div class="xp-footer"><span>${d.current+1} OF ${total} QUESTIONS <small class="xp-footer-summary">${n} answered · ${Object.values(exam().flags).filter(Boolean).length} flagged</small><span class="xp-version-label">PRACTICE SIMULATION</span></span><div>${isOriginal()&&paperAfterEach()?'<button type="button" data-xp-action="check-paper">Check answer</button>':''}<button type="button" data-xp-action="previous" ${d.current===0?'hidden':''}>Previous</button><button type="button" data-xp-action="${d.current===total-1?'review':'next'}">${d.current===total-1?'Review & submit':'Next'}</button></div></div>${reviewing?reviewMarkup():''}${notices?practiceNotice():''}${hidden?`<div class="xp-cover"><h2>Exam hidden</h2>${Number.isFinite(remaining())?'<p>Your timer is still running.</p>':''}<button type="button" data-xp-action="show">Return to exam</button></div>`:''}</section>`}
 function reviewMarkup(){const unanswered=exam().questions.map((_,i)=>i).filter(i=>!answered(i)),flagged=exam().questions.map((_,i)=>i).filter(i=>exam().flags[i]),list=ids=>ids.length?ids.map(i=>`<button type="button" data-xp-jump="${i}">Question ${i+1}</button>`).join(''):'<span>None</span>';return `<section class="xp-review" aria-label="Review exam before submission"><h2>Review your exam</h2><p>${exam().questions.length-unanswered.length} of ${exam().questions.length} answered · ${flagged.length} flagged</p><h3>Unanswered · ${unanswered.length}</h3><div class="xp-review-list">${list(unanswered)}</div><h3>Flagged · ${flagged.length}</h3><div class="xp-review-list">${list(flagged)}</div><p>${isOriginal()?'Printed-key scoring applies only to keyed questions. Other questions require self-checking.': 'Unanswered questions are excluded from your score.'} ${Number.isFinite(remaining())?'Your timer is still running.':''}</p><div class="xp-review-actions"><button type="button" data-xp-action="closeReview">Return to questions</button><button type="button" data-xp-action="submit">Submit exam</button></div></section>`}
 function updateNav(){const n=$('#xpNumbers');if(n)n.innerHTML=nav();const footer=$('.xp-footer>span');if(footer)footer.innerHTML=`${data().current+1} OF ${exam().questions.length} QUESTIONS <small class="xp-footer-summary">${countAnswered()} answered · ${Object.values(exam().flags).filter(Boolean).length} flagged</small><span class="xp-version-label">PRACTICE SIMULATION</span>`}
 function repaint(){render();$('#xpQuestionScroll')?.scrollTo(0,0)}
 function jump(i){if(!active()||!Number.isFinite(i))return;originalKeyboardChoice=null;track();data().showAnswer=false;reviewing=false;colorMenu=false;data().current=Math.max(0,Math.min(exam().questions.length-1,Math.trunc(i)));save();repaint()}
 function confirmExamPaper(){
  if(!isOriginal()||!paperAfterEach())return false;
  if(remaining()<=0){finish('expired');return true}
  if(!checkPaperAnswer(exam().questions[data().current]))return false;
  render();
  return true;
 }
 function toggleExamFullscreen(){
  if(document.fullscreenElement){
   document.exitFullscreen().catch(()=>{});
   return;
  }
  // The exam panel is rebuilt during rendering. The content host stays attached.
  const host=$('#content');
  if(!host?.requestFullscreen){
   notify('Fullscreen is unavailable in this browser.');
   return;
  }
  host.requestFullscreen().then(()=>{
   if(!active()&&document.fullscreenElement===host)return document.exitFullscreen();
  }).catch(()=>notify('Fullscreen is unavailable in this browser.'));
 }
 const oldRender=render;
 render=function(){
  const controlsOpen=!!$('#xpExam .xp-controls[open]');
  const previousInput=document.activeElement?.id==='xpCalcInput'?document.activeElement:null;
  const selectionStart=previousInput?.selectionStart,selectionEnd=previousInput?.selectionEnd;
  const historyScroll=$('#xpCalcHistory')?.scrollTop;
  oldRender();
  const root=$('#xpExam'),shown=!!root;
  document.body.classList.toggle('xp-exam-active',shown);
  if(!shown&&document.fullscreenElement?.id==='content')document.exitFullscreen().catch(()=>{});
  document.querySelectorAll('body > aside,main > header,main > footer,#content > *').forEach(el=>{if(!el.contains(root))el.inert=shown});
  if(shown){
   if(controlsOpen)root.querySelector('.xp-controls').open=true;
   const history=$('#xpCalcHistory'),input=$('#xpCalcInput');
   if(history)history.scrollTop=historyScroll??history.scrollHeight;
   if(previousInput&&input){input.focus({preventScroll:true});input.setSelectionRange(selectionStart,selectionEnd)}
   root.querySelector('#xpNumbers .xp-current')?.scrollIntoView({block:'nearest'});
  }
 };
 function selection(){const s=window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;const range=s.getRangeAt(0),element=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement,field=element?.closest('[data-xp-text]');if(!field||!$('#xpExam')?.contains(field)||!field.contains(range.startContainer)||!field.contains(range.endContainer))return null;const prefix=range.cloneRange();prefix.selectNodeContents(field);prefix.setEnd(range.startContainer,range.startOffset);return {field:field.dataset.xpText,start:prefix.toString().length,end:prefix.toString().length+range.toString().length}}
 function applyHighlight(sel,erase=false){if(!sel||sel.end<=sel.start)return false;const d=data();d.highlights[d.current]??={};let ranges=d.highlights[d.current][sel.field]||[];if(erase){ranges=ranges.flatMap(r=>{if(r.end<=sel.start||r.start>=sel.end)return [r];const rest=[];if(r.start<sel.start)rest.push({...r,end:sel.start});if(r.end>sel.end)rest.push({...r,start:sel.end});return rest})}else{if(ranges.length>=200){notify('Clear some highlights on this question before adding more.');return false}ranges.push({...sel,color:ink})}d.highlights[d.current][sel.field]=ranges;save();window.getSelection()?.removeAllRanges();const element=$('#xpExam [data-xp-text="'+sel.field+'"]'),q=exam().questions[d.current],text=sel.field==='stem'?q.question:sel.field==='case'?q.caseText:originalOptionLabel(q,q.options[Number(sel.field.slice(7))]);if(element)element.innerHTML=highlighted(text,sel.field);return true}
 function calculate(expression){const tokens=expression.replace(/×/g,'*').replace(/[−–]/g,'-').replace(/÷/g,'/').match(/(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?|[√()+*/%^\-]/gi);if(!tokens||tokens.join('')!==expression.replace(/×/g,'*').replace(/[−–]/g,'-').replace(/÷/g,'/').replace(/\s/g,''))throw Error('Invalid calculation');let p=0;function atom(){const t=tokens[p++];if(t==='('){const v=sum();if(tokens[p++]!==')')throw Error('Close parentheses');return v}if(t===undefined||!Number.isFinite(Number(t)))throw Error('Incomplete calculation');return Number(t)}function power(){let v=atom();if(tokens[p]==='^'){p++;v=Math.pow(v,unary())}while(tokens[p]==='%'){p++;v/=100}return v}function unary(){if(tokens[p]==='+'){p++;return unary()}if(tokens[p]==='-'){p++;return -unary()}if(tokens[p]==='√'){p++;return Math.sqrt(unary())}return power()}function product(){let v=unary();while(tokens[p]==='*'||tokens[p]==='/'){const op=tokens[p++],r=unary();v=op==='*'?v*r:v/r}return v}function sum(){let v=product();while(tokens[p]==='+'||tokens[p]==='-'){const op=tokens[p++],r=product();v=op==='+'?v+r:v-r}return v}const value=sum();if(p!==tokens.length||!Number.isFinite(value))throw Error('Invalid calculation');return Number(value.toPrecision(12))}
 function calcKey(k){const entry=calc;try{if(k==='Radian'||k==='Degrees'){angleMode=angleMode==='DEG'?'RAD':'DEG';render();return}if(k==='INV'){inverse=!inverse;render();return}if(k==='AC'||k==='C'){calc='0';calcFresh=true}else if(k==='Del'||k==='⌫'){calc=calc.slice(0,-1)||'0';calcFresh=false}else if(k==='π'){if(calcFresh||calc==='0')calc=String(Math.PI);else calc+=String(Math.PI);calcFresh=true}else if(['=','√','x²','±','1/x','log','ln','n!','sin','cos','tan','asin','acos','atan'].includes(k)){let n=calculate(calc);if(k==='√')n=Math.sqrt(n);if(k==='x²')n*=n;if(k==='±')n=-n;if(k==='1/x')n=1/n;if(k==='log')n=Math.log10(n);if(k==='ln')n=Math.log(n);if(k==='n!'){if(!Number.isInteger(n)||n<0||n>170)throw Error();let r=1;for(let j=2;j<=n;j++)r*=j;n=r}if(['sin','cos','tan'].includes(k))n=Math[k](angleMode==='DEG'?n*Math.PI/180:n);if(['asin','acos','atan'].includes(k)){n=Math[k](n);if(angleMode==='DEG')n=n*180/Math.PI}if(!Number.isFinite(n))throw Error();calc=String(Number(n.toPrecision(12)));calcFresh=true}else{if(k==='xʸ')k='^';if(k==='EE')k='e';if(calc==='Error'||calcFresh&&/[\d.(]/.test(k))calc='';if(calc.length<100)calc=(calc==='0'&&/\d/.test(k)?'':calc)+k;calcFresh=false}}catch{calc='Error';calcFresh=true}if(k==='='&&unlockFromCalculator(entry))return;const out=$('#xpCalcDisplay');if(out)out.textContent=calc;}
 document.addEventListener('pointerdown',event=>{
  const controls=$('#xpExam .xp-controls[open]');
  if(controls&&!controls.contains(event.target))controls.open=false;
 },true);
 // Capture mode actions before shared question-set handlers, preserving their state and grading.
 document.addEventListener('click',e=>{if(active()&&e.target.closest('.xp-option label')&&selection()){e.preventDefault();e.stopImmediatePropagation();return}const b=e.target.closest('button');if(!b)return;const a=b.dataset.xpAction;if(!a&&b.dataset.xpJump===undefined&&b.dataset.xpEliminate===undefined&&b.dataset.xpTool===undefined&&b.dataset.xpCalc===undefined&&b.dataset.xpCalcView===undefined&&b.dataset.xpColor===undefined)return;e.preventDefault();e.stopImmediatePropagation();if(a==='enter'){mode(true);return}if(a==='enter-original'){if(!isOriginal()||exam().questions.length!==originalRun.ids.length){toast('Load the complete original question bank before starting.');return}const input=$('#xpOriginalMinutes'),n=Number(input?.value||0);if(!Number.isInteger(n)||n<0||n>360){toast('Choose 0–360 minutes.');return}const xp=originalRun.xp??={};if(Number.isInteger(originalRun.classicPosition))xp.current=originalRun.classicPosition;if(!xp.snapshotAnswers)xp.cheatMode=cheat;xp.snapshotAnswers??={...originalRun.answers};if(!Number.isFinite(xp.deadline)&&n>0)xp.deadline=Date.now()+n*60000;xp.flags??={};xp.presentation='examplify';lastQuestionKey=null;saveOriginalRun();render();return}if(!active())return;if(a==='cancel'){if(cancel()){hidden=false;reviewing=false;tool='';colorMenu=false}return}if(remaining()<=0){finish('expired');return}if(b.dataset.xpJump!==undefined){jump(+b.dataset.xpJump);return}if(b.dataset.xpTool!==undefined){tool=b.dataset.xpTool;render();return}if(b.dataset.xpCalcView!==undefined){const view=b.dataset.xpCalcView;if(calcView!==view){calcView=view;render();$('#xpCalcInput')?.focus({preventScroll:true})}return}if(b.dataset.xpCalc!==undefined){if(calcView==='keyboard')keyboardCalcKey(b.dataset.xpCalc);else calcKey(b.dataset.xpCalc);return}if(b.dataset.xpColor!==undefined){if(colors[b.dataset.xpColor]){ink=b.dataset.xpColor;data().ink=ink;save()}render();return}const d=data(),i=d.current;if(a==='viewAnswer'&&cheatEnabled()){d.showAnswer=!d.showAnswer;save();render();return}if(a==='shortcuts'){notices=true;render();return}if(b.dataset.xpEliminate!==undefined){if(isOriginal()&&paperAnswerChecked(exam().questions[i].id))return;const j=+b.dataset.xpEliminate,s=new Set(d.strikes[i]||[]);if(s.has(j))s.delete(j);else{s.add(j);if(exam().answers[i]===j)delete exam().answers[i]}d.strikes[i]=[...s];save();render();return}if(a==='classic'){mode(false);return}if(a==='colors'){colorMenu=!colorMenu;render()}if(a==='notice'){b.closest('.xp-controls').open=false;notices=true;render()}if(a==='closeNotice'){notices=false;render()}if(a==='theme'){b.closest('.xp-controls').open=false;examTheme=examTheme==='dark'?'light':'dark';try{localStorage.setItem(themeKey,examTheme)}catch{}render()}if(a==='check-paper'){confirmExamPaper();return}if(a==='next'&&!confirmExamPaper())jump(i+1);if(a==='previous')jump(i-1);if(a==='flag'){exam().flags[i]=!exam().flags[i];save();render()}if(a==='clearAnswer'){if(isOriginal()){if(undoPaperAnswer(exam().questions[i].id))render()}else{delete exam().answers[i];save();render()}}if(a==='toolkit'){tool=tool?'':'tools';render()}if(a==='closeTool'){tool='';render()}if(a==='attachment'){tool='attachment';render()}if(a==='hide'){b.closest('.xp-controls').open=false;hidden=true;render()}if(a==='show'){hidden=false;render()}if(a==='highlight'||a==='erase'){const sel=selection();if(!applyHighlight(sel,a==='erase')){highlightTool=highlightTool===(a==='erase'?'erase':'highlight')?'':a==='erase'?'erase':'highlight';render()}}if(a==='clearHighlights'){delete d.highlights[i];save();render()}if(a==='fullscreen')toggleExamFullscreen();if(a==='review'){reviewing=true;render()}if(a==='closeReview'){reviewing=false;render()}if(a==='submit'){const n=exam().questions.length-countAnswered(),flags=Object.values(exam().flags).filter(Boolean).length;if(confirm((isOriginal()?'Finish this original set?':'Submit this mock exam?')+'\n'+n+' unanswered · '+flags+' flagged.\nYou cannot change answers after submitting.')){hidden=false;finish('submitted')}}},true);
 document.addEventListener('change',e=>{const t=e.target;if(t.id==='xpCheatPreference'){cheat=t.checked;try{localStorage.setItem(KEY+'-exam-cheat',cheat?'1':'0')}catch{}return}if(t.id==='xpModePreference'){preferred=t.checked;try{localStorage.setItem(preferenceKey,preferred?'1':'0')}catch{}return}if(!active())return;const d=data();if(t.id==='xpPauseTimer'&&cheatEnabled()){track();if(!ExamEngine.setPaused(clockTarget(),t.checked)){finish('expired');return}save();render();return}if(t.dataset.xpAnswer!==undefined){if(isOriginal()&&paperAnswerChecked(exam().questions[d.current].id))return;const j=+t.dataset.xpAnswer;if(remaining()<=0){finish('expired');return}if((d.strikes[d.current]||[]).includes(j)){t.checked=false;return}ExamEngine.recordChange(exam(),d.current,j);if(isOriginal())rememberPaperAnswer(exam().questions[d.current].id);originalKeyboardChoice=null;save();render()}if(t.id==='xpQuestionPick')jump(+t.value);if(t.id==='xpFilter'){filter=t.value;updateNav()}if(t.id==='xpInk'||t.id==='xpToolInk'){ink=t.value;data().ink=ink;save();render()}if(t.id==='xpAlarm'){const n=Number(t.value);d.alarm=t.value.trim()&&Number.isFinite(n)&&n>=1&&n<=360?Math.round(n):null;d.alarmFired=false;save()}},true);
 document.addEventListener('input',e=>{if(!active())return;const t=e.target,d=data();if(t.id==='xpCalcInput'&&t.value!==keyboardCalc.expression){rememberCalculation({...keyboardCalc,expression:t.value.slice(0,100)});updateKeyboardCalculator()}if(t.id==='xpTextSize'){d.textSize=+t.value;const q=$('.xp-question');if(q)q.style.setProperty('--xp-text-size',d.textSize+'px');$('#xpSizeLabel').textContent=d.textSize+'px';save()}if(t.id==='xpImageZoom')document.querySelectorAll('.xp-zoom-image').forEach(img=>img.style.width=t.value+'%');if(t.hasAttribute?.('data-xp-written')){if(remaining()<=0){finish('expired');return}if(isOriginal()&&paperAnswerChecked(exam().questions[d.current].id))return;exam().answers[d.current]=t.value.slice(0,5000);save();updateNav()}});
 document.addEventListener('pointerup',e=>{if(!active()||!highlightTool||!e.target.closest('[data-xp-text]'))return;const run=exam(),question=data().current,erase=highlightTool==='erase';setTimeout(()=>{if(active()&&exam()===run&&data().current===question)applyHighlight(selection(),erase)},0)});
 document.addEventListener('keydown',e=>{
  if(!active()||tool!=='calculator'||hidden||e.defaultPrevented||e.isComposing||e.altKey||document.querySelector('dialog[open],[role=dialog][aria-modal=true]'))return;
  if(calcView==='keyboard'){
   if(e.target.id!=='xpCalcInput')return;
   const key=e.key.toLowerCase(),modified=e.ctrlKey||e.metaKey;
   const command=modified?(key==='z'?(e.shiftKey?'redo':'undo'):key==='y'?'redo':''):key==='enter'?'=':'';
   if(command){e.preventDefault();keyboardCalcKey(command)}
   return;
  }
  if(e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select')||$('#xpExam .xp-controls[open]'))return;
  let key=e.key;
  if(key==='Enter'&&e.target.closest('button,summary'))return;
  if(key==='Enter')key='=';
  else if(key==='Backspace')key='⌫';
  else if(!/^[0-9.+\-*/()%^=]$/.test(key))return;
  e.preventDefault();
  calcKey(key);
 });
 setInterval(()=>{track();if(active())save();if(typeof originalRuns!=='undefined'){let changed=false;for(const run of Object.values(originalRuns)){if(!run.finishedAt&&!run.xp?.cheatMode&&Number.isFinite(run.xp?.pausedAt)){ExamEngine.setPaused(run.xp,false);run.xp.showAnswer=false;changed=true}if(!run.finishedAt&&Number.isFinite(run.xp?.deadline)&&!Number.isFinite(run.xp?.pausedAt)&&run.xp.deadline<=Date.now()&&(typeof originalGrade!=='function'||originalGrade(run).total===run.ids.length)){run.finishedAt=new Date().toISOString();run.xp.reason='expired';run.xp.presentation='classic';delete run.xp.snapshotAnswers;changed=true;if(typeof originalLowScore==='function'&&originalLowScore(run)){run.excludedLowScore=true;delete originalRuns[run.setId];}if(typeof originalRun!=='undefined'&&run===originalRun){reviewing=false;hidden=false;tool='';filter='all'}if(typeof originalRun!=='undefined'&&run===originalRun){saveOriginalRun();render();toast('Time expired · answers are ready to review')}}}if(changed)try{localStorage.setItem(originalRunsKey,JSON.stringify(originalRuns))}catch{}}if(!active())return;const device=$('#xpDeviceClock');if(device)device.textContent=deviceTime.format();const tc=$('#xpToolCountdown');if(tc)tc.textContent=Number.isFinite(remaining())?etTime(remaining()):'Untimed';if(isOriginal()){const clock=$('#xpOriginalCountdown');if(clock&&Number.isFinite(remaining()))clock.textContent=etTime(remaining())}const d=data(),notice=$('#xpAlarmNotice');if(d.alarm&&!d.alarmFired&&remaining()<=d.alarm*60){d.alarmFired=true;save();if(notice){notice.hidden=false;notice.textContent='Time reminder: '+etTime(remaining())+' remaining.'}}},1000);
 document.addEventListener('keydown',e=>{
  if(!active()||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')||document.querySelector('dialog[open]'))return;
  const key=e.key.toLowerCase();
  if(key==='escape'){
   if(notices){e.preventDefault();document.querySelector('[data-xp-action=closeNotice]')?.click();}
   else if(reviewing){e.preventDefault();document.querySelector('[data-xp-action=closeReview]')?.click();}
   else if($('#xpExam .xp-controls[open]')){e.preventDefault();const controls=$('#xpExam .xp-controls');controls.open=false;controls.querySelector('summary').focus();}
   else if(tool){e.preventDefault();document.querySelector('[data-xp-action=closeTool]')?.click();}
   else if(highlightTool){e.preventDefault();highlightTool='';render();}
   return;
  }
  if(hidden||reviewing||notices||tool==='calculator'||e.target.closest('button,a,[role=dialog],dialog')||document.querySelector('[role=dialog][aria-modal=true]'))return;
  const action={h:'highlight',x:'erase',t:'toolkit',r:'review'}[key];if(!action)return;
  const target=document.querySelector('#xpExam [data-xp-action="'+action+'"]');
  if(!target)return;
  e.preventDefault();target.click();
 },true);
 document.addEventListener('keydown',e=>{
  if(!active()||hidden||reviewing||notices||tool==='calculator'||document.querySelector('dialog[open],[role=dialog][aria-modal=true]')||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input:not([data-xp-answer]),textarea,select,button,a,[contenteditable]:not([contenteditable="false"]),[role=dialog],dialog'))return;
  const k=e.key.toLowerCase(),i=data().current,q=exam().questions[i],original=isOriginal();
  if(k==='?'){e.preventDefault();document.querySelector('[data-xp-action=notice]')?.click();return}
  if(k==='f'){e.preventDefault();document.querySelector('[data-xp-action=flag]')?.click();return}
  if(original&&(k==='u'||k==='arrowleft'&&paperWasLast(q.id))){
   if(undoPaperAnswer(q.id)){e.preventDefault();originalKeyboardChoice=null;render();return}if(k==='u')return;
  }
  if(original&&(k==='arrowup'||k==='arrowdown')){
   if(paperAnswerChecked(q.id))return;
   const choices=[...document.querySelectorAll('#xpExam [data-xp-answer]:enabled')];if(!choices.length)return;
   const step=k==='arrowup'?-1:1,selected=choices.indexOf(originalKeyboardChoice),from=selected>=0?selected:choices.findIndex(choice=>choice.checked);
   document.querySelectorAll('#xpExam .xp-keyboard-highlight').forEach(row=>row.classList.remove('xp-keyboard-highlight'));
   originalKeyboardChoice=choices[from<0?(step>0?0:choices.length-1):(from+step+choices.length)%choices.length];
   originalKeyboardChoice.closest('.xp-option')?.classList.add('xp-keyboard-highlight');e.preventDefault();return;
  }
  if(k==='arrowleft'||k==='arrowright'||k==='enter'||original&&k===' '){
   e.preventDefault();if(e.repeat)return;
   if(original&&k!=='arrowleft'&&originalKeyboardChoice?.isConnected&&!originalKeyboardChoice.disabled&&!originalKeyboardChoice.checked){
    const choice=originalKeyboardChoice;originalKeyboardChoice=null;choice.click();if(paperAfterEach())confirmExamPaper();return;
   }
   if(k!=='arrowleft'&&confirmExamPaper())return;
   if(original&&k==='enter')return;
   jump(i+(k==='arrowleft'?-1:1));return;
  }
  if(original&&paperAnswerChecked(q.id))return;
  const j=(original?/^[a-h]$/:/^[a-e]$/).test(k)?k.charCodeAt(0)-97:/^[1-8]$/.test(k)?Number(k)-1:-1;
  if(j>=0&&j<q.options.length&&!(data().strikes[i]||[]).includes(j)){
   e.preventDefault();if(remaining()<=0){finish('expired');return}
   ExamEngine.recordChange(exam(),i,j);if(original)rememberPaperAnswer(q.id);originalKeyboardChoice=null;save();render();
  }
 });
 // Accessible for focused engine checks without exposing answer keys in the interface.
 window.ExamplifyPractice={calculate};
 render();
})();
