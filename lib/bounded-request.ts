/** Bounded request decoding: count actual bytes, regardless of Content-Length. */
export class RequestTooLarge extends Error {}
export async function readBounded(request:Pick<Request,'headers'|'body'>,limit:number):Promise<Uint8Array<ArrayBuffer>>{
 const declared=request.headers.get('content-length');
 // Reject early, but close the body first so its source does not keep producing into an abandoned stream.
 if(declared!==null&&Number(declared)>limit){await request.body?.cancel().catch(()=>{});throw new RequestTooLarge('Request is too large.')}
 const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
 if(reader)try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel().catch(()=>{});throw new RequestTooLarge('Request is too large.')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}return bytes;
}
export async function boundedJson(request:Pick<Request,'headers'|'body'>,limit:number){
 return JSON.parse(new TextDecoder().decode(await readBounded(request,limit)));
}
// Counts while the form reader works, so the upload is not joined into one block first.
export async function boundedForm(request:Request,limit:number):Promise<FormData>{
 const tooLarge=new RequestTooLarge('Request is too large.');
 if(Number(request.headers.get('content-length'))>limit){await request.body?.cancel().catch(()=>{});throw tooLarge}
 let size=0;
 const counted=request.body?.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){size+=chunk.byteLength;if(size>limit)throw tooLarge;controller.enqueue(chunk)}}));
 try{return await new Response(counted,{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData()}
 catch(error){throw size>limit?tooLarge:error}
}
