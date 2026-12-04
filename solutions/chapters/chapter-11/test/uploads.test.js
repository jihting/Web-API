import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture,upload,png } from './helpers.js';
import { MAX_FILE } from '../src/app.js';
test('real multipart PNG upload stores safe metadata/bytes, controlled retrieval and replacement',async t=>{
 const f=await fixture(t);const r=await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw:upload()});assert.equal(r.status,201);
 assert.equal(r.body.data.filename,'cover.png');assert.equal(r.body.data.mimeType,'image/png');assert.equal(r.body.data.sizeBytes,png.length);assert.equal(r.body.data.altText,'Accessible cover');assert.equal('storage_key' in r.body.data,false);
 const response=await fetch(f.origin+r.body.data.links.download);assert.equal(response.status,200);assert.deepEqual(Buffer.from(await response.arrayBuffer()),png);assert.equal(response.headers.get('x-content-type-options'),'nosniff');
 assert.equal((await f.files()).length,1);assert.match(f.db.prepare('SELECT checksum FROM files').get().checksum,/^[a-f0-9]{64}$/);
 assert.equal((await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:4,raw:upload()})).status,201);
 assert.equal((await f.request(r.body.data.links.download)).status,404);
 const draft=await f.request('/api/v1/articles/3/cover-image',{method:'POST',user:1,raw:upload()});assert.equal(draft.status,201);assert.equal((await f.request(draft.body.data.links.download)).status,404);assert.equal((await f.request(draft.body.data.links.download,{user:1})).status,200);
 assert.equal((await f.request('/api/v1/files/999')).status,404);
});
test('upload missing auth, wrong role, missing/empty/spoofed/oversize files leave SQL and disk unchanged',async t=>{
 const f=await fixture(t);const before=f.snapshot();
 for(const [user,raw,status] of [[undefined,upload(),401],[2,upload(),403],[1,new FormData(),400],[1,upload(Buffer.alloc(0)),400],[1,upload(Buffer.from('not a png')),415],[1,upload(png,'text/html','cover.html'),415],[1,upload(Buffer.alloc(MAX_FILE+1)),413],[1,upload(png,'image/png','cover.png','wrong'),400]]) {const r=await f.request('/api/v1/articles/1/cover-image',{method:'POST',user,raw});assert.equal(r.status,status);assert.deepEqual(f.snapshot(),before);assert.deepEqual(await f.files(),[]);}
 // Exactly MAX_FILE is accepted when the structural PNG trailer is preserved; MAX_FILE+1 is denied.
 const bytes=Buffer.concat([png.subarray(0,-12),Buffer.alloc(MAX_FILE-png.length),png.subarray(-12)]);
 assert.equal(bytes.length,MAX_FILE);
 assert.equal((await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw:upload(bytes)})).status,201);
});

test('multipart extra/malformed parts and database failure preserve previous file and complete state',async t=>{
 const f=await fixture(t);
 assert.equal((await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw:upload()})).status,201);
 const before=f.snapshot();const disk=await f.files();
 const two=upload();two.append('file',new Blob([png],{type:'image/png'}),'second.png');
 const extra=upload();extra.append('unknown','bad');
 const long=upload();long.set('altText','a'.repeat(501));
 for(const raw of [two,extra,long]){const r=await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw});assert.equal(r.status,400);assert.deepEqual(f.snapshot(),before);assert.deepEqual(await f.files(),disk);}
 const malformed=await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw:'not multipart',headers:{'Content-Type':'multipart/form-data; boundary=abc'}});assert.equal(malformed.status,400);
 if(f.db.dialect==='mysql') {
  // Restricted app account cannot CREATE TRIGGER. Force a REAL UNIQUE violation instead.
  const key=f.db.prepare('SELECT storage_key FROM files').get().storage_key;
  const prepare=f.db.prepare;
  f.db.prepare=sql=>{const statement=prepare(sql);if(sql.startsWith('INSERT INTO files')){const run=statement.run;statement.run=(...values)=>{values[3]=key;return run(...values);};}return statement;};
 } else f.db.exec("CREATE TRIGGER reject_file BEFORE INSERT ON files BEGIN SELECT RAISE(ABORT,'injected fixture constraint'); END");
 const r=await f.request('/api/v1/articles/1/cover-image',{method:'POST',user:1,raw:upload()});assert.equal(r.status,500);assert.equal(r.body.error.message,'Internal error');assert.deepEqual(f.snapshot(),before);assert.deepEqual(await f.files(),disk);
});
