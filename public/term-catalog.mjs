import {courses,currentCourses,termLessons} from './course-registry.mjs';

const names={MOL:'Molecular Medicine',REN:'Renal',CVP:'Cardiovascular & Pulmonary'};
const tools={learning:'Lessons',practice:'Practice',booklet:'Booklet',library:'Materials',labs:'Labs',ospe:'OSPE',anatomy:'3D Anatomy Lab'};
const archiveButton='<button type="button" data-view="archive">Archived courses</button>';

function courseRows(route){
 return Object.entries(currentCourses).map(([courseId,course])=>
  `<button type="button" class="term-course" data-workspace="${course.slug}/${route}">
   <strong>${course.label}</strong><span>${termLessons.filter(item=>item.course===courseId).length} lessons · 18th Batch</span><b aria-hidden="true">›</b>
  </button>`).join('');
}

export function termHome(){
 return `<section class="ln-browser term-home" data-ln-where="home">
  <div class="ln-band"><h2>Current courses</h2>${archiveButton}</div>
  <div class="term-rows">${courseRows('learning')}</div>
 </section>`;
}

function practiceList(course){
 const pack=window.reviewTermPack(course);
 if(!pack)return '';
 const groups=[...new Set(pack.items.map(item=>item.group))];
 const booklets=pack.sources.filter(source=>source.kind==='Booklet');
 const links=booklets.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join('');
 const practice=groups.map(group=>`<section class="archive-course"><h2>${esc(group)}</h2>
  <div class="archive-tools">${pack.items.filter(x=>x.group===group).sort((a,b)=>a.code.localeCompare(b.code,'en',{numeric:true})).map(x=>
   `<button type="button" data-term-quiz="${x.id}">${esc(x.code+' · '+x.title)}</button>`).join('')}</div></section>`).join('');
 return `<div class="archive-list">${links?'<section class="archive-course"><h2>Booklets</h2><div class="archive-tools">'+links+'</div></section>':''}${practice}</div>`;
}

export function termPage(route,course,{embedded=false}={}){
 const config=currentCourses[course];
 const title=config?.label||tools[route]||'Courses';
 const heading=embedded?(config?'<h2>'+title+'</h2>':''):studioPageHeading(title,config?'18th Batch · Early study':'',archiveButton);
 if(config){
  return heading+
   `<div class="term-tabs">${['learning','practice','library'].map(id=>
    `<button type="button" data-workspace="${config.slug}/${id}" aria-pressed="${route===id}">${tools[id]}</button>`).join('')}</div>`+
   (embedded?'':practiceList(course));
 }
 return heading+
  `<div class="term-rows">${courseRows(route)}</div>`;
}

export function archiveIndex(allowCvp,records){
 const cards=Object.entries(courses).filter(([id,c])=>c.archived&&(id!=='CVP'||allowCvp)).reverse().map(([id,c])=>{
  const passes=Object.entries(records).filter(([key])=>key.startsWith(id+'-'))
   .reduce((n,[,record])=>n+[0,1,2].filter(i=>record?.done?.[i]).length,0);
  const routes=['learning','practice','booklet','library'];
  if(id!=='MOL')routes.push('labs','ospe');
  if(id==='CVP')routes.push('anatomy');
  return `<section class="archive-course">
   <div><h2>${c.label} · ${names[id]}</h2>
   <small>${passes} completed review ${passes===1?'pass':'passes'}</small></div>
   <div class="archive-tools">${routes.map(route=>
    `<button type="button" data-workspace="${c.slug}/${route}" aria-label="${c.label} ${tools[route]}">${tools[route]}</button>`
   ).join('')}</div>
  </section>`;
 });
 return studioPageHeading('Archived courses','','<button type="button" data-view="dashboard">← Home</button>')+
  '<div class="archive-list">'+cards.join('')+'</div>';
}
