import {boundedJson} from './bounded-request.ts';
// Client telemetry must never retain arbitrary exception text, stacks, URLs or account data.
const KINDS=new Set(['Error','TypeError','ReferenceError','SyntaxError','RangeError','URIError','EvalError','AbortError','QuotaExceededError','SecurityError','NetworkError','NotAllowedError','Unknown']);
export function safeClientError(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const kind=typeof value.kind==='string'&&KINDS.has(value.kind)?value.kind:'Unknown';
 const number=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000000?v:0;
 const version=typeof value.version==='string'&&/^v[0-9]{1,4}\.[0-9]{2}$/.test(value.version)?value.version:'';
 const file=typeof value.file==='string'&&/^[a-z0-9][a-z0-9.-]{0,78}\.m?js$/i.test(value.file)?value.file:'';
 return {kind,file,line:number(value.line),col:number(value.col),version};
}
export async function readClientError(request,maxBytes=4000){
 try{return safeClientError(await boundedJson(request,maxBytes))}catch{return null}
}
