import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = async name => JSON.parse(await readFile(new URL('../' + name, import.meta.url), 'utf8'));
test('Copy/Modify: one article, stable identity and added publication date', async () => {
  const items = await read('article-previews.json');
  assert.equal(items.length, 1);
  assert.deepEqual(Object.keys(items[0]).sort(), ['id','title','summary','author','publishedAt'].sort());
  assert.equal(items[0].id, 1);
  assert.equal(items[0].publishedAt, '2026-02-14');
  assert.ok(Number.isFinite(Date.parse(items[0].publishedAt)));
});
test('Try It Yourself: collection is two distinct event objects, not an envelope', async () => {
  const items = await read('events.json');
  assert.ok(Array.isArray(items));
  assert.equal(items.length, 2);
  assert.equal(new Set(items.map(x => x.id)).size, 2);
  for (const item of items) {
    assert.ok(Number.isInteger(item.id) && item.id > 0);
    assert.equal(typeof item.title, 'string');
    assert.ok(Number.isFinite(Date.parse(item.startsAt)));
    assert.ok(Number.isInteger(item.venueId));
  }
});
