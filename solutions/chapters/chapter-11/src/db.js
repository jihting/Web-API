import { DatabaseSync } from 'node:sqlite';
export function openDatabase(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('editor','reader')));
    CREATE TABLE IF NOT EXISTS articles(id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','published','archived')), author_id INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS article_categories(article_id INTEGER REFERENCES articles(id),category_id INTEGER REFERENCES categories(id),PRIMARY KEY(article_id,category_id));
    CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,article_id INTEGER NOT NULL REFERENCES articles(id),author_id INTEGER NOT NULL REFERENCES users(id),body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'approved',deleted_at TEXT,deleted_by INTEGER REFERENCES users(id));
    CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,article_id INTEGER NOT NULL REFERENCES articles(id),uploaded_by INTEGER NOT NULL REFERENCES users(id),filename TEXT NOT NULL,storage_key TEXT NOT NULL UNIQUE,mime_type TEXT NOT NULL,size_bytes INTEGER NOT NULL,checksum TEXT NOT NULL,alt_text TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'active');`);
  return db;
}
export function seed(db) {
  db.exec(`INSERT INTO users VALUES (1,'Nora','editor'),(2,'Lee','reader'),(3,'Sam','reader'),(4,'Other editor','editor');
    INSERT INTO categories VALUES(1,'security','Security'),(2,'design','Design');
    INSERT INTO articles VALUES(1,'API security','Public security guidance','published',1,'2026-01-01T00:00:00Z'),(2,'Design APIs','Public design notes','published',4,'2026-01-02T00:00:00Z'),(3,'Secret draft','classified-body-only','draft',1,'2026-01-03T00:00:00Z');
    INSERT INTO article_categories VALUES(1,1),(1,2),(2,2),(3,1);
    INSERT INTO comments(id,article_id,author_id,body) VALUES(1,1,2,'Useful article'),(2,1,3,'Another comment');`);
}
export function snapshot(db) {
  return Object.fromEntries(['users','articles','categories','article_categories','comments','files'].map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY '+(t==='article_categories'?'article_id,category_id':'id')).all()]));
}
