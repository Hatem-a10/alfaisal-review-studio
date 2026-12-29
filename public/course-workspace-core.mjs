import {courses,currentCourses} from './course-registry.mjs';

export const archiveViews=['learning','booklet','practice','labs','ospe','library'];
export const renalViews=['dashboard',...archiveViews];
const bySlug=new Map(Object.entries({...courses,...currentCourses}).map(([id,course])=>[course.slug,[id,course]]));
// CVP links saved before its address changed keep opening.
bySlug.set('archive',['CVP',courses.CVP]);

export function workspaceRoute(hash){
 if(typeof hash!=='string'||!hash.trim())return null;
 const [slug,view,...rest]=hash.replace(/^#/,'').split('/');
 const entry=bySlug.get(slug)||Object.entries(currentCourses).find(([,c])=>c.builder&&c.slug===slug);
 if(rest.length||!entry)return null;
 const [course,config]=entry;
 if(Object.hasOwn(currentCourses,course)){
  return ['learning','practice','library','booklet'].includes(view)||view==='ospe'&&!config.noOspe?{course,view}:null;
 }
 if(view==='microscope')return course==='REN'?{course,view}:null;
 if(view==='anatomy')return ['REN','CVP'].includes(course)?{course,view}:null;
 if(archiveViews.includes(view)&&!(view==='ospe'&&config.noOspe)||view==='dashboard'&&course==='REN')return {course,view};
 return null;
}
export function renalSessions(events, matches, kinds){
 const seen=new Set();
 if(!Array.isArray(events)||!Array.isArray(kinds)||typeof matches!=='function')return [];
 return events.filter(event=>{
  if(!event||event.course!=='REN'||typeof event.title!=='string'||!event.title.trim()||!kinds.includes(event.kind)||!matches(event))return false;
  const key=JSON.stringify([event.title,event.detail||'']);
  if(seen.has(key))return false;
  seen.add(key);
  return true;
 });
}


export function isCvpStudyItem(item){
 if(!item)return false;
 return [item.course,item.scope,item.id,item.title,item.name,item.displayName,item.lectureId,item.source,item.url,
  ...(Array.isArray(item.lectureIds)?item.lectureIds:[item.lectureIds]),...(Array.isArray(item.references)?item.references:[item.references]).map(ref=>typeof ref==='string'?ref:ref?.source)]
  .some(label=>typeof label==='string'&&/(?:^|[^a-z0-9])cvp(?:[-_ ]?112|19|[-_]|\b)/i.test(label));
}

 // Account-scoped device storage is hydrated before this module runs. Keep archive
 // navigation local to its workspace rather than replacing the last active course.
export function createPracticeCoursePreference(storage){
 const key='alfaisal-review-studio-v1-practice-course';
 const active=course=>course==='REN'||course==='MOL';
 let last='REN';
 try{const saved=storage.getItem(key);if(active(saved))last=saved;}catch{}
 return {
  remember(route){
   if(!['practice','booklet'].includes(route?.view)||!active(route.course)||route.course===last)return;
   last=route.course;
   try{storage.setItem(key,last);}catch{}
  },
  resolve(context,archiveAllowed=false){
   if(['practice','booklet'].includes(context?.view)){
    if(active(context.course)||context.course==='CVP'&&archiveAllowed)return context.course;
   }
   return last;
  }
 };
}
