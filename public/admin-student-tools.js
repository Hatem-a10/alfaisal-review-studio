(()=>{
 'use strict';
 const reportUrl='/api/control-center/student/reports',noticeUrl='/api/control-center/student/announcements',errataUrl='/api/control-center/student/errata';
 const reasons=[['incorrect-answer','Incorrect answer'],['incorrect-explanation','Incorrect explanation'],['missing-source','Missing or incorrect source'],['ambiguous-wording','Ambiguous wording'],['duplicate','Possible duplicate'],['broken-image','Missing or broken figure'],['broken-link','Broken link'],['other','Other academic concern']];
 const escId=v=>typeof v==='string'&&v.length<=180?v:'';
 let observer=null,loadedAnnouncements=false,announcementCache=null,announcementLoading=false,errataCache=null,errataLoading=false;
 function style(){if(document.getElementById('review-student-tools-style'))return;const s=document.createElement('style');s.id='review-student-tools-style';s.textContent='.rs-report-trigger{font:inherit;font-size:.85em;margin:.35rem 0;padding:.38rem .65rem;border:1px solid var(--accent-border,var(--border,#888));border-radius:999px;background:var(--surface,#fff);color:var(--text,#222);cursor:pointer}.rs-report-trigger:hover{border-color:var(--accent,#3575c5)}.rs-report-dialog{width:min(32rem,calc(100vw - 2rem));max-height:calc(100dvh - 2rem);overflow:auto;border:1px solid var(--border,#888);border-radius:1rem;padding:1.2rem;background:var(--surface,#fff);color:var(--text,#222);box-shadow:0 18px 60px #0004}.rs-report-dialog::backdrop{background:#0008}.rs-report-dialog label{display:block;margin:.7rem 0}.rs-report-dialog select,.rs-report-dialog textarea{display:block;width:100%;margin-top:.25rem;padding:.65rem;border:1px solid var(--border,#888);border-radius:.5rem;background:var(--surface,#fff);color:var(--text,#222);font:inherit}.rs-report-dialog textarea{min-height:7rem;resize:vertical}.rs-report-actions{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem}.rs-report-status{min-height:1.4em}.rs-announcement-stack{display:grid;gap:.45rem;margin:0 0 .75rem}.rs-announcement{position:relative;padding:.7rem .9rem;border:1px solid var(--accent-border,var(--border,#888));border-left:4px solid var(--accent,#3575c5);border-radius:.7rem;background:var(--surface,#fff);color:var(--text,#222)}.rs-announcement[data-priority=urgent]{border-left-color:#c33}.rs-announcement-title{font-weight:700;margin-right:2rem}.rs-announcement p{margin:.3rem 0 0;white-space:pre-wrap}.rs-reviewed-update{margin:.7rem 0;padding:.65rem .8rem;border-left:3px solid var(--accent,#3575c5);background:var(--accent-bg,#eef4fb);border-radius:.35rem}.rs-reviewed-update p{margin:.35rem 0}.rs-announcement-close{position:absolute;right:.45rem;top:.4rem;border:0;background:transparent;color:inherit;font-size:1.2rem;cursor:pointer}';document.head.append(s)}
 function accountKey(key){
  try{const id=localStorage.getItem('alfaisal-review-studio-v1-account');return id?'review-tools:'+id+':'+key:null}catch{return null}
 }
 function stored(store,key,value){
  if(!key)return;
  try{
   const storage=window[store];
   if(value===null)storage.removeItem(key);
   else if(value!==undefined)storage.setItem(key,JSON.stringify(value));
   else return JSON.parse(storage.getItem(key));
  }catch{}
 }
 async function ownReports(){
  const response=await fetch(reportUrl,{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('Could not load your reports. Try again.');
  return (await response.json()).reports||[];
 }
 function reportHistory(container){
  const box=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div');
  summary.textContent='My reports';box.dataset.rsReportHistory='';box.append(summary,body);container.append(box);
  const inbox=document.createElement('details'),heading=document.createElement('summary');
  heading.textContent='Announcements';inbox.dataset.rsReportHistory='';inbox.append(heading);container.append(inbox);
  inbox.ontoggle=()=>{
   if(!inbox.open)return;
   inbox.replaceChildren(heading);
   for(const item of announcementCache||[]){
    const title=document.createElement('strong'),text=document.createElement('p');
    title.textContent=item.title;text.textContent=item.body;inbox.append(title,text);
   }
   if(!announcementCache?.length)inbox.append('No current announcements.');
  };
  box.ontoggle=async()=>{
   if(!box.open)return;
   body.textContent='Loading…';
   try{
    const rows=await ownReports();
    body.textContent=rows.length?'Latest reports · up to 100':'No reports sent yet.';
    for(const row of rows){
     const card=document.createElement('details'),line=document.createElement('summary'),details=document.createElement('p');
     line.textContent=[row.status,row.kind.replaceAll('-',' '),new Date(row.created_at).toLocaleDateString(),row.question_id].join(' · ');
     details.textContent=row.details+' — Report '+row.id;
     card.append(line,details);
     if(row.kind!=='technical'){
      const open=document.createElement('button');open.type='button';open.textContent='View question';
      open.onclick=async()=>{
       open.disabled=true;
       const id=row.question_id,course=id.match(/^(?:original-)?(mol|ren|cvp|fnd)/i)?.[1].toUpperCase();
       try{
        if(course)await window.reviewEnsureCourses?.([course]);
        if(course&&typeof loadCourseAssessments==='function')await loadCourseAssessments(course);
        const question=(typeof LEARNING!=='undefined'?LEARNING.questions:[])?.find(q=>q.id===id)
         ||(typeof ORIGINAL_EXAMS!=='undefined'?ORIGINAL_EXAMS.questions:[])?.find(q=>q.id===id)
         ||(typeof wrongEntriesInView==='function'?wrongEntriesInView():[]).find(x=>x.question.id===id)?.question
         ||window.reviewBookletAllQuestions?.(course)?.find(q=>q.id===id);
        const text=document.createElement('p');text.textContent=question?.bookletDisplayStem||question?.question||'Question unavailable in current materials.';
        open.replaceWith(text);
       }catch{open.disabled=false;open.textContent='Retry question'}
      };
      card.append(open);
     }
     body.append(card);
    }
   }catch(error){body.textContent=error.message}
  };
 }
 function openReport(questionId,technical=false,context={}){if(!escId(questionId)||document.querySelector('#rsReportDialog'))return;const dialog=document.createElement('dialog');dialog.className='rs-report-dialog';dialog.id='rsReportDialog';dialog.setAttribute('aria-labelledby','rsReportTitle');const form=document.createElement('form');form.method='dialog';const h=document.createElement('h2');h.id='rsReportTitle';h.textContent=technical?'Report a site issue':'Report a question';const p=document.createElement('p');p.textContent=technical?'Send a technical issue to the Alfaisal.Review team.':'Question '+questionId;form.append(h,p);let select=null;if(!technical){const reasonLabel=document.createElement('label');reasonLabel.textContent='Reason';select=document.createElement('select');select.name='kind';select.required=true;for(const [value,label] of reasons){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option)}reasonLabel.append(select);form.append(reasonLabel)}const detailLabel=document.createElement('label');detailLabel.textContent=technical?'What went wrong?':'What should be reviewed?';const textarea=document.createElement('textarea');textarea.name='details';textarea.maxLength=1000;textarea.required=true;textarea.placeholder='Describe the issue';detailLabel.append(textarea);const status=document.createElement('p');status.className='rs-report-status';status.setAttribute('role','status');const actions=document.createElement('div');actions.className='rs-report-actions';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.addEventListener('click',()=>dialog.close());const submit=document.createElement('button');submit.type='submit';submit.className='primary';submit.textContent='Send report';const draftKey=accountKey('draft:'+questionId),draft=stored('sessionStorage',draftKey);
 if(draft){textarea.value=draft.text||'';if(select)select.value=draft.kind;status.textContent='Draft restored.'}
 const save=()=>stored('sessionStorage',draftKey,{text:textarea.value,kind:select?.value});
 form.addEventListener('input',save);
 const discard=document.createElement('button');discard.type='button';discard.textContent='Discard draft';
 discard.onclick=()=>{stored('sessionStorage',draftKey,null);dialog.close()};
 cancel.textContent='Close';actions.append(cancel,discard,submit);
 if(!technical)ownReports().then(rows=>{
  if(!submit.disabled&&rows.some(row=>row.question_id===questionId&&['open','investigating'].includes(row.status)))status.textContent='You already have an open report for this question.';
 }).catch(()=>{});form.append(detailLabel,status,actions);dialog.append(form);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;status.textContent='Sending…';try{const response=await fetch(technical?'/api/control-center/student/technical-report':reportUrl,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({questionId:technical?'site-technical':questionId,kind:technical?'technical':select.value,details:textarea.value,context})}),result=await response.json();if(!response.ok)throw new Error(result.error||'Report could not be sent.');form.removeEventListener('input',save);stored('sessionStorage',draftKey,null);status.textContent='Report sent · '+result.id+' · Track it in Settings → My reports.';submit.textContent='Sent';discard.remove();textarea.readOnly=true;if(select)select.disabled=true}catch(error){status.textContent=error.message;submit.disabled=false}});dialog.showModal();(select||textarea).focus()}
 function addReportControl(article){if(!article.matches('[data-question-id]')||article.closest('#xpExam'))return;const qid=escId(article.dataset.questionId);if(!qid)return;if(!article.dataset.rsReportReady){article.dataset.rsReportReady='1';const button=document.createElement('button');button.type='button';button.className='rs-report-trigger';button.innerHTML='Report<span class="qf-wide"> question</span>';button.dataset.rsReport=qid;button.setAttribute('aria-label','Report question '+qid);const target=article.querySelector('[data-report-placement],.section-head,.xp-question-toolbar')||article;target.append(button)}const patch=errataCache?.get(qid);if(!patch||article.dataset.rsErrataReady||article.dataset.questionContext!=='review')return;article.dataset.rsErrataReady='1';const keys=['question','explanation'].filter(key=>patch.patch?.[key]);if(!keys.length)return;const note=document.createElement('aside');note.className='rs-reviewed-update';const heading=document.createElement('strong');heading.textContent='Reviewed content update';note.append(heading);for(const key of keys){const p=document.createElement('p');p.textContent=(key==='question'?'Clarified wording: ':'Explanation: ')+patch.patch[key];note.append(p)}const source=document.createElement('small');source.textContent='Source reviewed: '+patch.source;note.append(source);article.append(note)}
 function scan(container){if(container.matches?.('[data-question-id]'))addReportControl(container);container.querySelectorAll?.('[data-question-id]').forEach(addReportControl);if(!errataCache&&container.querySelector?.('[data-question-context=review]'))loadErrata();}
 function loadErrata(){if(errataCache||errataLoading)return;errataLoading=true;fetch(errataUrl,{credentials:'same-origin'}).then(async response=>{if(response.status===401)return {errata:[]};if(!response.ok)throw Error('Errata unavailable');return response.json()}).then(data=>{errataCache=new Map();for(const item of data.errata||[]){if(!errataCache.has(item.questionId))errataCache.set(item.questionId,item);}scan(document.querySelector('#content'))}).catch(()=>{errataCache=new Map()}).finally(()=>{errataLoading=false})}
 function mount(container){style();if(!container)return;scan(container);if(!observer){observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)scan(node);announcements()});observer.observe(container,{childList:true,subtree:true})}}
 function renderAnnouncements(){const host=document.querySelector('#content'),rows=announcementCache;if(!host||host.querySelector('.rs-announcement-stack')||!rows?.length)return;const stack=document.createElement('section');stack.className='rs-announcement-stack';stack.setAttribute('aria-label','Announcements');stack.setAttribute('aria-live','polite');for(const item of rows){
  const key=accountKey('notice:'+item.id),revision=item.updated_at||JSON.stringify([item.title,item.body,item.priority]);
  if(stored('localStorage',key)===revision)continue;
  const card=document.createElement('article');card.className='rs-announcement';card.dataset.priority=item.priority||'normal';const title=document.createElement('div');title.className='rs-announcement-title';title.textContent=item.title||'Announcement';const body=document.createElement('p');body.textContent=item.body||'';const close=document.createElement('button');close.type='button';close.className='rs-announcement-close';close.setAttribute('aria-label','Dismiss announcement');close.textContent='×';close.addEventListener('click',()=>{stored('localStorage',key,revision);card.remove();if(!stack.children.length)stack.remove()});card.append(title,body,close);stack.append(card)}if(stack.children.length)host.prepend(stack)}
 function announcements(){if(loadedAnnouncements){renderAnnouncements();return}if(announcementLoading)return;const host=document.querySelector('#content');if(!host)return;announcementLoading=true;fetch(noticeUrl,{credentials:'same-origin'}).then(async response=>{if(response.status===401)return {announcements:[]};if(!response.ok)throw Error('Announcements unavailable');return response.json()}).then(data=>{announcementCache=Array.isArray(data.announcements)?data.announcements:[];loadedAnnouncements=true;renderAnnouncements()}).catch(()=>{loadedAnnouncements=false}).finally(()=>{announcementLoading=false})}
 document.addEventListener('click',event=>{const technical=event.target.closest('[data-rs-technical]');if(technical){event.preventDefault();openReport('site-technical',true);return}const button=event.target.closest('[data-rs-report]');if(button){event.preventDefault();const article=button.closest('[data-question-id]');
 const {reportCourse,reportPaper,reportPage}=article?.dataset||{};
 openReport(button.dataset.rsReport,false,{course:reportCourse,paper:reportPaper,page:reportPage?Number(reportPage):undefined})}});
 window.reviewReportAttrs=(q,overrides={})=>{
  const id=q?.lectureIds?.[0]||q?.lectureId||q?.id||'';
  const course=overrides.course||(id.match(/^(?:original-)?(cvp|ren|mol125|mol|git|fnd)/i)?.[1]||'').toUpperCase()||window.reviewCourseScope;
  const page=Number(overrides.page??q?.page??q?.references?.[0]?.page);
  const paper=overrides.paper||q?.source||q?.references?.[0]?.source;
  return ' data-report-course="'+esc(course||'')+'" data-report-paper="'+esc(paper||'')+'" data-report-page="'+(Number.isSafeInteger(page)&&page>0?page:'')+'"';
 };
 window.ReviewStudioReportTools={mount,openTechnicalReport(){openReport('site-technical',true)},mountSettings(container){if(!container||container.querySelector('[data-rs-technical]'))return;const button=document.createElement('button');button.type='button';button.dataset.rsTechnical='';button.textContent='Report a technical issue';container.append(button);reportHistory(container)},refresh(){loadedAnnouncements=false;announcementCache=null;errataCache=null;announcements();loadErrata()}};
 function start(){const host=document.querySelector('#content');if(host){mount(host);announcements()}}
 if(document.documentElement.dataset.boot==='ready')start();else window.addEventListener('studio-ready',start,{once:true});
})();
