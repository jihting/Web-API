import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { storedArticles, requireTitle, toArticlePreview, getStoredArticles,
  listPublicArticlePreviews, findArticle, readConfiguration } from '../src/articles.js';
import { events, toPublicPreview, listPublicEvents } from '../src/events.js';

test('Modify: third published article and readingMinutes on all fixtures and previews', async () => {
  assert.equal(storedArticles.length, 3);
  assert.equal(storedArticles[2].status, 'published');
  assert.notEqual(storedArticles[0].title, storedArticles[2].title);
  assert.notEqual(storedArticles[0].authorName, storedArticles[2].authorName);
  for (const item of storedArticles) assert.ok(Number.isInteger(item.readingMinutes));
  const previews = await listPublicArticlePreviews();
  assert.deepEqual(previews.map(x => x.id), [1, 3]);
  assert.deepEqual(previews.map(x => x.readingMinutes), [4, 1]);
  for (const item of previews) {
    assert.deepEqual(Object.keys(item).sort(), ['id','title','summary','author','publishedAt','readingMinutes'].sort());
    assert.equal(item.author, storedArticles.find(x => x.id === item.id).authorName);
  }
});
test('Explicit public shape does not mutate or expose newly added private fields', () => {
  const original = { ...storedArticles[0], passwordHash: 'synthetic-not-a-password' };
  const before = structuredClone(original);
  const preview = toArticlePreview(Object.freeze(original));
  assert.deepEqual(original, before);
  assert.ok(!('passwordHash' in preview));
  preview.title = 'Changed client copy';
  assert.equal(original.title, before.title);
});
test('Async retrieval is awaited; empty and non-public collections produce []', async () => {
  let finished = false;
  const output = await listPublicArticlePreviews(async () => {
    await new Promise(resolve => setTimeout(resolve, 5));
    finished = true; return [storedArticles[0]];
  });
  assert.equal(finished, true); assert.equal(output.length, 1);
  assert.deepEqual(await listPublicArticlePreviews(async () => []), []);
  assert.deepEqual(await listPublicArticlePreviews(async () => [storedArticles[1], { status: 'Published' }, {}]), []);
});
test('Retrieval failure propagates; invalid repository result is rejected', async () => {
  const failure = new Error('Synthetic repository failure');
  await assert.rejects(listPublicArticlePreviews(async () => { throw failure; }), error => error === failure);
  for (const value of [null, {}, 'not an array']) {
    await assert.rejects(listPublicArticlePreviews(async () => value), /must return an array/);
  }
});
test('Forgetting await leaves a Promise, not an array; repository copies are isolated', async () => {
  const pending = getStoredArticles();
  assert.ok(pending instanceof Promise);
  assert.throws(() => pending.map(toArticlePreview), TypeError);
  const first = await pending; first[0].title = 'Mutated local result';
  assert.equal((await getStoredArticles())[0].title, storedArticles[0].title);
});
test('Title and reading-minute validation handles missing, invalid and lower-bound input', () => {
  for (const value of [null, {}, {title: ''}, {title: '  '}, {title: 1}]) {
    assert.throws(() => requireTitle(value), /title is required/);
  }
  assert.equal(requireTitle({title: ' Useful '}), ' Useful ');
  for (const value of [undefined, null, 0, -1, 1.5, '2', Infinity]) {
    assert.throws(() => toArticlePreview({...storedArticles[0], readingMinutes: value}), /positive integer/);
  }
  assert.equal(toArticlePreview({...storedArticles[0], readingMinutes: 1}).readingMinutes, 1);
});
test('find uses strict identity and represents absence as undefined', () => {
  assert.equal(findArticle(storedArticles, 1), storedArticles[0]);
  assert.equal(findArticle(storedArticles, '1'), undefined);
  assert.equal(findArticle([], 1), undefined);
  assert.equal(findArticle(storedArticles, 999), undefined);
});
test('Try It Yourself: three rich events, visibility filter and two private fields hidden', () => {
  assert.equal(events.length, 3);
  for (const event of events) assert.ok(Object.keys(event).length >= 6);
  const before = structuredClone(events);
  assert.deepEqual(listPublicEvents().map(x => x.id), [1, 3]);
  for (const preview of listPublicEvents()) {
    assert.deepEqual(Object.keys(preview).sort(), ['id','title','startsAt','venue'].sort());
    assert.ok(!('coordinatorEmail' in preview)); assert.ok(!('internalBudget' in preview));
  }
  assert.deepEqual(events, before);
  assert.notEqual(toPublicPreview(events[0]), events[0]);
  assert.deepEqual(listPublicEvents([]), []);
  assert.deepEqual(listPublicEvents([{...events[0], visibility: 'PUBLIC'}]), []);
});
test('Environment configuration uses defaults, validates boundaries and refuses missing secret', () => {
  const env = { DATABASE_URL: 'synthetic://no-connection' };
  assert.equal(readConfiguration(env).port, 3000);
  for (const port of ['1','65535']) assert.equal(readConfiguration({...env, PORT: port}).port, Number(port));
  for (const PORT of ['', '0','65536','abc','3.5','-1',' 3000','1e3']) {
    assert.throws(() => readConfiguration({...env, PORT}), /PORT/);
  }
  for (const DATABASE_URL of [undefined, '', ' ']) {
    assert.throws(() => readConfiguration({DATABASE_URL}), /DATABASE_URL/);
  }
});
test('Runnable ESM demo emits valid JSON with the completed fields', () => {
  const text = execFileSync(process.execPath, ['src/demo.js'], {cwd: new URL('..', import.meta.url), encoding: 'utf8'});
  const result = JSON.parse(text);
  assert.deepEqual(result.articles.map(x => x.id), [1,3]);
  assert.deepEqual(result.events.map(x => x.id), [1,3]);
  assert.equal(result.articles[1].readingMinutes, 1);
  assert.throws(() => JSON.parse("{title: 'not JSON'}"), SyntaxError);
  assert.equal(JSON.stringify({summary: undefined}), '{}');
  assert.equal(JSON.stringify({summary: null}), '{"summary":null}');
});
