import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture,valid } from './helpers.js';
import { createToken } from '../src/auth.js';
test('POST article happy path preserves author/category relationships and Location',async t=>{
 const f=await fixture(t);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM articles').get().n,3,'clean initial article fixture');const r=await f.request('/api/v1/articles',{method:'POST',user:1,body:valid});
 assert.equal(r.status,201);assert.equal(r.body.data.author.id,1);assert.deepEqual(r.body.data.categories.map(c=>c.id),[1]);
 assert.equal(r.headers.get('location'),'/api/v1/articles/'+r.body.data.id);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM article_categories WHERE article_id=?').get(r.body.data.id).n,1);
 const get=await f.request(r.headers.get('location'),{user:1});assert.equal(get.body.data.title,valid.title);
 assert.equal((await f.request(r.headers.get('location'),{user:4})).status,404);
});
test('POST article auth, validation boundaries and all denied writes preserve full state',async t=>{
 const f=await fixture(t); const before=f.snapshot();
 for(const [user,body,status] of [[undefined,valid,401],[2,valid,403],[1,{},400],[1,{...valid,title:undefined},400],[1,{...valid,body:undefined},400],[1,{...valid,status:undefined},400],[1,{...valid,body:''},400],[1,{...valid,body:4},400],[1,{...valid,title:null},400],[1,{...valid,title:3},400],[1,{...valid,title:''},400],[1,{...valid,title:'x'.repeat(201)},400],[1,{...valid,body:'x'.repeat(100001)},400],[1,{...valid,body:null},400],[1,{...valid,status:'wrong'},400],[1,{...valid,authorId:2},400],[1,{...valid,role:'editor'},400],[1,{...valid,categoryIds:[999]},400],[1,{...valid,categoryIds:[1,1]},400],[1,{...valid,categoryIds:['1']},400]]) {
  const r=await f.request('/api/v1/articles',{method:'POST',user,body});assert.equal(r.status,status);assert.equal(typeof r.body.error.code,'string');assert.equal(typeof r.body.error.message,'string');assert.deepEqual(f.snapshot(),before);
 }
 for(const raw of ['{','null','[]']) {const r=await f.request('/api/v1/articles',{method:'POST',user:1,raw,headers:{'Content-Type':'application/json'}});assert.equal(r.status,400);assert.deepEqual(f.snapshot(),before);}
 for(const token of ['bad',createToken(1,f.secret,1),createToken(1,'wrong-secret-with-at-least-32-characters')]) {assert.equal((await f.request('/api/v1/articles',{method:'POST',body:valid,headers:{Authorization:'Bearer '+token}})).status,401);assert.deepEqual(f.snapshot(),before);}
});
test('POST article accepts exact length edges and all documented statuses',async t=>{
 const f=await fixture(t);
 for(const status of ['draft','published','archived']) {const r=await f.request('/api/v1/articles',{method:'POST',user:1,body:{...valid,title:'x',body:'x',status}});assert.equal(r.status,201);assert.equal(r.body.data.status,status);}
 assert.equal((await f.request('/api/v1/articles',{method:'POST',user:1,body:{...valid,title:'t'.repeat(200),body:'b'.repeat(100000)}})).status,201);
});
