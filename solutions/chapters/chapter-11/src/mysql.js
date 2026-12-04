// Bounded synchronous compatibility bridge for this reference's existing DB contract.
// A worker owns ONE mysql2 connection, so BEGIN/COMMIT/ROLLBACK retain their semantics.
// This blocks the Koa thread: diagnostic/teaching use only, not a production pool.
import { Worker,MessageChannel,receiveMessageOnPort } from 'node:worker_threads';
export function openMySQL(config) {
 if(config.host!=='127.0.0.1'||!Number.isInteger(config.port)||config.port<1||!/^webapi_solution_test_(10|11)$/.test(config.database)||!config.serverUuid||!config.marker)throw Error('Refusing unchecked MySQL target');
 const {port1,port2}=new MessageChannel();const signal=new Int32Array(new SharedArrayBuffer(4));
 const worker=new Worker(new URL('./mysql-worker.js',import.meta.url),{workerData:{config,port:port2,signal},transferList:[port2]});
 function receive() {
  if(Atomics.wait(signal,0,0,15000)==='timed-out'){void worker.terminate();throw Error('MySQL worker timed out');}
  const response=receiveMessageOnPort(port1)?.message;Atomics.store(signal,0,0);
  if(!response){void worker.terminate();throw Error('Missing MySQL worker response');}
  if(response.error)throw Object.assign(Error(response.error.message),{code:response.error.code});
  return response.value;
 }
 try{receive();}catch(e){void worker.terminate();port1.close();throw e;}
 let closed=false;
 function rpc(method,sql,values=[]) {if(closed)throw Error('Database closed');port1.postMessage({method,sql,values});return receive();}
 return {
  dialect:'mysql',
  prepare:sql=>({get:(...v)=>rpc('get',sql,v),all:(...v)=>rpc('all',sql,v),run:(...v)=>rpc('run',sql,v)}),
  exec:sql=>rpc('exec',sql),
  close(){if(!closed){try{rpc('close');}finally{closed=true;port1.close();void worker.terminate();}}}
 };
}
