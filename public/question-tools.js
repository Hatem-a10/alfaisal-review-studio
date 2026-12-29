'use strict';
/* Question tools shared by every practice screen:
   - a personal flag and note on any question outside an active timed exam (synced with study options);
   - time spent on each question after a mock;
   - copying an answered question with its answer and explanation (pastes into Anki too), or downloading a set's misses as an Anki import file;
   - a "?" overlay listing the keyboard shortcuts that work on the current screen. */
const QuestionToolsCore=(()=>{
 const text=v=>String(v??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').trim();
 const html=v=>text(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r?\n/g,'<br>').replace(/\t/g,' ');
 const letter=i=>String.fromCharCode(65+i);
 function answerIndexes(q){return (Array.isArray(q.answer)?q.answer:[q.answer]).filter(Number.isInteger)}
 /** Front: stem and lettered options. Back: correct answer and explanation. Anki “Basic” note, HTML fields. */
 function ankiCard(q){
  // Deleted choices are left out, so the letters match what the student saw.
  const shown=(q.options||[]).map((_,i)=>i).filter(i=>!q.removedChoices?.includes(i));
  const options=shown.map((i,n)=>`${letter(n)}. ${html(q.options[i])}`).join('<br>');
  const right=answerIndexes(q).map(i=>`${letter(shown.indexOf(i))}. ${html(q.options?.[i])}`).join('<br>');
  const front=html(q.question)+(options?'<br><br>'+options:'');
  const back=(right?'<b>'+right+'</b>':'')+(q.explanation?'<br><br>'+html(q.explanation):'');
  return {front,back};
 }
 function ankiFile(questions,deck='Alfaisal.Review · missed questions'){
  const rows=questions.map(ankiCard).filter(c=>c.front&&c.back).map(c=>c.front+'\t'+c.back);
  return ['#separator:tab','#html:true','#deck:'+deck.replace(/[\t\r\n]/g,' '),'#notetype:Basic',...rows].join('\n')+'\n';
 }
 function ankiPlain(q){const c=ankiCard(q);return text(c.front.replace(/<br>/g,'\n'))+(c.back?'\n\nAnswer: '+text(c.back.replace(/<br>/g,'\n')):'')}
 /** Seconds per question with the set's average, and the questions that were slow and wrong. */
 function timing(exam,isCorrect){
  const ms=exam?.xp?.activeMs||{},rows=(exam?.questions||[]).map((q,i)=>({i,ms:Math.max(0,Number(ms[i])||0),ok:isCorrect(q,exam.answers?.[i]),answered:Number.isInteger(exam.answers?.[i])}));
  const timed=rows.filter(r=>r.ms>0),avg=timed.length?timed.reduce((n,r)=>n+r.ms,0)/timed.length:0;
  return {avg,rows,slowWrong:timed.filter(r=>r.answered&&!r.ok&&r.ms>avg*1.5).sort((a,b)=>b.ms-a.ms),quickWrong:timed.filter(r=>r.answered&&!r.ok&&r.ms<avg*0.5)};
 }
 const seconds=ms=>ms>=60000?Math.floor(ms/60000)+' min '+String(Math.round(ms%60000/1000)).padStart(2,'0')+' s':Math.round(ms/1000)+' s';
 /** Merge two annotation maps keeping the newer note and the newer flag for each question. A cleared one keeps its time, so an older copy cannot return. */
 function mergeNotes(a={},b={}){
  const out={...a};for(const [id,v] of Object.entries(b||{})){const o=out[id]||{},n={...o};
   if(Date.parse(v?.noteAt||0)>=Date.parse(o.noteAt||0)&&'note' in (v||{})){n.note=v.note;n.noteAt=v.noteAt}
   if(Date.parse(v?.flagAt||0)>=Date.parse(o.flagAt||0)&&'flagged' in (v||{})){n.flagged=v.flagged;n.flagAt=v.flagAt}
   out[id]=n}
  return out;
 }
 function copyText(q,mode){
  if(mode==='explanation')return text(q.explanation);
  const plain=value=>text(value.replace(/<\/?b>/g,'').replace(/<br>/g,'\n')).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const {front,back}=ankiCard(mode==='answer'?{...q,explanation:''}:q);
  return mode==='stem'?plain(front):[plain(front),plain(back)].filter(Boolean).join('\n\n');
 }
 return {ankiCard,ankiFile,ankiPlain,copyText,timing,seconds,mergeNotes,text};
})();
globalThis.QuestionToolsCore=QuestionToolsCore;

if(typeof document!=='undefined'&&typeof etQuestionMarkup==='function'){
 // Flags and notes saved by the earlier Booklet screen still count.
 const notes=()=>{if(typeof storeOptions!=='function')return {};const own=storeOptions().questionNotes||{},old=globalThis.reviewOldBookletNotes?.();return old?QuestionToolsCore.mergeNotes(old,own):own};
 function saveNote(id,patch){
  const old='note' in patch?notes()[id]?.note:null;
  const o=storeOptions();
  o.questionNotes=QuestionToolsCore.mergeNotes(o.questionNotes,{[id]:patch});
  saveOptions(o);
  if('note' in patch)noteFeedback(id,patch,old);
 }
 globalThis.reviewQuestionNotes=notes;
 const qtEsc=v=>typeof esc==='function'?esc(v):String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const answered=new Map();
 const copyButton=q=>{answered.set(q.id,q);return `<span class="copy-options"><select aria-label="What to copy">
  <option value="all">Everything</option><option value="stem">Question only</option>
  <option value="answer">Question and answer</option>
  ${q.explanation?'<option value="explanation">Explanation only</option>':''}
  </select><button type="button" class="q-copy" data-q-copy="${qtEsc(q.id)}">Copy question</button></span>`};
 function tools(q,finished){
  const n=notes()[q.id]||{},id=qtEsc(q.id);
  return `<div class="q-annot" data-q-tools="${id}"><button type="button" class="q-flag" data-q-flag="${id}" aria-pressed="${n.flagged===true}">${n.flagged?'Flagged':'Flag'}</button><details class="q-note"${n.note?' data-saved':''}><summary>${n.note?'Your note':'Add note'}</summary><label>Private note<textarea data-q-note-input="${id}" rows="3" maxlength="5000">${qtEsc(n.note||'')}</textarea></label><button type="button" data-q-note-save="${id}">Save note</button></details>${finished?copyButton(q):''}</div>`;
 }
 // The one-question-at-a-time runner (question-flow.js) has a small flag beside the question and a notes box under the explanation.
 globalThis.reviewQuestionHeadTools=q=>{
  return `<button type="button" class="q-flag" data-q-flag="${qtEsc(q.id)}" data-q-icon aria-label="Flag question" title="Flag (F)" aria-pressed="${notes()[q.id]?.flagged===true}">⚑</button>`;
 };
 globalThis.reviewQuestionNoteBox=q=>`${copyButton(q)}<label class="qf-note">Your notes<textarea data-q-note-auto="${qtEsc(q.id)}" rows="3" maxlength="5000" placeholder="Write your own notes on this question. They save by themselves.">${qtEsc(notes()[q.id]?.note||'')}</textarea></label>`;
 // Saved while typing, because the set can redraw or the page can close before the box loses focus.
 let noteTimer=0,unsaved=null;
 function saveTyped(){clearTimeout(noteTimer);if(!unsaved)return;const {id,value}=unsaved;unsaved=null;saveNote(id,{note:value.trim(),noteAt:new Date().toISOString()})}
 document.addEventListener('input',e=>{const id=e.target.dataset?.qNoteAuto;if(!id)return;if(unsaved&&unsaved.id!==id)saveTyped();unsaved={id,value:e.target.value};globalThis.reviewSaveStatus?.({typing:true});clearTimeout(noteTimer);noteTimer=setTimeout(saveTyped,500)});
 document.addEventListener('focusout',saveTyped);
 addEventListener('beforeunload',saveTyped);
 const markupBeforeTools=etQuestionMarkup;
 etQuestionMarkup=function(q,i,answers,finished,prefix,...rest){
  const html=markupBeforeTools.call(this,q,i,answers,finished,prefix,...rest);
  if(!html||prefix==='mock'&&!finished)return html;
  try{
  let out=html.replace('</article>',tools(q,finished)+'</article>');
  const ms=prefix==='mockresult'?Number(etExam?.xp?.activeMs?.[i])||0:0;
  if(ms>0)out=out.replace(/(<div class="section-head"><span class="pill">[^<]*<\/span>)/,`$1<span class="pill q-time" title="Active time on this question">${QuestionToolsCore.seconds(ms)}</span>`);
  return out;
  }catch(error){console.warn('Question tools unavailable',error);return html}
 };
 const resultsBeforeTiming=etMockResults;
 etMockResults=function(){
  const html=resultsBeforeTiming.apply(this,arguments);if(!etExam)return html;
  try{
  const t=QuestionToolsCore.timing(etExam,ExamEngine.isCorrect),missed=etExam.questions.filter((q,i)=>Number.isInteger(etExam.answers?.[i])&&!ExamEngine.isCorrect(q,etExam.answers[i]));
  const list=rows=>rows.slice(0,8).map(r=>`<a href="#mockresult-question-${r.i}">Q${r.i+1}</a> · ${QuestionToolsCore.seconds(r.ms)}`).join(' · ');
  const pacing=t.avg?`<div class="q-pacing"><p><strong>${QuestionToolsCore.seconds(t.avg)}</strong> average per question. Each question below shows its own time.</p>${t.slowWrong.length?`<p>Slow and wrong (worth reviewing first): ${list(t.slowWrong)}</p>`:''}${t.quickWrong.length?`<p>Quick and wrong (possible rushing): ${list(t.quickWrong)}</p>`:''}</div>`:'';
  const anki=missed.length?`<button type="button" data-q-anki-file="mock">Download ${missed.length} missed as Anki cards</button>`:'';
  return html.replace('<h3>Review every explanation</h3>',pacing+'<h3>Review every explanation</h3>'+(anki?`<div class="q-anki-row">${anki}</div>`:''));
  }catch(error){console.warn('Mock timing unavailable',error);return html}
 };
 function flag(id,on){
  const flagAt=new Date().toISOString();
  saveNote(id,{flagged:on,flagAt});
  for(const x of document.querySelectorAll(`[data-q-flag="${CSS.escape(id)}"]`)){
   x.setAttribute('aria-pressed',String(on));
   if(x.dataset.qIcon===undefined)x.textContent=on?'Flagged':'Flag';
   window.reviewFlagMotion?.(x);
  }
  return flagAt;
 }
 function noteFeedback(id,{note,noteAt},old){
  const key=CSS.escape(id);
  for(const el of document.querySelectorAll(`[data-q-note-input="${key}"]`)){
   const box=el.closest('.q-note');
   box.querySelector('summary').textContent=note?'Your note':'Add note';
   box.toggleAttribute('data-saved',!!note);
  }
  if(old&&!note)toast('Note removed',()=>{
   const fields=document.querySelectorAll(`[data-q-note-input="${key}"],[data-q-note-auto="${key}"]`);
   if(notes()[id]?.noteAt!==noteAt||unsaved?.id===id||Array.from(fields).some(x=>x.value.trim()))return;
   saveNote(id,{note:old,noteAt:new Date().toISOString()});
   for(const field of fields)field.value=old;
  });
 }
 function download(name,body){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
 function setMissed(){if(!etSet?.finished)return [];return etSet.questions.filter((q,i)=>!q.selfCheck&&Number.isInteger(etSet.answers?.[i])&&!ExamEngine.isCorrect(q,etSet.answers[i]))}
 const setBeforeAnki=etSetMarkup;
 etSetMarkup=function(){const html=setBeforeAnki.apply(this,arguments),m=setMissed();return m.length?html.replace('<button id="etResetSet">',`<button type="button" data-q-anki-file="set">Download ${m.length} missed as Anki cards</button><button id="etResetSet">`):html};
 document.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.dataset.qFlag){
   const id=b.dataset.qFlag,on=b.getAttribute('aria-pressed')!=='true';
   const at=flag(id,on);
   if(!on)toast('Flag removed',()=>{if(notes()[id]?.flagAt===at)flag(id,true)});
   return;
  }
  if(b.dataset.qNoteSave){
   const id=b.dataset.qNoteSave,value=b.closest('.q-note').querySelector('textarea').value.trim().slice(0,5000);
   saveNote(id,{note:value,noteAt:new Date().toISOString()});
   if(value)toast('Note updated');
   return;
  }
  if(b.dataset.qCopy){
   const q=answered.get(b.dataset.qCopy);
   if(!q||document.body.classList.contains('xp-exam-active'))return;
   const text=QuestionToolsCore.copyText(q,b.closest('.copy-options')?.querySelector('select')?.value);
   try{
    await navigator.clipboard.writeText(text);
    b.textContent='✓ Copied';setTimeout(()=>{b.textContent='Copy question'},1600);
   }catch{
    if(!b.isConnected)return;
    const d=document.createElement('dialog'),area=document.createElement('textarea'),close=document.createElement('button');
    d.className='ask-dialog';d.setAttribute('aria-label','Copy manually');
    area.readOnly=true;area.value=text;area.rows=8;area.setAttribute('aria-label','Selected text to copy');
    close.type='button';close.textContent='Done';close.onclick=()=>d.close();
    d.append('Clipboard unavailable. Copy the selected text manually.',area,close);
    d.onclose=()=>d.remove();document.body.append(d);d.showModal();area.focus();area.select();
   }
   return;
  }
  if(b.dataset.qAnkiFile){const qs=b.dataset.qAnkiFile==='mock'?etExam.questions.filter((q,i)=>Number.isInteger(etExam.answers?.[i])&&!ExamEngine.isCorrect(q,etExam.answers[i])):setMissed();if(!qs.length)return;download('alfaisal-review-missed-'+new Date().toISOString().slice(0,10)+'.txt',QuestionToolsCore.ankiFile(qs));if(typeof toast==='function')toast('In Anki: File › Import, then choose this file.');return}
 });

 /* Keyboard shortcuts overlay. */
 const SHORTCUTS=[
  ['Everywhere',[['?','Show this list'],['/  or  ⌘K / Ctrl+K','Search lectures, objectives and questions'],['Esc','Close a dialog']]],
  ['Practice sets and mocks',[['A–E  or  1–8','Choose an answer'],['← / →  or  Enter','Previous / next question'],['F','Flag the question']],v=>v==='practice'],
  ['Booklet',[['A–E  or  1–5','Choose an answer'],['↑ / ↓','Move between answers'],['Enter  or  →','Check, then next question'],['←','Previous question']],v=>v==='booklet'],
  ['Lessons on a phone',[['Swipe left / right','Next / previous topic']],v=>v==='learning'],
  ['Enlarged figures',[['+ / −','Zoom in / out'],['Home','Fit to screen']]],
 ];
 function overlay(){
  let d=document.getElementById('shortcutHelp');
  if(!d){d=document.createElement('dialog');d.id='shortcutHelp';d.setAttribute('aria-labelledby','shortcutHelpTitle');document.body.append(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-shortcut-close]'))d.close()})}
  const v=typeof view==='string'?view:'';
  d.innerHTML=`<div class="section-head"><h2 id="shortcutHelpTitle">Keyboard shortcuts</h2><button type="button" data-shortcut-close aria-label="Close">✕</button></div>${SHORTCUTS.filter(([, ,when])=>!when||when(v)).map(([title,rows])=>`<h3>${title}</h3><dl>${rows.map(([k,l])=>`<dt><kbd>${k}</kbd></dt><dd>${l}</dd>`).join('')}</dl>`).join('')}<p class="muted">The exam screen has its own list under Tool Kit › Shortcuts.</p>`;
  d.showModal();d.querySelector('[data-shortcut-close]')?.focus();
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='?'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])')||document.querySelector('dialog[open]')||document.body.classList.contains('xp-exam-active'))return;
  e.preventDefault();overlay();
 });
 globalThis.reviewShowShortcuts=overlay;
}
