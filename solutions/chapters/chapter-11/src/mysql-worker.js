import mysql from 'mysql2/promise';
import { workerData } from 'node:worker_threads';
const {config,port,signal}=workerData;let connection;
function send(value,error) {
 port.postMessage(error?{error:{message:error.message,code:error.code}}:{value});
 Atomics.store(signal,0,1);Atomics.notify(signal,0);
}
try {
 connection=await mysql.createConnection({host:config.host,port:config.port,user:config.user,password:config.password,database:config.database,multipleStatements:true,connectTimeout:10000});
 const [[server]]=await connection.query('SELECT @@server_uuid AS uuid, VERSION() AS version');
 if(server.uuid!==config.serverUuid||!server.version.startsWith('8.4.'))throw Error('MySQL server identity/version mismatch');
 const [[owner]]=await connection.query('SELECT marker FROM fixture_owner');
 if(owner?.marker!==config.marker)throw Error('MySQL fixture ownership mismatch');
 send({version:server.version});
 port.on('message',async({method,sql,values})=>{
  try {
   if(method==='close'){await connection.end();send(null);port.close();return;}
   const [rows]=await connection.query(sql,values);
   send(method==='run'?{lastInsertRowid:rows.insertId,changes:rows.affectedRows}:method==='get'?rows[0]:method==='exec'?null:rows);
  }catch(e){send(null,e);}
 });
}catch(e){if(connection)await connection.end();send(null,e);port.close();}
