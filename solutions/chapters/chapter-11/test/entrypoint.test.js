import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp,rm,readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
test('standalone entrypoint serves HTTP then SIGTERM exits cleanly and removes owned data',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'entrypoint-test-'));
 const child=spawn(process.execPath,['src/index.js'],{cwd:new URL('..',import.meta.url),env:{...process.env,TMPDIR:dir,PORT:'0',JWT_SECRET:'test-only-secret-at-least-32-characters',NODE_ENV:'test'},stdio:['ignore','pipe','pipe']});
 t.after(async()=>{if(child.exitCode===null)child.kill('SIGKILL');await rm(dir,{recursive:true,force:true});});
 const exit=once(child,'exit');
 const port=await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(Error('startup timeout')),5000);child.stdout.on('data',chunk=>{text+=chunk;const m=text.match(/http:\/\/127.0.0.1:(\d+)/);if(m){clearTimeout(timer);resolve(Number(m[1]));}});child.once('error',reject);});
 const r=await fetch('http://127.0.0.1:'+port+'/api/v1/articles');assert.equal(r.status,200);assert.equal((await r.json()).data.length,2);child.kill('SIGTERM');const [status]=await exit;assert.equal(status,0);assert.deepEqual(await readdir(dir),[]);
});
