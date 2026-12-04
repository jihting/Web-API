import { mkdtemp,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { config } from './config.js';
import { openDatabase } from './db.js';
import { createApp } from './app.js';
const settings=config();const dir=await mkdtemp(join(tmpdir(),'articlehub-ops-'));const db=openDatabase(join(dir,'demo.sqlite'));
const server=createApp({db,settings}).listen(settings.port,'0.0.0.0',()=>console.error('Operations teaching service listening on '+server.address().port));
let stopping=false;
function stop(){if(stopping)return;stopping=true;server.close(async()=>{db.close();await rm(dir,{recursive:true,force:true});});setTimeout(()=>{server.closeAllConnections();},5000).unref();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
