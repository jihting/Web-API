import { test } from 'node:test';
import http from 'node:http';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { config } from '../src/config.js';
import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';
import { analyse } from '../scripts/analyse-logs.js';
async function fixture(t,env={}) {
 const dir=await mkdtemp(join(tmpdir(),'ops-test-'));const db=openDatabase(join(dir,'test.sqlite'));const logs=[];let time=100000;let closed=false;
 const settings=config({RATE_LIMIT:'100',...env});const server=createApp({db,settings,log:line=>logs.push(JSON.parse(line)),now:()=>time}).listen(0,'127.0.0.1');await once(server,'listening');
 t.after(async()=>{await new Promise(r=>server.close(r));if(!closed)db.close();await rm(dir,{recursive:true,force:true});});
 return {db,logs,settings,port:server.address().port,closeDB(){db.close();closed=true;},advance(ms){time+=ms;},request:(path='/api/v1/health',options={})=>fetch('http://127.0.0.1:'+server.address().port+path,options)};
}
test('real SELECT 1 readiness and failure after closing private database; no service manipulation',async t=>{
 const f=await fixture(t);let r=await f.request();assert.equal(r.status,200);const b=await r.json();assert.equal(b.status,'ok');assert.ok(b.uptime>0);assert.ok(Date.parse(b.timestamp));f.closeDB();r=await f.request();assert.equal(r.status,503);assert.equal((await r.json()).message,'Database unavailable');assert.equal(f.logs.at(-1).status,503);
});
test('three per ten seconds headers, 429 retry and exact reset boundary; forged proxy cannot evade limit',async t=>{
 const f=await fixture(t,{RATE_LIMIT:'3'});
 for(let i=0;i<3;i++){const r=await f.request();assert.equal(r.status,200);assert.equal(r.headers.get('ratelimit-limit'),'3');assert.equal(r.headers.get('ratelimit-remaining'),String(2-i));assert.equal(r.headers.get('ratelimit-reset'),'110');}
 let r=await f.request(undefined,{headers:{'X-Forwarded-For':'8.8.8.8'}});assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'10');assert.equal((await r.json()).error.code,'RATE_LIMITED');
 f.advance(9999);assert.equal((await f.request()).status,429);f.advance(1);r=await f.request();assert.equal(r.status,200);assert.equal(r.headers.get('ratelimit-remaining'),'2');
});
test('redacted structured logs cover errors, identifiers and analysable timings',async t=>{
 const f=await fixture(t);let r=await f.request('/private/user/123?token=secret',{headers:{Authorization:'Bearer sensitive','X-Request-ID':'untrusted'}});assert.equal(r.status,404);assert.notEqual(r.headers.get('x-request-id'),'untrusted');await f.request();assert.equal(f.logs.length,2);assert.equal(f.logs[0].route,'unmatched');assert.equal(f.logs[0].status,404);assert.equal(f.logs[0].requestId,r.headers.get('x-request-id'));assert.ok(f.logs[0].durationMs>=0);assert.ok(!JSON.stringify(f.logs).includes('sensitive'));assert.ok(!JSON.stringify(f.logs).includes('/123'));assert.ok(!JSON.stringify(f.logs).includes('token'));
 const summary=analyse(f.logs);assert.deepEqual(summary.statuses,{'200':1,'404':1});assert.equal(summary.count,2);assert.ok(summary.averageDurationMs>=0);
});
test('protected operator metrics and accurate discoverable OpenAPI',async t=>{
 const f=await fixture(t);assert.equal((await f.request('/api/v1/metrics')).status,401);assert.equal((await f.request('/api/v1/metrics',{headers:{Authorization:'Bearer wrong'}})).status,401);
 const r=await f.request('/api/v1/metrics',{headers:{Authorization:'Bearer '+f.settings.secret}});assert.equal(r.status,200);const metrics=await r.json();assert.equal(metrics.requests,2);assert.equal(metrics.serverErrors,0);
 const spec=await (await f.request('/openapi.json')).json();assert.equal(spec.openapi,'3.1.0');assert.equal(spec.paths['/api/v1/health'].get.operationId,'getReadiness');assert.equal(spec.paths['/api/v1/metrics'].get.security[0].operatorBearer.length,0);assert.ok(spec.paths['/api/v1/health'].get.responses['503']);
});
test('versioned migration is repeatable without changing stored state',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'migration-test-'));t.after(()=>rm(dir,{recursive:true,force:true}));const path=join(dir,'test.sqlite');let db=openDatabase(path);db.prepare('INSERT INTO notes(body) VALUES(?)').run('canary');db.close();db=openDatabase(path);assert.equal(db.prepare('SELECT COUNT(*) n FROM schema_migrations').get().n,1);assert.equal(db.prepare('SELECT body FROM notes').get().body,'canary');db.close();
});
test('bounded limiter key capacity fails closed and reclaims expired peer addresses',async t=>{
 const f=await fixture(t,{RATE_MAX_KEYS:'1'});assert.equal((await f.request()).status,200);
 const other=()=>new Promise((resolve,reject)=>{http.get({hostname:'127.0.0.1',port:f.port,path:'/api/v1/health',localAddress:'127.0.0.2'},res=>{res.resume();res.on('end',()=>resolve({status:res.statusCode,headers:res.headers}));}).on('error',reject);});
 const denied=await other();assert.equal(denied.status,503);assert.equal(denied.headers['ratelimit-limit'],'100');assert.equal(denied.headers['ratelimit-remaining'],'0');f.advance(10000);assert.equal((await other()).status,200);
});
test('configuration refuses invalid values and production secret omission',()=>{
 for(const env of [{PORT:'-1'},{PORT:'65536'},{PORT:'abc'},{RATE_LIMIT:'0'},{RATE_WINDOW_MS:'0'},{RATE_MAX_KEYS:'0'},{NODE_ENV:'invalid'},{NODE_ENV:'production'},{NODE_ENV:'production',API_SECRET:'short'}])assert.throws(()=>config(env));
 assert.equal(config({NODE_ENV:'production',API_SECRET:'x'.repeat(32)}).mode,'production');assert.equal(config({PORT:'0'}).port,0);
});
