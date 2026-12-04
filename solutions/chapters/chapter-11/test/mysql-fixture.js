// Only private-mysql.sh supplies these values, from its newly owned Docker server.
import { openMySQL } from '../src/mysql.js';
export function mysqlConfig() {
 return {host:'127.0.0.1',port:Number(process.env.ARTICLEHUB_MYSQL_PORT),database:process.env.ARTICLEHUB_MYSQL_DATABASE,user:'solution',password:process.env.ARTICLEHUB_MYSQL_PASSWORD,serverUuid:process.env.ARTICLEHUB_MYSQL_UUID,marker:process.env.ARTICLEHUB_MYSQL_MARKER};
}
export function mysqlFixture() {
 const db=openMySQL(mysqlConfig());
 // Identity + immutable marker were checked before any reset; never an arbitrary DB.
 try {
  db.exec('BEGIN');
  for(const table of ['files','comments','article_categories','articles','categories','users'])db.exec('DELETE FROM '+table);
  db.exec('COMMIT');return db;
 } catch(e){db.close();throw e;}
}
