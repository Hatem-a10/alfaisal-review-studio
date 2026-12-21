import {courses,currentCourses} from './course-registry.mjs';

const names={MOL:'Molecular Medicine',REN:'Renal',CVP:'Cardiovascular & Pulmonary'};
const tools={learning:'Lessons',practice:'Practice',booklet:'Booklet',library:'Materials',labs:'Labs',ospe:'OSPE',anatomy:'3D Anatomy Lab'};
const archiveButton='<button type="button" data-view="archive">Archived courses</button>';

function courseRows(route){
 return Object.values(currentCourses).map(course=>
  `<button type="button" class="term-course" data-workspace="${course.slug}/${route}">
   <strong>${course.label}</strong><span>Awaiting materials</span><b aria-hidden="true">›</b>
  </button>`).join('');
}

export function termHome(){
 return `<section class="ln-browser term-home" data-ln-where="home">
  <div class="ln-band"><h2>Current courses</h2>${archiveButton}</div>
  <div class="term-rows">${courseRows('learning')}</div>
 </section>`;
}

export function termPage(route,course,{embedded=false}={}){
 const config=currentCourses[course];
 const title=config?.label||tools[route]||'Courses';
 const heading=embedded?(config?'<h2>'+title+'</h2>':''):studioPageHeading(title,'',archiveButton);
 if(config){
  return heading+
   `<div class="term-tabs">${['learning','practice','library'].map(id=>
    `<button type="button" data-workspace="${config.slug}/${id}" aria-pressed="${route===id}">${tools[id]}</button>`).join('')}</div>`+
   (embedded?'':studioState('empty',`${tools[route]} for ${title} will appear here once published.`));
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
