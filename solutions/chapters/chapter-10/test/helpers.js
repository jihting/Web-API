import { mkdtemp,rm,readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { openDatabase,seed,snapshot } from '../src/db.js';
import { createApp } from '../src/app.js';
import { createToken } from '../src/auth.js';
import { mysqlFixture } from './mysql-fixture.js';
export const png=readFileSync(new URL('./fixtures/valid-cover.png',import.meta.url));
export async function fixture(t) {
 const dir=await mkdtemp(join(tmpdir(),'articlehub-test-'));const db=process.env.ARTICLEHUB_MYSQL_PORT?mysqlFixture():openDatabase(join(dir,'test.sqlite'));seed(db);
 const secret='isolated-test-secret-with-at-least-32-characters'; const storage=join(dir,'uploads');
 const server=createApp({db,storage,secret}).listen(0,'127.0.0.1');await once(server,'listening');
 t.after(async()=>{await new Promise(r=>server.close(r));db.close();await rm(dir,{recursive:true,force:true});});
 const origin='http://127.0.0.1:'+server.address().port;
 async function request(path,options={}) {
  const {user,body,raw,headers={},method='GET'}=options;
  if(user)headers.Authorization='Bearer '+createToken(user,secret);
  if(body!==undefined){headers['Content-Type']='application/json';}
  const res=await fetch(origin+path,{method,headers,body:raw??(body===undefined?undefined:JSON.stringify(body))});
  const text=await res.text();let json;try{json=JSON.parse(text);}catch{}
  return {status:res.status,headers:res.headers,body:json,text};
 }
 return {db,request,secret,origin,storage,snapshot:()=>snapshot(db),files:async()=>{try{return await readdir(storage);}catch{return [];}}};
}
export const valid={title:'New Article',body:'Thoughtful body',status:'draft',categoryIds:[1]};
export function upload(bytes=png,type='image/png',filename='cover.png',field='file') {
 const data=new FormData();data.append(field,new Blob([bytes],{type}),filename);data.append('altText','Accessible cover');return data;
}
