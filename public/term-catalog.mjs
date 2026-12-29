import {currentCourses,termLessons} from './course-registry.mjs';

const tools={learning:'Lessons',practice:'Practice',booklet:'Booklet',library:'Materials'};

function courseRows(route){
 return Object.entries(currentCourses).map(([courseId,course])=>
  `<button type="button" class="term-course" data-workspace="${course.slug}/${route}">
   <strong>${course.label}</strong><span>${termLessons.filter(item=>item.course===courseId).length} lessons · ${course.builder?"Batch "+course.batch:"18th Batch"}</span><b aria-hidden="true">›</b>
  </button>`).join('');
}

export function termPage(route,course,{embedded=false}={}){
 const config=currentCourses[course];
 const title=config?.label||tools[route]||'Courses';
 const heading=embedded?(config?'<h2>'+title+'</h2>':''):studioPageHeading(title,config?.builder?'Batch '+config.batch:config?'18th Batch · Early study':'');
 if(config){
  return heading+
   `<div class="term-tabs">${['learning','practice','library'].map(id=>
    `<button type="button" data-workspace="${config.slug}/${id}" aria-pressed="${route===id}">${tools[id]}</button>`).join('')}</div>`;
 }
 return heading+
  `<div class="term-rows">${courseRows(route)}</div>`;
}
