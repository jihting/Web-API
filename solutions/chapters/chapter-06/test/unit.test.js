import {test} from 'node:test';
import assert from 'node:assert/strict';
import {positiveId,pagination,validBody} from '../src/input.js';
import {createPool} from '../src/db.js';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {generateKeyPairSync} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('database configuration rejects remote hosts, invalid ports and invalid key files', async () => {
  const env = {DB_HOST:'127.0.0.1',DB_PORT:'3306',DB_USER:'synthetic',DB_PASSWORD:'synthetic',DB_NAME:'synthetic'};
  assert.throws(() => createPool({...env,DB_HOST:'database.example.com'}), /loopback/);
  for (const DB_PORT of ['0','-1','65536','1.5','abc']) assert.throws(() => createPool({...env,DB_PORT}), /Invalid DB_PORT/);
  const dir = mkdtempSync(join(tmpdir(), 'webapi-ch06-config-'));
  try {
    const key = join(dir,'public.pem');
    assert.throws(() => createPool({...env,DB_SERVER_PUBLIC_KEY:key}), /ENOENT/);
    writeFileSync(key, 'not a public key');
    assert.throws(() => createPool({...env,DB_SERVER_PUBLIC_KEY:key}));
    writeFileSync(key, generateKeyPairSync('ec', {namedCurve:'prime256v1',publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}}).publicKey);
    assert.throws(() => createPool({...env,DB_SERVER_PUBLIC_KEY:key}), /RSA public key/);
    writeFileSync(key, generateKeyPairSync('rsa', {modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}}).publicKey);
    const pool = createPool({...env,DB_SERVER_PUBLIC_KEY:key});
    assert.equal(pool.pool.config.connectionConfig.allowPublicKeyRetrieval, false);
    assert.ok(Buffer.isBuffer(pool.pool.config.connectionConfig.serverPublicKey));
    await pool.end();
  } finally { rmSync(dir, {recursive:true,force:true}); }
});
test('strict ids, numeric bounded pagination, unknown query refusal',()=>{
  assert.equal(positiveId('1'),1);
  for(const id of ['abc','0','-1','1.2','1e2','9007199254740992']) assert.equal(positiveId(id),null);
  assert.deepEqual(pagination({}),{limit:10,offset:0}); assert.deepEqual(pagination({limit:'50',offset:'2'}),{limit:50,offset:2});
  for(const q of [{limit:'51'},{limit:'0'},{limit:'1.2'},{offset:'-1'},{offset:'9007199254740992'},{sort:'title'}]) assert.equal(pagination(q),null);
});
test('write contract and missing database config fail closed',()=>{
  assert.ok(validBody({title:'x',body:'y'}));
  for(const body of [{},[],{title:1,body:'x'},{title:'x',body:'y',status:'published'}]) assert.ok(!validBody(body));
  assert.throws(()=>createPool({}),/Missing DB_HOST/);
});
import { once } from 'node:events';
import { createApp } from '../src/app.js';

async function endpoint(t) {
  const model = new Proxy({}, { get() { assert.fail('parser must refuse before model/database access'); } });
  const app = createApp(model);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}/api/v1`;
}

test('raw malformed JSON never reflects a password or parser details', async t => {
  const base = await endpoint(t);
  const marker = 'Secret123!';
  const response = await fetch(base + '/articles', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: `{"password":${marker}}`
  });
  const text = await response.text();
  assert.equal(response.status, 400);
  assert.ok(!text.includes(marker));
  assert.deepEqual(JSON.parse(text), { error: 'Malformed JSON' });
});

test('oversized JSON returns a sanitised 413 before application writes', async t => {
  const base = await endpoint(t);
  const response = await fetch(base + '/articles', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'OversizedSecretMarker' + 'x'.repeat(70 * 1024) })
  });
  const text = await response.text();
  assert.equal(response.status, 413);
  assert.ok(!text.includes('OversizedSecretMarker'));
  assert.deepEqual(JSON.parse(text), { error: 'Request body too large' });
});
