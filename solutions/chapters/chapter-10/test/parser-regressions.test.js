import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { fixture, valid } from './helpers.js';
import { createToken } from '../src/auth.js';

const boundary='parser-regression-boundary';
const partial=`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="cover.png"\r\nContent-Type: image/png\r\n\r\nstarted file without terminating boundary`;
const uploadHeaders=secret=>({'Content-Type':`multipart/form-data; boundary=${boundary}`,Authorization:'Bearer '+createToken(1,secret)});

function sendChunks(origin,path,headers,chunks) {
 return new Promise((resolve,reject)=>{
  const req=httpRequest(origin+path,{method:'POST',headers},res=>{
   const data=[];res.on('data',c=>data.push(c));res.on('error',reject);
   res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(data).toString('utf8'))}));
  });
  req.on('error',reject);req.setTimeout(5000,()=>req.destroy(Error('request timeout')));
  // Delayed writes force distinct incoming data events, including inside a UTF-8 sequence.
  (async()=>{for(const chunk of chunks){req.write(chunk);await new Promise(r=>setTimeout(r,40));}req.end();})().catch(reject);
 });
}

test('JSON split UTF-8 writes preserve exact response and stored text; limit counts raw bytes',async t=>{
 const f=await fixture(t);const headers={'Content-Type':'application/json',Authorization:'Bearer '+createToken(1,f.secret)};
 const payload=Buffer.from(JSON.stringify({...valid,title:'Café',body:'雪 😀'}));
 const split=payload.indexOf(Buffer.from('é'))+1;
 const r=await sendChunks(f.origin,'/api/v1/articles',headers,[payload.subarray(0,split),payload.subarray(split)]);
 assert.equal(r.status,201);assert.equal(r.body.data.title,'Café');assert.equal(r.body.data.body,'雪 😀');
 const stored=f.db.prepare('SELECT * FROM articles WHERE id=?').get(r.body.data.id);
 assert.equal(stored.title,'Café');assert.equal(stored.body,'雪 😀');
 const read=await f.request('/api/v1/articles/'+r.body.data.id,{user:1});assert.equal(read.body.data.title,'Café');assert.equal(read.body.data.body,'雪 😀');
 const small=Buffer.from(JSON.stringify({...valid,title:'Café'}));
 const exact=Buffer.concat([small,Buffer.alloc(150000-small.length,32)]);
 assert.equal((await sendChunks(f.origin,'/api/v1/articles',headers,[exact])).status,201);
 const before=f.snapshot();
 const tooLarge=Buffer.concat([exact,Buffer.from(' ')]);
 assert.equal((await sendChunks(f.origin,'/api/v1/articles',headers,[tooLarge])).status,413);
 assert.deepEqual(f.snapshot(),before);
});

test('truncated multipart file returns controlled 400 without SQL or disk writes',async t=>{
 const f=await fixture(t);const before=f.snapshot();const files=await f.files();
 const r=await sendChunks(f.origin,'/api/v1/articles/1/cover-image',uploadHeaders(f.secret),[Buffer.from(partial)]);
 assert.equal(r.status,400);assert.equal(r.body.error.code,'VALIDATION_ERROR');
 assert.deepEqual(f.snapshot(),before);assert.deepEqual(await f.files(),files);
 assert.equal((await f.request('/api/v1/articles/1')).status,200);
});

test('subprocess survives malformed file parts and aborted uploads then serves subsequent reads', {timeout:15000},async t=>{
 // The subprocess is intentionally SQLite, even during the MySQL suite; the preceding tests use the selected engine.
 const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('ARTICLEHUB_MYSQL_')));
 const child=fork(new URL('./fixtures/parser-server.js',import.meta.url),[],{env,stdio:['ignore','ignore','pipe','ipc']});
 let stderr='';child.stderr.on('data',c=>stderr+=c);
 const exited=once(child,'exit');
 t.after(async()=>{if(child.exitCode===null && child.signalCode===null){child.kill('SIGTERM');await exited;}});
 const ready=await Promise.race([once(child,'message').then(([m])=>m),exited.then(([code])=>{throw Error(`server exited ${code}: ${stderr}`);})]);
 const path='/api/v1/articles/1/cover-image';
 // Assert process survival first so the inherited failure is reported with its actual uncaught FileStream error.
 let response,error;
 try{response=await sendChunks(ready.origin,path,uploadHeaders(ready.secret),[Buffer.from(partial)]);}catch(e){error=e;}
 await new Promise(r=>setTimeout(r,100));
 assert.equal(child.exitCode,null,`malformed file killed subprocess: ${stderr}`);
 assert.ifError(error);assert.equal(response.status,400);assert.equal(response.body.error.code,'VALIDATION_ERROR');
 assert.equal((await fetch(ready.origin+'/api/v1/articles/1')).status,200);
 await new Promise((resolve,reject)=>{
  const req=httpRequest(ready.origin+path,{method:'POST',headers:uploadHeaders(ready.secret)});
  req.on('error',()=>{});req.on('close',resolve);req.on('socket',s=>s.on('error',()=>{}));
  req.write(partial);setTimeout(()=>req.destroy(),100);setTimeout(()=>reject(Error('abort timeout')),2000).unref();
 });
 await new Promise(r=>setTimeout(r,100));
 assert.equal(child.exitCode,null,`aborted upload killed subprocess: ${stderr}`);
 assert.equal((await fetch(ready.origin+'/api/v1/articles/1')).status,200);
 child.kill('SIGTERM');const [code]=await exited;assert.equal(code,0,stderr);
});
