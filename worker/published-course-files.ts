import {integrityAssets,dataKey} from '../lib/site-assets';
import {STUDY_ASSETS} from '../lib/study-asset-registry';
import {listStorage} from '../lib/admin-storage-breakdown.mjs';
import {publishedCourseResponse} from '../lib/published-course-reader.mjs';

const published = new Map([
  ...integrityAssets().map(asset => [dataKey(asset.sha),asset.size] as const),
  ...STUDY_ASSETS.map(asset => ['study-assets-v1/'+asset.sha,asset.size] as const),
]);

export default {
  async fetch(request:Request,env:{PUBLISHED:R2Bucket}) {
    if (request.method==='GET' && new URL(request.url).pathname==='/inventory') {
      const listing=await listStorage(env.PUBLISHED,'site-assets/data/');
      if (!listing.complete) return new Response(null,{status:503});
      const rows=listing.objects.filter(object=>published.get(object.key)===object.size);
      return Response.json(rows.map(object=>[object.key,object.size]),{headers:{'Cache-Control':'no-store'}});
    }
    return publishedCourseResponse(request,env.PUBLISHED,published);
  },
};
