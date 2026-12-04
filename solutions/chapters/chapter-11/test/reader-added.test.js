import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './helpers.js';

test('reader-added protected endpoint gaps: PATCH auth, content types, oversize and read errors',async t=>{
 const f=await fixture(t);const before=f.snapshot();
 const noAuth=await f.request('/api/v1/comments/1',{method:'PATCH',body:{status:'pending'}});assert.equal(noAuth.status,401);assert.deepEqual(f.snapshot(),before);
 for(const path of ['/api/v1/articles','/api/v1/articles/1/comments']) {
  assert.equal((await f.request(path,{method:'POST',user:1,raw:'text',headers:{'Content-Type':'text/plain'}})).status,415);assert.deepEqual(f.snapshot(),before);
 }
 assert.equal((await f.request('/api/v1/articles',{method:'POST',user:1,body:{title:'Big',body:'x'.repeat(150001),status:'draft'}})).status,413);assert.deepEqual(f.snapshot(),before);
 assert.equal((await f.request('/api/v1/articles/1/comments?sort=title')).status,400);
 assert.equal((await f.request('/api/v1/comments?status=approved&sort=title',{user:1})).status,400);
 for(const path of ['/api/v1/articles/1','/api/v1/authors/1','/api/v1/categories','/api/v1/articles/1/categories','/api/v1/articles/1/comments','/api/v1/comments/1']) {
  const r=await f.request(path,{headers:{Authorization:'Bearer forged'}});assert.equal(r.status,401);assert.equal(r.body.error.code,'UNAUTHENTICATED');
 }
 assert.deepEqual(f.snapshot(),before);
});
