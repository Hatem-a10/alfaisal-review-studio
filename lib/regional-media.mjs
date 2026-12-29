// Per-isolate short-lived bytes for immutable teaching illustrations and slide
// ranges only. Never keep Request, Response, auth headers, user files or streams.
export function regionalMedia(limit=4194304,ttl=120000){
 const entries=new Map();let bytes=0;
 const discard=key=>{bytes-=entries.get(key).body.byteLength;entries.delete(key)};
 return {
  key(asset,start,end){
   if(!/^[0-9a-f]{64}$/.test(asset.sha)||!/^materials\/.+\.(png|jpg|jpeg|webp|rslide)$/i.test(asset.path)||end-start+1>262144)return '';
   return asset.sha+'/'+start+'-'+end;
  },
  get(key){
   const item=entries.get(key);if(!item)return;
   if(item.until<=Date.now()){discard(key);return}
   entries.delete(key);entries.set(key,item);
   return item.body.slice(0);
  },
  put(key,body){
   if(!key||!body.byteLength||body.byteLength>limit)return;
   if(entries.has(key))discard(key);
   while(entries.size>=256||bytes+body.byteLength>limit)discard(entries.keys().next().value);
   entries.set(key,{body:body.slice(0),until:Date.now()+ttl});bytes+=body.byteLength;
  }
 };
}
