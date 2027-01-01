// The Worker needs the material roots without importing the full lecture registry.
export const currentCourses = {
 GIT: {slug:'git',unscheduled:true, label:'GIT',title:'Gastrointestinal system',assessmentPath:'materials/git113/18/interactive-assessments.json'},
 MOL125: {slug:'mol125',unscheduled:true,noOspe:true, label:'MOL 2',title:'Molecular medicine',assessmentPath:'materials/mol125/18/interactive-assessments.json'},
 FND: {slug:'fnd',label:'FND',title:'Foundation Block',batch:19,archived:true,unscheduled:true,assessmentPath:'materials/fnd111/19/interactive-assessments.json'},
};

export const roots=Object.freeze({
 REN:'materials/ren123/',MOL:'materials/mol114/',CVP:'materials/cvp-',
 ...Object.fromEntries(Object.entries(currentCourses).map(([id,c])=>[id,c.assessmentPath.slice(0,c.assessmentPath.lastIndexOf('/')+1)]))
});
export const builderRoot='/api/control-center/student/subjects';
export const builderId=id=>typeof id==='string'&&/^[A-Z][A-Z0-9]{1,9}$/.test(id)&&!Object.hasOwn(roots,id);
export function subjectPath(path){
 const [id,file,...other]=path.slice(builderRoot.length+1).split('/');
 return path===builderRoot||path.startsWith(builderRoot+'/')&&builderId(id)&&!other.length&&
  (file===undefined||file==='papers'||/^[a-f0-9]{32}\.(pdf|png|glb|tile)$/.test(file));
}

// Limit a dynamic subject download to its student-facing data and explicitly linked files.
export function subjectFiles(course){
 const keys=new Set();
 for(const l of course.lectures)for(const k of [l.slides,l.transcript])if(k)keys.add(k);
 for(const s of course.sets)if(s.source)keys.add(s.source);
 for(const lab of course.labs)if(lab.type==='model'){keys.add(lab.preview);keys.add(lab.file)}
 return [...keys].map(key=>{
  const path=builderRoot+'/'+course.id+'/'+key;
  if(!/^[a-f0-9]{32}\.(pdf|png|glb)$/.test(key)||!subjectPath(path))throw Error('Invalid subject file.');
  return path;
 });
}

export async function savedRange(response,range){
 if(!range)return response;
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 const bytes=await response.arrayBuffer(),size=bytes.byteLength;
 const start=match?.[1]?Number(match[1]):Math.max(0,size-Number(match?.[2]));
 const end=match?.[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1;
 if(!match||!Number.isSafeInteger(start)||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 const headers=new Headers(response.headers);
 headers.delete('Content-Encoding');headers.set('Content-Length',String(end-start+1));headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
 return new Response(bytes.slice(start,end+1),{status:206,headers});
}
