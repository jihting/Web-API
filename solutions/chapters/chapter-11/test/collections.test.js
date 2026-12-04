import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './helpers.js';
test('published-only list, exact filters, safe sorting, linked pagination and empty pages',async t=>{
 const f=await fixture(t);
 let r=await f.request('/api/v1/articles');assert.equal(r.status,200);assert.deepEqual(r.body.data.map(a=>a.id),[2,1]);assert.deepEqual(r.body.page,{limit:20,offset:0,count:2});
 r=await f.request('/api/v1/articles?category=security&authorId=1&sort=title&direction=asc&limit=1');assert.deepEqual(r.body.data.map(a=>a.id),[1]);
 r=await f.request('/api/v1/articles?sort=title&direction=asc&limit=1&category=design');assert.deepEqual(r.body.data.map(a=>a.id),[1]);
 const next=await f.request(r.body.links.next);assert.deepEqual(next.body.data.map(a=>a.id),[2]);assert.equal(next.body.links.next,undefined);assert.ok(next.body.links.prev.includes('category=design'));
 assert.equal((await f.request('/api/v1/articles?offset=999')).body.data.length,0);
 assert.deepEqual((await f.request('/api/v1/articles?authorId=4')).body.data.map(a=>a.id),[2]);
 assert.equal((await f.request('/api/v1/articles?category=missing')).body.page.count,0);
 assert.equal((await f.request('/api/v1/articles?sort=createdAt&direction=asc')).body.data[0].id,1);
 assert.equal((await f.request('/api/v1/articles?limit=10000')).body.page.limit,100);
 for(const query of ['limit=0','limit=-1','limit=abc','offset=-1','offset=no','sort=unsafe','direction=sideways','status=draft','authorId=no','category=../x','search=x','search='+('x'.repeat(81)),'limit=1&limit=2'])assert.equal((await f.request('/api/v1/articles?'+query)).status,400);
});
test('search finds public titles/bodies and cannot leak secret draft title or body',async t=>{
 const f=await fixture(t);
 for(const [term,ids] of [['security',[1]],['Public',[2,1]],['Secret draft',[]],['classified-body-only',[]],["%' OR 1=1 --",[]]]) {const r=await f.request('/api/v1/articles?search='+encodeURIComponent(term));assert.equal(r.status,200);assert.deepEqual(r.body.data.map(a=>a.id),ids);}
});
test('detail hyperlinks resolve, ETag 304 and variants respect identity; misses have structured errors',async t=>{
 const f=await fixture(t);const r=await f.request('/api/v1/articles/1');assert.equal(r.status,200);assert.equal(r.body.links.self,'/api/v1/articles/1');assert.equal(r.body.links.comments,'/api/v1/articles/1/comments');
 assert.equal(r.body.data.author.links.self,'/api/v1/authors/1');
 for(const link of [r.body.links.comments,r.body.links.author,r.body.links.categories,r.body.data.author.links.articles])assert.equal((await f.request(link)).status,200);
 assert.equal((await f.request(r.body.links.self,{headers:{'If-None-Match':r.headers.get('etag')}})).status,304);
 assert.equal((await f.request(r.body.links.self,{headers:{'If-None-Match':'W/'+r.headers.get('etag')}})).status,304);
 const auth=await f.request(r.body.links.self,{user:1});assert.notEqual(auth.headers.get('etag'),r.headers.get('etag'));assert.equal(auth.headers.get('cache-control'),'private, no-store');
 for(const path of ['/api/v1/articles/999','/api/v1/articles/3','/api/v1/authors/999','/missing']){const error=await f.request(path);assert.equal(error.status,404);assert.equal(error.body.error.code,'NOT_FOUND');}
 assert.equal((await f.request('/api/v1/categories')).body.data.length,2);
});
