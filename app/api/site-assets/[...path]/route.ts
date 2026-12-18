import {env} from 'cloudflare:workers';
import {courseStorage} from '../../../../lib/published-course-reader.mjs';
import {serveAsset} from '../../../../lib/site-assets';
export const dynamic='force-dynamic';
import {rawCourseTranscriptPath} from '../../../../public/phase3-cache-policy.mjs';

// The Worker serves raw transcripts before this route, after checking the current staff role.
async function readAsset(request:Request,{params}:{params:Promise<{path:string[]}>},headOnly=false){
 if(!request.headers.get('oai-authenticated-user-id'))return new Response('Sign in required',{status:401});
 const path=(await params).path.join('/');
 if(rawCourseTranscriptPath('/'+path))return new Response('Administrator access required',{status:403,headers:{'Cache-Control':'no-store'}});
 if(!env.BUCKET)return new Response('Storage unavailable',{status:503});
 return serveAsset(request,courseStorage(env.BUCKET,env.REVIEW_STUDIO_DEPLOYMENT==='staging'?env.PUBLISHED_COURSE_FILES:undefined),path,headOnly);
}
export const GET=(request:Request,context:{params:Promise<{path:string[]}>})=>readAsset(request,context);
export const HEAD=(request:Request,context:{params:Promise<{path:string[]}>})=>readAsset(request,context,true);
