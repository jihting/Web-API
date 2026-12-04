import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';

test('Try It Yourself selects three protected endpoints with executable 401 and 403 cases', async t => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const table = readme.split('## Policy table / Try It Yourself solution')[1];
  const rows = table.split('\n').filter(line => /^\| (GET|POST|PUT|DELETE) /.test(line)).slice(0, 3);
  assert.equal(rows.length, 3);
  const env = createApp({ secret: randomBytes(48).toString('hex'), seed: true });
  await env.ready;
  const server = env.app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  async function request(path, method, body, token) {
    return fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }
  const login = await request('/auth/login', 'POST', { email: 'reader@example.test', password: 'SyntheticPassword123!' });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const before = JSON.stringify(env.articles);
  for (const row of rows) {
    const cells = row.split('|').map(cell => cell.trim());
    assert.match(cells[2], /^Protected;/);
    assert.match(cells[4], /Missing/);
    assert.doesNotMatch(cells[5], /N\/A/);
    const [method, template] = cells[1].split(' ');
    const path = template.replace(':id', '1');
    const body = method === 'DELETE' ? undefined : { title: 'Planning example', body: 'Synthetic content', status: 'published' };
    const anonymous = await request(path, method, body);
    assert.equal(anonymous.status, 401, cells[1]);
    await anonymous.arrayBuffer();
    const denied = await request(path, method, body, token);
    assert.equal(denied.status, 403, cells[1]);
    await denied.arrayBuffer();
    assert.equal(JSON.stringify(env.articles), before, 'Denied writes preserve state');
  }
});
