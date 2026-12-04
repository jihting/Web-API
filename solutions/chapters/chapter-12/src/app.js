import Koa from 'koa';
import { randomUUID,timingSafeEqual } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { readFileSync } from 'node:fs';
const specification=JSON.parse(readFileSync(new URL('../openapi.json',import.meta.url),'utf8'));
function authorised(ctx,secret) {const a=Buffer.from(ctx.get('Authorization'));const b=Buffer.from('Bearer '+secret);return a.length===b.length&&timingSafeEqual(a,b);}
export function createApp({db,settings,log=line=>console.log(line),now=()=>Date.now()}) {
 const app=new Koa(); // proxy remains false: do not trust client X-Forwarded-For.
 const buckets=new Map();const metrics={requests:0,serverErrors:0,totalDurationMs:0};
 app.use(async(ctx,next)=>{
  const start=performance.now();const requestId=randomUUID();ctx.set('X-Request-ID',requestId);ctx.set('X-Content-Type-Options','nosniff');ctx.set('Cache-Control','no-store');
  try {await next();}catch {ctx.status=500;ctx.body={error:{code:'INTERNAL_ERROR',message:'Internal error'}};}
  finally {const durationMs=performance.now()-start;metrics.requests++;metrics.totalDurationMs+=durationMs;if(ctx.status>=500)metrics.serverErrors++;
   // No request body, credentials, query string, raw dynamic path or client supplied request ID is logged.
   log(JSON.stringify({level:ctx.status>=500?'error':'info',message:'request',timestamp:new Date().toISOString(),requestId,method:ctx.method,route:ctx.state.route??'unmatched',status:ctx.status,durationMs}));}
 });
 app.use(async(ctx,next)=>{
  const time=now();for(const [key,bucket] of buckets)if(bucket.reset<=time)buckets.delete(key);
  const key=ctx.ip;let bucket=buckets.get(key);
  ctx.set('RateLimit-Limit',String(settings.maxRequests));
  if(!bucket){if(buckets.size>=settings.maxKeys){ctx.set('RateLimit-Remaining','0');ctx.status=503;ctx.body={error:{code:'CAPACITY_EXCEEDED',message:'Limiter capacity exhausted'}};return;}bucket={count:0,reset:time+settings.windowMs};buckets.set(key,bucket);}
  ctx.set('RateLimit-Limit',String(settings.maxRequests));ctx.set('RateLimit-Remaining',String(Math.max(0,settings.maxRequests-bucket.count-1)));ctx.set('RateLimit-Reset',String(Math.ceil(bucket.reset/1000)));
  if(bucket.count>=settings.maxRequests){ctx.status=429;ctx.set('Retry-After',String(Math.max(1,Math.ceil((bucket.reset-time)/1000))));ctx.body={error:{code:'RATE_LIMITED',message:'Too many requests'}};return;}
  bucket.count++;await next();
 });
 app.use(ctx=>{
  if(ctx.method==='GET'&&ctx.path==='/api/v1/health'){
   ctx.state.route='/api/v1/health';
   try{db.prepare('SELECT 1 AS ready').get();ctx.body={status:'ok',timestamp:new Date().toISOString(),uptime:process.uptime()};}
   catch{ctx.status=503;ctx.body={status:'error',message:'Database unavailable',timestamp:new Date().toISOString()};}return;
  }
  if(ctx.method==='GET'&&ctx.path==='/openapi.json'){ctx.state.route='/openapi.json';ctx.body=specification;return;}
  if(ctx.method==='GET'&&ctx.path==='/api/v1/metrics'){
   ctx.state.route='/api/v1/metrics';if(!authorised(ctx,settings.secret)){ctx.status=401;ctx.set('WWW-Authenticate','Bearer');ctx.body={error:{code:'UNAUTHENTICATED',message:'Operator credential required'}};return;}
   ctx.body={...metrics,meanDurationMs:metrics.requests?metrics.totalDurationMs/metrics.requests:0};return;
  }
  ctx.status=404;ctx.body={error:{code:'NOT_FOUND',message:'Route not found'}};
 });
 return app;
}
