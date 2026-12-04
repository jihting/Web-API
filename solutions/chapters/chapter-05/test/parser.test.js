import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

async function endpoint(t) {
  const app = createApp();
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
