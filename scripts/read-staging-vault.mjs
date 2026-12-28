// Offline reader. Only accept a trusted snapshot. No remote writes or disk extraction.
import {privateDecrypt,createPrivateKey} from 'node:crypto';
export async function readVault(day,pkcs8,read,receive){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Invalid snapshot day');
 const key=createPrivateKey({format:'der',type:'pkcs8',key:Buffer.from(pkcs8,'base64')});
 async function open(path){
  const data=Buffer.from(await read(path));
  const raw=privateDecrypt({key,oaepHash:'sha256'},data.subarray(0,384));
  const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  return Buffer.from(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(384,396),additionalData:Buffer.from(path)},aes,data.subarray(396)));
 }
 const json=async name=>JSON.parse((await open(day+'/'+name)).toString());
 const manifest=await json('complete'),database=await json('database');
 let count=0,total=0;
 for(let i=0;i<manifest.pages;i++){
  for(const entry of await json('index-'+i)){
   count++;
   for(let offset=0;offset<entry.size||!offset;offset+=manifest.chunk){
    const bytes=entry.size?await open('parts/'+entry.id+'/'+offset):Buffer.alloc(0);
    if(bytes.length!==Math.min(manifest.chunk,entry.size-offset))throw Error('Incomplete part');
    total+=bytes.length;
    await receive(entry,offset,bytes);
   }
  }
 }
 if(manifest.day!==day||count!==manifest.files||total!==manifest.bytes)throw Error('Incomplete archive');
 return database;
}
