const origin = 'https://published-course-files.internal';
const courseKey = /^(?:site-assets\/data|study-assets-v1)\/[a-f0-9]{64}$/;

export function courseStorage(bucket, reader) {
  if (!reader) return bucket;

  async function read(method, key, options) {
    const local = method === 'HEAD' ? await bucket.head(key) : await bucket.get(key, options);
    if (local || !courseKey.test(key)) return local;
    const headers = {};
    const range = options?.range;
    if (range) headers.Range = `bytes=${range.offset}-${range.offset + range.length - 1}`;
    const result = await reader.fetch(new Request(origin + '/' + key, {method, headers}));
    if (result.status === 404) return null;
    const size = Number(result.headers.get('X-Object-Size'));
    if (result.status !== (range ? 206 : 200) ||
      !Number.isSafeInteger(size) || size <= 0 || method === 'GET' && !result.body) {
      await result.body?.cancel();
      throw Error('Published course storage is unavailable.');
    }
    if (method === 'HEAD') return {size};
    return {size, body:result.body, arrayBuffer:()=>result.arrayBuffer()};
  }

  return {head:key=>read('HEAD',key), get:(key,options)=>read('GET',key,options)};
}

export async function publishedCourseResponse(request, bucket, published) {
  const path = new URL(request.url).pathname.slice(1);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405});
  if (!courseKey.test(path) || !published.has(path)) return new Response(null,{status:404});
  const size = published.get(path);
  const rawRange = request.headers.get('Range');
  let range;
  if (rawRange && request.method === 'GET') {
    const match = /^bytes=(\d+)-(\d+)$/.exec(rawRange);
    const offset = Number(match?.[1]), end = Number(match?.[2]);
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(end) || end < offset || end >= size) return new Response(null,{status:416});
    range = {offset,length:end-offset+1};
  }
  const object = request.method === 'HEAD' ? await bucket.head(path) : await bucket.get(path,range?{range}:undefined);
  if (!object) return new Response(null,{status:404});
  if (object.size !== size) {
    await object.body?.cancel();
    return new Response(null,{status:503});
  }
  return new Response(request.method === 'HEAD' ? null : object.body,{
    status:range ? 206 : 200,
    headers:{'X-Object-Size':String(size),'Content-Length':String(range?.length ?? size),'Cache-Control':'no-store'},
  });
}

export async function publishedCourseInventory(reader) {
  if (!reader) return null;
  const response = await reader.fetch(new Request(origin + '/inventory'));
  if (!response.ok) throw Error('Published course storage inventory is unavailable.');
  const entries = await response.json();
  if (!Array.isArray(entries)) throw Error('Invalid published course storage inventory.');
  return new Map(entries.filter(row=>Array.isArray(row) && courseKey.test(row[0]) && Number.isSafeInteger(row[1])));
}
