import { DatabaseSync } from 'node:sqlite';
// Versioned idempotent migration; only the caller's newly-created private fixture database is used.
export function openDatabase(path) {
 const db=new DatabaseSync(path);
 db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY)');
 if(!db.prepare('SELECT version FROM schema_migrations WHERE version=1').get()) {
  db.exec(`BEGIN;CREATE TABLE notes(id INTEGER PRIMARY KEY,body TEXT NOT NULL);INSERT INTO schema_migrations VALUES(1);COMMIT;`);
 }
 return db;
}
