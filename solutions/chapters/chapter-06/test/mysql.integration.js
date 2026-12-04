import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {execFileSync,spawn} from 'node:child_process';
import {createPool} from '../src/db.js';
import {createArticleModel,createBookModel} from '../src/model.js';
import {createApp} from '../src/app.js';
if(process.env.WEBAPI_PRIVATE_TEST !== '1' || process.env.DB_NAME !== 'webapi_solution_test_6' || process.env.DB_HOST !== '127.0.0.1') throw new Error('Private disposable test server required; use npm run test:integration');
test('real Oracle MySQL persistence, SQL tasks, HTTP safety and transactions',async t=>{
 const pool=createPool(); t.after(()=>pool.end());
 const model=createArticleModel(pool);
 const [[version]]=await pool.execute('SELECT VERSION() AS version'); console.log('Database version:',version.version);
 const server=createApp(model).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(resolve=>server.close(resolve)));
 const req=async(path,method='GET',body)=>{
  const r=await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,body:r.status===204?null:await r.json()};
 };
 const snapshot=async()=>{const [rows]=await pool.execute('SELECT * FROM articles ORDER BY id');return rows;};
 await t.test('published-only projection, deterministic pages, at least three seed rows',async()=>{
  assert.equal((await snapshot()).length,3);
  const list=await req('/articles');assert.equal(list.status,200);assert.deepEqual(list.body.map(r=>r.title),['Published B','Published A']);
  assert.ok(list.body.every(r=>r.status==='published'&&!('body' in r)));
  assert.equal((await req('/articles?limit=1&offset=1')).body[0].title,'Published A');
 });
 await t.test('invalid input/not-found writes preserve complete fixtures',async()=>{
  const before=await snapshot();
  for(const id of ['abc','0','-1','1.5','1e2','9007199254740992']) for(const method of ['GET','PUT','DELETE']) assert.equal((await req(`/articles/${id}`,method,method==='PUT'?{title:'x',body:'y'}:undefined)).status,400);
  for(const body of [{},{title:4,body:'x'},{title:'x',body:'y',owner:1},{title:'x',body:'y',status:'published'}]) assert.equal((await req('/articles','POST',body)).status,400);
  for(const query of ['limit=51','offset=-1','limit=1.5','sort=title']) assert.equal((await req('/articles?'+query)).status,400);
  for(const method of ['GET','PUT','DELETE']) assert.equal((await req('/articles/99999',method,method==='PUT'?{title:'x',body:'y'}:undefined)).status,404);
  assert.deepEqual(await snapshot(),before);
 });
 await t.test('HTTP CRUD, parameterised hostile-looking data, reconnect persistence, neighbour safety',async()=>{
  const before=await snapshot();const title="x'); DROP TABLE articles; --";
  const created=await req('/articles','POST',{title,body:'Durable body'});assert.equal(created.status,201);assert.equal(created.body.status,'draft');
  const id=created.body.id;
  const child=execFileSync(process.execPath,['--input-type=module','-e',`import {createPool} from './src/db.js'; import {createArticleModel} from './src/model.js'; const pool=createPool(); console.log(JSON.stringify(await createArticleModel(pool).findById(${id}))); await pool.end();`],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
  assert.equal(JSON.parse(child).title,title);
  const api=spawn(process.execPath,['src/server.js'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
  try {
    const [output]=await once(api.stdout,'data');const port=JSON.parse(output.toString()).port;
    const response=await fetch(`http://127.0.0.1:${port}/api/v1/articles/${id}`);assert.equal(response.status,200);assert.equal((await response.json()).title,title);
  } finally {api.kill('SIGTERM');await once(api,'exit');}
  const otherPool=createPool();try { assert.equal((await createArticleModel(otherPool).findById(id)).title,title); }finally{await otherPool.end();}
  assert.equal((await req(`/articles/${id}`,'PUT',{title:'Updated',body:'New body'})).body.title,'Updated');
  assert.ok(await model.updateTitle(id,'Updated'));assert.equal(await model.updateTitle(99999,'Missing'),false);
  assert.equal((await req(`/articles/${id}`,'DELETE')).status,204);assert.equal((await req(`/articles/${id}`)).status,404);
  assert.deepEqual(await snapshot(),before);
 });
 await t.test('transaction atomic commit and rollback; FK and least privilege',async()=>{
  const before=await snapshot();
  await assert.rejects(model.createWithEvent({title:'Rollback marker',body:'Text'},'x'.repeat(41)));
  assert.deepEqual(await snapshot(),before);
  const [[count]]=await pool.execute('SELECT COUNT(*) AS total FROM article_events');assert.equal(count.total,0);
  const id=await model.createWithEvent({title:'Committed marker',body:'Text'});
  const [[event]]=await pool.execute('SELECT article_id,event FROM article_events WHERE article_id = ?',[id]);assert.equal(event.event,'created');
  await assert.rejects(pool.execute("INSERT INTO articles (title,body,author_id) VALUES ('FK','Text',99999)"),e=>e.code==='ER_NO_REFERENCED_ROW_2');
  await assert.rejects(pool.execute('CREATE TABLE must_not_create (id INT)'),e=>e.code==='ER_TABLEACCESS_DENIED_ERROR');
  await pool.execute('DELETE FROM article_events WHERE article_id = ?',[id]);await model.delete(id);assert.deepEqual(await snapshot(),before);
 });
 await t.test('actual database error is safe at HTTP boundary',async()=>{
  const broken=createApp({async findAll(){await pool.execute('SELECT missing_private_column FROM articles');}}).listen(0,'127.0.0.1');
  await once(broken,'listening');
  try {const response=await fetch(`http://127.0.0.1:${broken.address().port}/api/v1/articles`);assert.equal(response.status,500);assert.deepEqual(await response.json(),{error:'An unexpected error occurred'});}
  finally {await new Promise(resolve=>broken.close(resolve));}
 });
 await t.test('Try It Yourself complete book INSERT/page/UPDATE',async()=>{
  const books=createBookModel(pool);const id=await books.create({title:'Book',isbn:'TEST-123',publishedYear:2026});
  assert.equal((await books.page(10,0))[0].id,id);assert.equal(await books.update(id,'Revised'),true);
  assert.equal((await books.page(10,0))[0].title,'Revised');assert.equal(await books.update(99999,'Missing'),false);
  await pool.execute('DELETE FROM books WHERE id = ?',[id]);
 });
});
