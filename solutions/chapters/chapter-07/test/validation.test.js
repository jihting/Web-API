import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../src/app.js';
import {createMemoryModel} from '../src/model.js';
import {compile,validateArticleId} from '../src/validation.js';
import {createArticleSchema,categoryArticleSchema,registrationInputSchema,commentInputSchema} from '../src/schemas.js';
const original={title:'Valid',body:'Text',authorName:'Nora',status:'draft'};
const valid={...original,category:'tutorial'};
async function fixture(t,model=createMemoryModel(),options) {
 const server=createApp(model,options).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(resolve=>server.close(resolve)));
 const req=async(path,method='GET',body,raw=false,contentType='application/json')=>{
  const r=await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`,{method,headers:{'Content-Type':contentType},body:body===undefined?undefined:(raw?body:JSON.stringify(body))});
  return {status:r.status,body:r.status===204?null:await r.json()};
 };return {req,model};
}
test('Copy/Run four original objects identify required/enum/additionalProperties rules',()=>{
 const validate=compile(createArticleSchema);assert.equal(validate(original),true);
 for(const [body,keyword] of [
  [{body:'Missing title',authorName:'Nora',status:'draft'},'required'],
  [{...original,status:'archived'},'enum'],[{...original,admin:true},'additionalProperties']
 ]){assert.equal(validate(body),false);assert.ok(validate.errors.some(e=>e.keyword===keyword));}
});
test('Modify category is required, typed and enum-limited; original still available',()=>{
 const validate=compile(categoryArticleSchema);assert.ok(validate(valid));assert.ok(!validate(original));
 for(const category of ['sports',3,null,[],{}])assert.ok(!validate({...valid,category}));
 for(const category of ['news','opinion','tutorial'])assert.ok(validate({...valid,category}));
});
test('HTTP create/update boundary: each missing/wrong/overlong/extra field fails without mutation',async t=>{
 const {req}=await fixture(t);const created=await req('/articles','POST',valid);assert.equal(created.status,201);
 const before=(await req('/articles')).body;
 const invalid=[null,[],false,'text',{}, {...valid,status:'archived'}, {...valid,id:44},{...valid,isAdmin:true}];
 for(const key of Object.keys(valid)){
  const missing={...valid};delete missing[key];invalid.push(missing,{...valid,[key]:5},{...valid,[key]:''});
 }
 for(const [key,max] of [['title',120],['body',5000],['authorName',80]]) invalid.push({...valid,[key]:'x'.repeat(max+1)},{...valid,[key]:'   '});
 for(const body of invalid)for(const path of ['/articles','/articles/1']){
  const r=await req(path,path==='/articles'?'POST':'PUT',body);assert.equal(r.status,400,JSON.stringify(body));
  assert.equal(r.body.error.code,'VALIDATION_ERROR');
  assert.ok(r.body.error.details.every(d=>Object.keys(d).sort().join(',')==='message,path'));
 }
 assert.deepEqual((await req('/articles')).body,before);
 for(const [key,max] of [['title',120],['body',5000],['authorName',80]]) assert.equal((await req('/articles','POST',{...valid,[key]:'x'.repeat(max)})).status,201);
});
test('HTTP strict path/query allow-list, prototype names, missing resource and state preservation',async t=>{
 const {req}=await fixture(t);await req('/articles','POST',valid);const before=(await req('/articles')).body;
 for(const id of ['abc','0','-1','1.5','1e2','9007199254740992'])for(const method of ['GET','PUT','DELETE'])assert.equal((await req(`/articles/${id}`,method,method==='PUT'?valid:undefined)).status,400);
 for(const query of ['admin=true','status=archived','sort=toString','sort=__proto__','sort=title%3BDROP%20TABLE','direction=sideways','limit=0','limit=51','limit=1.5','offset=-1','offset=9007199254740992','limit=1&limit=2'])assert.equal((await req('/articles?'+query)).status,400,query);
 for(const method of ['GET','PUT','DELETE'])assert.equal((await req('/articles/99999',method,method==='PUT'?valid:undefined)).status,404);
 assert.equal((await req('/absent')).body.error.code,'NOT_FOUND');assert.deepEqual((await req('/articles')).body,before);
 // A missing placeholder at boundary level is invalid; /articles/comments is not this route.
 const ctx={params:{},state:{}};let reached=false;await validateArticleId(ctx,async()=>{reached=true;});assert.equal(ctx.status,400);assert.equal(reached,false);
});
test('valid sanitisation, list filtering/sorting/pagination, PUT replacement and DELETE',async t=>{
 const {req}=await fixture(t);
 assert.equal((await req('/articles','POST',{...valid,title:'  Zebra  '})).body.title,'Zebra');
 await req('/articles','POST',{...valid,title:'Alpha',status:'published'});
 const page=await req('/articles?status=published&sort=title&direction=asc&limit=1&offset=0');assert.equal(page.body.length,1);assert.equal(page.body[0].title,'Alpha');
 assert.equal((await req('/articles/1','PUT',{...valid,title:'Replacement'})).body.title,'Replacement');
 assert.equal((await req('/articles/1','DELETE')).status,204);assert.equal((await req('/articles/1')).status,404);
});
test('registration format enabled, no password echo/storage; length-only password rule',async t=>{
 const {req}=await fixture(t);const body={name:'Nora',email:'nora@example.test',password:'correct horse battery staple'};
 assert.deepEqual((await req('/validation/registration','POST',body)).body,{valid:true});
 for(const bad of [{...body,email:'not-email'},{...body,password:'P4ssFAIL'},{...body,password:'x'.repeat(129)},{...body,role:'admin'}]){
  const r=await req('/validation/registration','POST',bad);assert.equal(r.status,400);assert.ok(!JSON.stringify(r.body).includes(bad.password));
 }
 assert.equal((await req('/articles')).body.length,0);
 assert.ok(compile(registrationInputSchema)({...body,password:'x'.repeat(12)}));
});
test('Try It Yourself comment boundary only: three required failures and valid/missing parent',async t=>{
 const {req}=await fixture(t);await req('/articles','POST',valid);const body={displayName:'Nora',commentText:'Hello'};
 assert.deepEqual((await req('/articles/1/comments','POST',body)).body,{valid:true,articleId:1});
 for(const bad of [{displayName:'Nora'},{...body,displayName:'x'.repeat(81)},{...body,commentText:3},{...body,owner:1}])assert.equal((await req('/articles/1/comments','POST',bad)).status,400);
 assert.equal((await req('/articles/abc/comments','POST',body)).status,400);assert.equal((await req('/articles/999/comments','POST',body)).status,404);
 assert.equal((await req('/articles/1')).body.title,'Valid');assert.ok(compile(commentInputSchema)(body));
});
test('malformed JSON, media/size limits and unexpected failure safe errors',async t=>{
 const {req}=await fixture(t);
 const malformed=await req('/articles','POST','{"password":"sensitive",',true);assert.equal(malformed.status,400);assert.equal(malformed.body.error.code,'MALFORMED_JSON');assert.ok(!JSON.stringify(malformed.body).includes('sensitive'));
 assert.equal((await req('/articles','POST',JSON.stringify(valid),true,'text/plain')).status,415);
 assert.equal((await req('/articles','POST',{...valid,body:'x'.repeat(40000)})).status,413);
 const logs=[];const failure=await fixture(t,{async findAll(){throw new Error('SELECT secret FROM /srv/private password=secret');}},{logError:event=>logs.push(event)});
 const r=await failure.req('/articles');assert.equal(r.status,500);assert.deepEqual(r.body,{error:{code:'INTERNAL_ERROR',message:'An unexpected error occurred'}});
 assert.deepEqual(logs,[{event:'request_failed',method:'GET',path:'/api/v1/articles'}]);
});
