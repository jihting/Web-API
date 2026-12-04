import { mkdtemp,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';
const dir=await mkdtemp(join(tmpdir(),'articlehub-rehearsal-'));const db=openDatabase(join(dir,'test.sqlite'));
const server=createApp({db,settings:config({RATE_LIMIT:'3',RATE_WINDOW_MS:'10000'})}).listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+'/api/v1/health';
try {assert.equal((await fetch(url)).status,200);db.close();assert.equal((await fetch(url)).status,503);assert.equal((await fetch(url)).status,503);const limit=await fetch(url);assert.equal(limit.status,429);assert.equal(limit.headers.get('ratelimit-remaining'),'0');assert.ok(Number(limit.headers.get('retry-after'))>0);}
finally{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
