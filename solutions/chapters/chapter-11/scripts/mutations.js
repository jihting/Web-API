import { mkdtemp,cp,symlink,readFile,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname);
const variants=[
 ['article-role','src/app.js',"if(user.role!=='editor') fail(403,'Editor required');",'', 'test/articles.test.js','POST article auth'],
 ['published-filter','src/app.js',`const where=["a.status='published'"];`,`const where=['1=1'];`, 'test/collections.test.js','published-only list'],
 ['missing-title','src/app.js',"!text(b.title,1,200)||",'', 'test/articles.test.js','POST article auth'],
 ['relaxed-limit','src/query.js','Math.min(integer(query.limit,20,1),100)','Math.min(integer(query.limit,20,1),10000)', 'test/collections.test.js','published-only list'],
 ['comment-validation','src/app.js',"if(!text(b.body,1,2000))fail(400,'Comment must contain 1–2000 characters');",'', 'test/comments.test.js','POST comments success'],
 ['upload-shape','src/app.js',"filename,mimeType:'image/png',sizeBytes:b.length","filename,mediaType:'image/png',sizeBytes:b.length", 'test/uploads.test.js','real multipart PNG']
];
async function runVariant(v) {
 const [name,file,oldText,newText,testFile,expected]=v;
 const dir=await mkdtemp(join(tmpdir(),'articlehub-mutation-'));
 try {
  for(const p of ['src','test','package.json'])await cp(join(root,p),join(dir,p),{recursive:true});
  await symlink(join(root,'node_modules'),join(dir,'node_modules'),'dir');
  const path=join(dir,file);const source=await readFile(path,'utf8');assert.equal(source.split(oldText).length,2,'unique mutation target');
  await writeFile(path,source.replace(oldText,newText));
  const r=spawnSync(process.execPath,['--test','--test-reporter=tap',testFile],{cwd:dir,encoding:'utf8'});
  assert.notEqual(r.status,0,'mutant should fail');assert.match(r.stdout,new RegExp('not ok [^\n]*'+expected));
  console.log(JSON.stringify({mutation:name,result:'RED: detected by '+expected,exit:r.status}));
 } finally {await rm(dir,{recursive:true,force:true});}
}
for(const v of variants)await runVariant(v);
// Execute the actual whole article test file twice, retaining each test's own fixture.
async function isolation(omitCleanup) {
 const copy=await mkdtemp(join(tmpdir(),'articlehub-suite-'));
 const dir=await mkdtemp(join(tmpdir(),'articlehub-isolation-'));const token=randomUUID();
 try {
  await writeFile(join(dir,'.owner'),token);
  for(const p of ['src','test','package.json'])await cp(join(root,p),join(copy,p),{recursive:true});
  await symlink(join(root,'node_modules'),join(copy,'node_modules'),'dir');
  if(omitCleanup){const path=join(copy,'test/helpers.js');const source=await readFile(path,'utf8');assert.equal(source.split('resetFixture(db);').length,2);await writeFile(path,source.replace('resetFixture(db);','/* cleanup deliberately omitted */'));}
  const env={...process.env,ARTICLEHUB_ISOLATION_DIR:dir,ARTICLEHUB_ISOLATION_TOKEN:token};
  for(let run=1;run<=2;run++) {
   const r=spawnSync(process.execPath,['--test','--test-reporter=tap','test/articles.test.js'],{cwd:copy,env,encoding:'utf8'});
   const red=omitCleanup&&run===2;
   if(red){assert.notEqual(r.status,0);assert.match(r.stdout,/not ok [^\n]*POST article happy path/);assert.match(r.stdout,/clean initial article fixture/);}
   else assert.equal(r.status,0,r.stdout+r.stderr);
   console.log(JSON.stringify({mutation:omitCleanup?'omit-cleanup':'cleanup-restored',file:'test/articles.test.js',run,result:red?'RED: actual suite detects persistent leftover':'GREEN',exit:r.status}));
  }
 } finally {await rm(copy,{recursive:true,force:true});await rm(dir,{recursive:true,force:true});}
}
await isolation(true);await isolation(false);
const green=spawnSync('npm',['test'],{cwd:root,encoding:'utf8'});process.stdout.write(green.stdout);assert.equal(green.status,0,'untouched original must remain GREEN');
console.log('All six mutations detected; isolation regression detected; untouched suite GREEN.');