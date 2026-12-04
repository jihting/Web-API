import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {createPool} from '../src/db.js';
import {createArticleModel} from '../src/model.js';
import {createApp} from '../src/app.js';

if (process.env.WEBAPI_PRIVATE_TEST !== '1' || process.env.DB_NAME !== 'webapi_solution_test_6' || process.env.DB_HOST !== '127.0.0.1' || !['fresh','restart'].includes(process.env.COLD_PHASE)) {
  throw new Error('Use npm run test:integration with its owned disposable database');
}

test(`cold MySQL authentication and HTTP persistence (${process.env.COLD_PHASE})`, async t => {
  // These negative probes MUST run before the successful application login.
  // Neither can populate caching_sha2_password's successful-authentication cache.
  const unpinned = createPool({...process.env, DB_SERVER_PUBLIC_KEY: ''});
  try {
    await assert.rejects(unpinned.execute('SELECT 1'), e => e.code === 'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED');
  } finally { await unpinned.end(); }

  const dir = mkdtempSync(join(tmpdir(), 'webapi-ch06-key-'));
  const wrongKey = join(dir, 'wrong-public-key.pem');
  writeFileSync(wrongKey, generateKeyPairSync('rsa', {modulusLength:2048, publicKeyEncoding:{type:'spki',format:'pem'}, privateKeyEncoding:{type:'pkcs8',format:'pem'}}).publicKey);
  const mismatched = createPool({...process.env, DB_SERVER_PUBLIC_KEY:wrongKey});
  try {
    await assert.rejects(mismatched.execute('SELECT 1'), e => e.code === 'ER_ACCESS_DENIED_ERROR');
  } finally { await mismatched.end(); rmSync(dir, {recursive:true, force:true}); }

  const pool = createPool(); t.after(() => pool.end());
  const server = createApp(createArticleModel(pool)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api/v1/articles`;
  // First successful application authentication is through a real HTTP request.
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).map(row => row.title), ['Published B','Published A']);
  if (process.env.COLD_PHASE === 'fresh') {
    const created = await fetch(base, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({title:'Cold restart marker',body:'Survives the MySQL restart'})});
    assert.equal(created.status, 201);
    assert.equal((await created.json()).title, 'Cold restart marker');
  } else {
    const [rows] = await pool.execute('SELECT id FROM articles WHERE title = ?', ['Cold restart marker']);
    assert.equal(rows.length, 1, 'the committed article must survive the actual database restart');
    const stored = await fetch(`${base}/${rows[0].id}`);
    assert.equal(stored.status, 200);
    assert.equal((await stored.json()).body, 'Survives the MySQL restart');
    assert.equal((await fetch(`${base}/${rows[0].id}`, {method:'DELETE'})).status, 204);
  }
});
