// Browser caching and request cost for the app's own static files.
//
// Every request still goes through sign-in. These helpers only decide:
// 1. how long the browser may reuse a static file it already downloaded, and
// 2. whether a request is a plain static file that does not need the per-request account lookup.

/** Build output whose file name contains a content hash: a changed file always gets a new name. */
const HASHED=/^\/_studio\/[\w.-]+-[0-9a-f]{16}\.(?:m?js|css|json\.gz)$/;
const FONT=/^\/fonts\/[\w.-]+\.woff2$/;
const STATIC=/\.(?:m?js|css|woff2|png|svg|ico|webmanifest|json(?:\.gz)?)$/;

/**
 * Cache-Control for a successful static response, or null to keep the server's own header.
 * "private" keeps the copy in the signed-in browser only, never in a shared cache.
 */
export function staticCacheControl(pathname){
 if(HASHED.test(pathname))return 'private, max-age=31536000, immutable';
 if(FONT.test(pathname))return 'private, max-age=604800';
 return null;
}

/**
 * A page left open across a release asks for module copies the new release no longer has. The plain file does the same job.
 * It is marked so that neither the browser nor the offline helper keeps it under the old name.
 */
export async function moduleStandIn(pathname,response,fetchAsset){
 const name=response?.status===404&&/^\/_studio\/([\w-]+)-[0-9a-f]{16}\.(m?js)$/.exec(pathname);
 if(!name||/^(?:client|course)/.test(name[1])&&name[2]==='js')return response;
 const plain=await fetchAsset('/'+name[1]+'.'+name[2]);
 if(plain.status!==200)return response;
 const headers=new Headers(plain.headers);headers.set('Cache-Control','no-store');headers.set('X-Review-Stand-In','1');
 return new Response(plain.body,{status:200,headers});
}

export function withStaticCache(pathname,response){
 // 304s carry it too: the browser updates its stored copy's freshness from the 304, so files cached
 // under an older header stop being re-checked after one visit.
 const value=[200,304].includes(response?.status)?staticCacheControl(pathname):null;
 if(!value)return response;
 const headers=new Headers(response.headers);headers.set('Cache-Control',value);
 return new Response(response.status===304?null:response.body,{status:response.status,statusText:response.statusText,headers});
}

/**
 * A GET/HEAD for one of the app's own code, style, font, icon or data files: no personal data and no write.
 * API routes, private course files (materials/ and manifest site assets) and pages are never static here.
 * @param {string} path @param {string} method @param {(path:string)=>unknown} [isPrivateAsset]
 */
export function isStaticFile(path,method,isPrivateAsset=()=>false){
 if(!['GET','HEAD'].includes(method))return false;
 if(!path||path.startsWith('api/')||path.startsWith('auth/')||path.startsWith('materials/')||path.startsWith('staging/'))return false;
 if(isPrivateAsset(path))return false;
 return STATIC.test(path);
}

/** The production database marker never changes for a binding, so one positive check per isolate is enough. */
export function productionDatabaseCheck(check){
 let verified=false;
 return async db=>{if(verified)return true;verified=await check(db);return verified};
}
