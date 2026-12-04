import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createApp } from '../fixture/app.js';
test('configuration refuses absent/weak secrets', () => {
  assert.throws(() => createApp({secret:''}));
  assert.throws(() => createApp({secret:'short'}));
});
test('real HTTP authentication and every permission boundary', async t => {
  const secret = randomBytes(48).toString('hex');
  const env = createApp({secret,seed:true}); await env.ready;
  const server = env.app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
  t.after(()=>new Promise(r=>server.close(r)));
  async function req(path,method='GET',body,token) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, {method,headers:{'Content-Type':'application/json',...(token ? {Authorization:`Bearer ${token}`} : {})},body:body === undefined ? undefined : JSON.stringify(body)});
    return {status:response.status, body:response.status===204 ? null : await response.json()};
  }
  const events=await req('/events');assert.equal(events.status,200);assert.equal(events.body[0].title,'Synthetic community workshop');
  const password='SyntheticPassword123!';
  const tokens = {};
  for(const name of ['nora','elliot','admin','reader']) {
    const r = await req('/auth/login','POST',{email:`${name}@example.test`,password});
    assert.equal(r.status,200); assert.ok(!JSON.stringify(r.body).includes('password')); tokens[name]=r.body.token;
  }
  assert.equal((await req('/auth/login','POST',{email:'nora@example.test',password:'wrong'})).body.error,(await req('/auth/login','POST',{email:'unknown@example.test',password:'wrong'})).body.error);
  assert.ok(await bcrypt.compare(password,env.users[0].passwordHash));
  const register = {email:'new@example.test',password,displayName:'New'};
  assert.equal((await req('/auth/register','POST',{...register,role:'admin'})).status,400);
  assert.equal((await req('/auth/register','POST',register)).status,201);
  assert.notEqual(env.users[0].passwordHash,env.users.at(-1).passwordHash);
  assert.equal((await req('/auth/register','POST',register)).status,409);
  const data={title:'Created',summary:'Synthetic summary',status:'published'};
  const expired=jwt.sign({},secret,{algorithm:'HS256',subject:'1',issuer:'articlehub',audience:'articlehub-client',expiresIn:-1});
  const wrongAudience=jwt.sign({},secret,{subject:'1',issuer:'articlehub',audience:'other',expiresIn:'1m'});
  const wrongKey=jwt.sign({},randomBytes(48).toString('hex'),{subject:'1',issuer:'articlehub',audience:'articlehub-client',expiresIn:'1m'});
  const noExpiry=jwt.sign({},secret,{subject:'1',issuer:'articlehub',audience:'articlehub-client'});
  for (const token of [undefined,'bad',tokens.nora.slice(0,-5)+'XXXXX',expired,wrongAudience,wrongKey,noExpiry]) {
    const before=JSON.stringify(env.articles);
    for(const [path,method,body] of [['/articles','POST',data],['/articles/1','PUT',data],['/articles/1','DELETE']]) assert.equal((await req(path,method,body,token)).status,401);
    assert.equal(JSON.stringify(env.articles),before);
  }
  assert.equal((await req('/articles','POST',data,tokens.reader)).status,403);
  assert.equal((await req('/articles','POST',{...data,authorId:2},tokens.nora)).status,400);
  assert.equal((await req('/articles','POST',{...data,title:' '},tokens.nora)).status,400);
  const created=await req('/articles','POST',data,tokens.nora); assert.equal(created.status,201); assert.equal(created.body.authorId,1);
  const before=JSON.stringify(env.articles);
  assert.equal((await req('/articles/1','PUT',data,tokens.elliot)).status,403);
  assert.equal((await req('/articles/1','DELETE',undefined,tokens.nora)).status,403);
  assert.equal(JSON.stringify(env.articles),before);
  assert.equal((await req('/articles/1')).body.title,'Synthetic article');
  assert.equal((await req('/articles/999','PUT',data,tokens.nora)).status,404);
  assert.equal((await req('/articles/1','PUT',{...data,title:'Owner edit'},tokens.nora)).status,200);
  assert.equal((await req('/articles/1','PUT',{...data,title:'Admin edit'},tokens.admin)).status,200);
  env.users[0].role='reader';
  assert.equal((await req('/articles','POST',data,tokens.nora)).status,403);
  env.users[0].role='author';
  const draft=await req('/articles','POST',{title:'Draft',body:'Body',status:'draft'},tokens.nora);
  assert.equal((await req(`/articles/${draft.body.id}`)).status,401);
  assert.equal((await req(`/articles/${draft.body.id}`,'GET',undefined,tokens.elliot)).status,403);
  assert.equal((await req(`/articles/${draft.body.id}`,'GET',undefined,tokens.nora)).status,200);
  assert.ok((await req('/articles?status=published')).body.every(a=>a.status==='published'));
  assert.equal((await req('/users')).status,401);
  assert.equal((await req('/users','GET',undefined,tokens.nora)).status,403);
  assert.ok(!(JSON.stringify((await req('/users','GET',undefined,tokens.admin)).body)).includes('password'));
  assert.equal((await req('/articles/1','DELETE',undefined,tokens.admin)).status,204);
  assert.equal((await req('/articles/1')).status,404);
  assert.equal((await req('/articles/999','DELETE',undefined,tokens.admin)).status,404);
});
