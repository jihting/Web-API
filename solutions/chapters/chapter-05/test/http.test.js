import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
async function fixture(t, app = createApp()) {
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return async (path, method = 'GET', body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: r.status === 204 ? null : await r.json(), location: r.headers.get('location') };
  };
}
test('collection, item, status and alternate books resource', async t => {
  const req = await fixture(t);
  assert.equal((await req('/articles')).body.length, 2);
  assert.equal((await req('/articles/1')).body.id, 1);
  assert.equal((await req('/status')).body.status, 'ok');
  assert.equal((await req('/books')).body.length, 1);
  assert.equal((await req('/books/1')).body.title, 'A Small Book');
  assert.equal((await req('/books/999')).status, 404);
});
test('actual HTTP CRUD, missing operations, fresh model restart', async t => {
  const req = await fixture(t);
  const input = { title: 'New', summary: 'Summary', author: 'Author' };
  const created = await req('/articles','POST',input);
  assert.equal(created.status, 201); assert.equal(created.location, '/api/v1/articles/3');
  assert.deepEqual((await req('/articles/3')).body, { ...input, id: 3 });
  assert.equal((await req('/articles/3','PUT',{ ...input,title:'Changed' })).body.title, 'Changed');
  assert.equal((await req('/articles/3','DELETE')).status, 204);
  for (const method of ['GET','PUT','DELETE']) assert.equal((await req('/articles/999',method,method === 'PUT' ? input : undefined)).status,404);
  const fresh = await fixture(t); assert.equal((await fresh('/articles')).body.length,2);
});
test('invalid IDs and fields do not mutate state', async t => {
  const req = await fixture(t); const before = (await req('/articles')).body;
  for (const id of ['abc','0','-1','1.5','1e2','9007199254740992']) for(const method of ['GET','PUT','DELETE']) assert.equal((await req(`/articles/${id}`,method,method === 'PUT' ? {title:'x',summary:'y',author:'z'} : undefined)).status,400);
  for (const input of [{},[],{title:5},{title:'x',summary:'y',author:'z',id:44}]) for(const [path,method] of [['/articles','POST'],['/articles/1','PUT']]) assert.equal((await req(path,method,input)).status,400);
  assert.deepEqual((await req('/articles')).body,before);
});
test('unexpected model errors never expose internal details', async t => {
  const req = await fixture(t, createApp({ findAll() { throw new Error('SQL password secret /srv/path'); } }));
  const r = await req('/articles'); assert.equal(r.status,500); assert.deepEqual(r.body,{error:'An unexpected error occurred'});
});
