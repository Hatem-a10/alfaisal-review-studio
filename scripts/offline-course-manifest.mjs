import {roots} from '../public/offline-catalog.mjs';
import {expectedAssets} from './check-production-assets.mjs';
import {readFileSync} from 'node:fs';import path from 'node:path';
import {reviewedOverlayPaths} from '../public/booklet-reviewed-overlay.mjs';
import {activeBookletPaths} from '../public/active-booklet-core.mjs';
import {MAX_CACHE_BYTES,offlineCoursePath} from '../public/phase3-cache-policy.mjs';
export function courseOfflineManifest(root){
 const read=p=>JSON.parse(readFileSync(path.join(root,p),'utf8')),mol=read('public/mol-study-assets.json'),active=read('lib/active-booklet-assets.json');
 const source={REN:[...read('public/renal-materials.json'),...read('lib/renal-assessment-assets.json')],MOL:[...mol.sources,mol.assessments]};
 const registered=expectedAssets();
 const rank=p=>/interactive-assessments|practice-/.test(p)?0:p.endsWith('.json')?1:p.endsWith('.pdf')?2:3;
 for(const [id,prefix] of Object.entries(roots)){
  if(source[id])continue;
  source[id]=registered.filter(r=>r.path.startsWith(prefix)&&/\.(json|pdf|webp|png|jpg)$/i.test(r.path))
    .sort((a,b)=>rank(a.path)-rank(b.path)||a.size-b.size);
 }
 const result={courses:{},excluded:{},sizes:{}};
 for(const [course,rows] of Object.entries(source)){
  const booklet=active.filter(r=>offlineCoursePath(course,'/api/site-assets/'+r.path)&&(
   '/api/site-assets/'+r.path===activeBookletPaths[course]||'/api/site-assets/'+r.path===reviewedOverlayPaths[course]||r.path.includes('/booklet-context/')));
  const candidates=[...booklet,...rows];
  const seen=new Set();let bytes=0,excluded=0;const entries=[];
  for(const r of candidates){const p='/api/site-assets/'+r.path;if(seen.has(p))continue;seen.add(p);if(entries.length>=300||!offlineCoursePath(course,p)||!Number.isSafeInteger(r.size)||r.size<=0||r.size>MAX_CACHE_BYTES||!(/^[0-9a-f]{64}$/.test(r.sha))||bytes+r.size>100000000){excluded++;continue}entries.push({path:p,size:r.size,sha:r.sha});bytes+=r.size}
  result.sizes[course]=bytes;result.courses[course]=entries;result.excluded[course]=excluded;
 }
 return result;
}
