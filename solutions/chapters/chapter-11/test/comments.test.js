import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './helpers.js';
test('POST comments success, auth/validation/not-found failures with exact response and state',async t=>{
 const f=await fixture(t);const before=f.snapshot();
 for(const [path,user,body,status] of [['/api/v1/articles/1/comments',undefined,{body:'Hi'},401],['/api/v1/articles/1/comments',2,{body:''},400],['/api/v1/articles/1/comments',2,{},400],['/api/v1/articles/1/comments',2,{body:null},400],['/api/v1/articles/1/comments',2,{body:4},400],['/api/v1/articles/1/comments',2,{body:'x'.repeat(2001)},400],['/api/v1/articles/1/comments',2,{body:'Hi',authorId:1},400],['/api/v1/articles/999/comments',2,{body:'Hi'},404],['/api/v1/articles/3/comments',2,{body:'Hi'},404]]) {const r=await f.request(path,{method:'POST',user,body});assert.equal(r.status,status);assert.ok(r.body.error.message);assert.deepEqual(f.snapshot(),before);}
 for(const body of ['x','x'.repeat(2000)]) {const r=await f.request('/api/v1/articles/1/comments',{method:'POST',user:2,body:{body}});assert.equal(r.status,201);assert.equal(r.body.data.author.id,2);assert.equal(r.body.data.body,body);assert.equal(r.headers.get('location'),r.body.data.links.self);assert.equal((await f.request(r.body.data.links.self)).body.data.body,body);}
});
test('comment owner/editor soft delete, independent moderation, pagination, denied state',async t=>{
 const f=await fixture(t);const before=f.snapshot();
 for(const user of [undefined,3]) {assert.equal((await f.request('/api/v1/comments/1',{method:'DELETE',user})).status,user?403:401);assert.deepEqual(f.snapshot(),before);}
 for(const user of [undefined,2]) {assert.equal((await f.request('/api/v1/comments?status=approved',{user})).status,user?403:401);assert.deepEqual(f.snapshot(),before);}
 assert.equal((await f.request('/api/v1/comments?status=wrong',{user:1})).status,400);
 let r=await f.request('/api/v1/comments?status=approved&limit=1',{user:1});assert.equal(r.body.data.length,1);assert.ok(r.body.links.next);
 assert.equal((await f.request('/api/v1/articles/1/comments?limit=1')).body.data.length,1);
 assert.equal((await f.request('/api/v1/comments/1',{method:'PATCH',user:2,body:{status:'pending'}})).status,403);assert.deepEqual(f.snapshot(),before);
 assert.equal((await f.request('/api/v1/comments/1',{method:'PATCH',user:1,body:{status:'wrong'}})).status,400);assert.deepEqual(f.snapshot(),before);
 assert.equal((await f.request('/api/v1/comments/1',{method:'PATCH',user:1,body:{status:'pending'}})).status,200);
 assert.equal((await f.request('/api/v1/comments/1')).status,404);
 assert.equal((await f.request('/api/v1/comments/1',{user:1})).status,200);
 assert.equal((await f.request('/api/v1/comments/1',{method:'DELETE',user:2})).status,204);
 const c=f.db.prepare('SELECT * FROM comments WHERE id=1').get();assert.equal(c.status,'archived');assert.equal(c.deleted_by,2);assert.ok(c.deleted_at);
 assert.deepEqual((await f.request('/api/v1/articles/1/comments')).body.data.map(c=>c.id),[2]);
 assert.equal((await f.request('/api/v1/comments/2',{method:'DELETE',user:1})).status,204);
 assert.equal((await f.request('/api/v1/comments/999',{method:'DELETE',user:1})).status,404);
});
test('moderation collection applies parent visibility before pagination; denied reads/writes preserve snapshots',async t=>{
 const f=await fixture(t);
 f.db.prepare("INSERT INTO comments(id,article_id,author_id,body,status) VALUES(99,3,2,'private-comment-secret','pending')").run();
 f.db.prepare("INSERT INTO comments(id,article_id,author_id,body,status) VALUES(100,1,2,'public-parent-pending','pending')").run();
 for(const status of ['pending','approved','archived']) {
  f.db.prepare('UPDATE comments SET status=? WHERE id=99').run(status);
  const before=f.snapshot();
  for(const path of ['/api/v1/articles/3','/api/v1/articles/3/comments','/api/v1/comments/99']) {
   assert.equal((await f.request(path,{user:4})).status,404);assert.deepEqual(f.snapshot(),before);
  }
  for(const method of ['PATCH','DELETE']) {
   assert.equal((await f.request('/api/v1/comments/99',{user:4,method,...(method==='PATCH'?{body:{status:'approved'}}:{})})).status,404);
   assert.deepEqual(f.snapshot(),before);
  }
  for(const user of [1,4]) {
   const r=await f.request('/api/v1/comments?status='+status+'&limit=1',{user});
   assert.equal(r.status,200);
   const ids=[];let page=r;
   while(true){ids.push(...page.body.data.map(c=>c.id));if(!page.body.links.next)break;page=await f.request(page.body.links.next,{user});}
   assert.equal(ids.includes(99),user===1);assert.deepEqual(f.snapshot(),before);
   if(user===4)assert.ok(!JSON.stringify(r.body).includes('private-comment-secret'));
   if(user===4&&status==='pending')assert.deepEqual(ids,[100]);
  }
 }
});
