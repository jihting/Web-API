import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, seed } from './db.js';
import { createApp } from './app.js';
import { createToken } from './auth.js';
const secret=process.env.JWT_SECRET;
if(!secret || secret.length<32) throw Error('Set JWT_SECRET to at least 32 characters');
const dir=await mkdtemp(join(tmpdir(),'articlehub-demo-'));
const db=openDatabase(join(dir,'demo.sqlite'));seed(db);
const app=createApp({db,storage:join(dir,'uploads'),secret});
const server=app.listen(Number(process.env.PORT??3000),'127.0.0.1',()=>{
  console.log('Local disposable teaching API: http://127.0.0.1:'+server.address().port);
  console.log('Synthetic editor token: '+createToken(1,secret));
  console.log('Synthetic reader token: '+createToken(2,secret));
});
let stopping=false;
async function stop(){if(stopping)return;stopping=true;server.close(async()=>{db.close();await rm(dir,{recursive:true,force:true});});}
process.on('SIGTERM',stop);process.on('SIGINT',stop);
