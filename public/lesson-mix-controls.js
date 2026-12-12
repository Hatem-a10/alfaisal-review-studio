'use strict';
const lessonMix={mock:{enabled:false,ids:[]},sets:{enabled:false,ids:[]}};
function mixBank(){const bank=etBank().concat(typeof LEARNING==='undefined'?[]:LEARNING.questions||[],typeof TOPIC_CHECKS==='undefined'?[]:Object.values(TOPIC_CHECKS).flat());return [...new Map(bank.filter(q=>q&&!q.duplicateOf&&globalThis.reviewStudyItemVisible?.(q)!==false&&ExamEngine.usable(q)).map(q=>[q.id,q])).values()]}
function mixScope(mode){return mode==='mock'?etMockScope:etScope}
// Booklet-only questions: *-Booklet lectures, and corrected-booklet additions (a lecture question the booklet merely corrected keeps priorSource and stays).
const mixIsBooklet=q=>q.lectureIds.some(id=>/-Booklet$/.test(id))||(q.source==='cvp19-corrected'&&!q.priorSource);
const extraSourceLoads=new Map(),extraSourcePools=new Map();
function extraSourceStatus(course,retry=false){
 if(course==='CVP')return {status:'ready'};
 if(retry){extraSourceLoads.delete(course);if(course==='REN')assessmentLoads.delete(course)}
 const existing=extraSourceLoads.get(course);
 if(existing)return existing;
 const state={status:'loading'};
 extraSourceLoads.set(course,state);
 state.wait=Promise.all([
  import('/extra-question-sources.mjs'),
  window.reviewLoadMockBooklet(course),
  course==='REN'?loadCourseAssessments('REN'):null,
 ]).then(([sources,booklet])=>{
  if(!booklet||course==='REN'&&assessmentLoads.get(course)!=='ready')throw Error('Practice sources unavailable');
  const assessments=course==='REN'?ORIGINAL_EXAMS:null;
  extraSourcePools.set(course,{sources,booklet,assessments});
  state.status='ready';
 }).catch(()=>{state.status='error'}).finally(()=>{
  if(view==='practice'&&etPracticeTab==='sets'&&etScope===course&&!etSet)render();
 });
 return state;
}
function mixEligible(mode){
 if(mode==='mock')return phase2MockPool(true);
 const course=mixScope(mode),bank=mixBank();
 const pool=ExamEngine.pool(bank,'all','all').filter(q=>q.lectureIds.every(id=>id.startsWith(course+'-'))&&!mixIsBooklet(q));
 const data=extraSourcePools.get(course);
 if(!data)return course==='CVP'?pool:[];
 // Authored questions can be edited in place. Compare again only when the displayed bank changes.
 const assessmentCount=data.assessments?.questions.length||0,staff=!!data.assessments&&mayStudyAdaptedAjr();
 if(data.assessmentCount===assessmentCount&&data.staff===staff&&data.pool?.length===pool.length&&pool.every((q,i)=>q===data.pool[i]))return data.result;
 data.pool=pool;
 data.assessmentCount=assessmentCount;
 data.staff=staff;
 const imported=data.assessments?data.sources.renalExtraQuestions(data.assessments):[];
 const eligible=ExamEngine.pool([...imported,...pool],'all','all')
  .filter(q=>q.lectureIds.every(id=>id.startsWith(course+'-'))&&(
   globalThis.reviewStudyItemVisible?.(q)!==false
   // The 19th-batch papers stay available after the timed TBL lesson has closed.
   ||course==='REN'&&q.verifiedMockSource==='tbl19'&&!globalThis.reviewViewingArchive?.()
  ));
 data.result=data.sources.withoutBookletOverlap(eligible,data.booklet.questions);
 return data.result;
}
function mixLectureIds(mode,q){
 const course=mixScope(mode);
 return mode==='sets'&&course==='REN'?extraSourcePools.get(course)?.sources.renalExtraLectureIds?.(q)??q.lectureIds:q.lectureIds;
}
function mixRows(mode,eligible=mixEligible(mode)){
 const course=mixScope(mode),counts=new Map();
 for(const question of eligible)for(const id of mixLectureIds(mode,question))counts.set(id,(counts.get(id)||0)+1);
 const items=DATA.items.filter(x=>x.course===course&&globalThis.reviewStudyItemVisible?.(x)!==false);
 if(mode==='sets'&&course==='REN'&&typeof renalDocumentSessions!=='undefined'){
  const known=new Set(items.map(x=>x.id));
  for(const session of renalDocumentSessions){
   if(known.has(session.id)||!counts.has(session.id))continue;
   const code=session.id.slice(4);
   items.push({...session,course,code,group:code.startsWith('P')?'Physiology':'Anatomy'});
  }
 }
 if(counts.has(course+'-Booklet'))items.push({id:course+'-Booklet',code:'Booklet',title:'Other booklet questions'});
 return items.filter(item=>counts.has(item.id)).map(item=>({item,count:counts.get(item.id)}));
}
function mockLessonSelection(eligible){
 if(!lessonMix.mock.enabled||etAccurate)return eligible;
 const ids=new Set(lessonMix.mock.ids);
 return eligible.filter(q=>q.lectureIds.some(id=>ids.has(id)));
}
function mixSelected(mode,rows=mixRows(mode)){const available=new Set(rows.map(row=>row.item.id));return [...new Set(lessonMix[mode].ids)].filter(id=>available.has(id))}
const renalOtherDoctors=new Set(['aniko','paul','atif']);
const mixProfessorGroup=group=>renalOtherDoctors.has(group)?'other-doctors':group;
function mixPool(mode){
 const eligible=mixEligible(mode),ids=new Set(mixSelected(mode,mixRows(mode,eligible)));
 const professors=mode==='sets'?lessonMix.sets.professors:null;
 return eligible.filter(q=>professors&&q.facultyGroup?professors.has(mixProfessorGroup(q.facultyGroup)):mixLectureIds(mode,q).some(id=>ids.has(id)));
}
function etMockPool(){return phase2MockPool()}
function mixControls(mode,eligible=mixEligible(mode)){const m=lessonMix[mode],course=mixScope(mode),rows=mixRows(mode,eligible),selected=mixSelected(mode,rows),count=eligible.filter(q=>mixLectureIds(mode,q).some(id=>selected.includes(id))).length,label=globalThis.reviewCourseConfig?.(course)?.label||({MOL:'MOL 114',REN:'REN 123',CVP:'CVP 112'}[course]||course);return `<details class="lesson-mix" data-mix-panel="${mode}" ${(m.expanded??m.enabled)?'open':''}><summary>Lesson selection</summary><label class="mix-enable"><input type="checkbox" data-mix-enabled="${mode}" ${m.enabled?'checked':''}> Choose individual lessons</label>${m.enabled?`<p class="section-sub">Choose lessons from the selected course.</p><div class="mix-actions"><button type="button" data-mix-all="${mode}" ${rows.length?'':'disabled'}>Select all available</button><button type="button" data-mix-clear="${mode}" ${selected.length?'':'disabled'}>Clear selection</button><span>${selected.length} lessons · ${count} questions</span></div><div class="mix-lessons"><fieldset><legend>${esc(label)}</legend>${rows.length?rows.map(({item:x,count:n})=>`<label><input type="checkbox" data-mix-lesson="${esc(x.id)}" data-mix-mode="${mode}" ${selected.includes(x.id)?'checked':''}><span>${esc(x.code)} · ${esc(title(x))}<small>${n} questions</small></span></label>`).join(''):'<p>No eligible mapped lessons for the current course and sources.</p>'}</fieldset></div>`:''}</details>`}

document.addEventListener('toggle',event=>{
 const panel=event.target,mode=panel.dataset?.mixPanel;
 if(mode&&panel.isConnected)lessonMix[mode].expanded=panel.open;
},true);
