import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../fixture/app.js';

async function endpoint(t) {
  const { app, ready } = createApp({ secret: 'parser-regression-test-only-key-32-bytes' });
  await ready;
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}/api/v1`;
}

test('raw malformed JSON never reflects a password or parser details', async t => {
  const base = await endpoint(t);
  const marker = 'Secret123!';
  const response = await fetch(base + '/auth/login', {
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
  const response = await fetch(base + '/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'OversizedSecretMarker' + 'x'.repeat(70 * 1024) })
  });
  const text = await response.text();
  assert.equal(response.status, 413);
  assert.ok(!text.includes('OversizedSecretMarker'));
  assert.deepEqual(JSON.parse(text), { error: 'Request body too large' });
});

test('intentional application errors retain their public messages', async t => {
  const base = await endpoint(t);
  for (const [path, status, error] of [
    ['/articles?status=invalid', 400, 'Invalid status'],
    ['/articles/999', 404, 'Article not found']
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error });
  }
  const response = await fetch(base + '/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: 'Invalid credentials' });
});
