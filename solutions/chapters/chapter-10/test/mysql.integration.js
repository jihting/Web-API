import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openMySQL } from '../src/mysql.js';
import { mysqlConfig } from './mysql-fixture.js';
import { seed,snapshot } from '../src/db.js';
test('Oracle MySQL 8.4 identity guards, restricted grants, real FK and transaction rollback',()=>{
 const config=mysqlConfig();
 assert.throws(()=>openMySQL({...config,host:'example.com'}),/unchecked/);
 assert.throws(()=>openMySQL({...config,database:'development'}),/unchecked/);
 assert.throws(()=>openMySQL({...config,serverUuid:'wrong'}),/identity/);
 assert.throws(()=>openMySQL({...config,marker:'wrong'}),/ownership/);
 const db=openMySQL(config);
 try {
  console.log('Verified target: '+db.prepare('SELECT VERSION() AS version').get().version+'; server UUID '+config.serverUuid);
  for(const table of ['files','comments','article_categories','articles','categories','users'])db.exec('DELETE FROM '+table);
  seed(db);const before=snapshot(db);
  assert.throws(()=>db.exec('DROP TABLE articles'),e=>e.code==='ER_TABLEACCESS_DENIED_ERROR');
  assert.throws(()=>db.prepare('UPDATE fixture_owner SET marker=?').run('bad'),e=>e.code==='ER_TABLEACCESS_DENIED_ERROR');
  db.exec('BEGIN');
  db.prepare("INSERT INTO articles(title,body,status,author_id,created_at) VALUES('rollback','body','draft',1,'2026-01-01')").run();
  db.exec('ROLLBACK');assert.deepEqual(snapshot(db),before);
  assert.throws(()=>db.prepare("INSERT INTO comments(article_id,author_id,body) VALUES(999999,2,'bad fk')").run(),e=>e.code==='ER_NO_REFERENCED_ROW_2');
  assert.deepEqual(snapshot(db),before);
 } finally {db.close();}
});
