import request from 'supertest'
import app from '../../src/app.js'
import db from '../../src/db.js'
import { createToken } from '../../src/auth.js'

let server;
let editorToken;
let readerToken;

beforeAll(async () => {
  server = app.listen(0); // listen on a random port
  // Run migrations on test database
  await db.migrate.latest();
  // Generate tokens for test roles
  editorToken = createToken({ id: 1, role: 'editor' });
  readerToken = createToken({ id: 2, role: 'reader' });
});

afterAll(async () => {
  await db.destroy();
  server.close();
});

beforeEach(async () => {
  // Reset to clean state
  await db('article_categories').del();
  await db('comments').del();
  await db('articles').del();
  await db('users').del();
  await db('categories').del();

  // Seed baseline data
  await db('users').insert([
    { id: 1, email: 'editor@test.com', password_hash: '...', role: 'editor' },
    { id: 2, email: 'reader@test.com', password_hash: '...', role: 'reader' }
  ]);
  await db('categories').insert([
    { id: 1, slug: 'security', name: 'Security' }
  ]);
});

describe('POST /api/v1/articles', () => {
  const validArticle = {
    title: 'Test Article',
    body: 'Test body content.',
    status: 'draft',
    categoryIds: [1]
  };

  it('returns 201 and the created article for an editor', async () => {
    const res = await request(server)
      .post('/api/v1/articles')
      .set('Authorization', `Bearer ${editorToken}`)
      .send(validArticle);

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Test Article');
    expect(res.body.data.author.id).toBe(1);
    expect(res.body.data.links.self).toContain('/api/v1/articles/');
  });

  it('returns 401 without a token', async () => {
    const res = await request(server)
      .post('/api/v1/articles')
      .send(validArticle);

    expect(res.status).toBe(401);
  });

  it('returns 403 for a reader', async () => {
    const res = await request(server)
      .post('/api/v1/articles')
      .set('Authorization', `Bearer ${readerToken}`)
      .send(validArticle);

    expect(res.status).toBe(403);
  });

  it('returns 400 when title is missing', async () => {
    const { title, ...noTitle } = validArticle;
    const res = await request(server)
      .post('/api/v1/articles')
      .set('Authorization', `Bearer ${editorToken}`)
      .send(noTitle);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/v1/articles', () => {
  beforeEach(async () => {
    await db('articles').insert([
      { id: 1, title: 'Published One', body: '...', author_id: 1,
        status: 'published', created_at: '2026-01-01T00:00:00Z' },
      { id: 2, title: 'Draft Two', body: '...', author_id: 1,
        status: 'draft', created_at: '2026-01-02T00:00:00Z' }
    ]);
  });

  it('returns only published articles for unauthenticated users', async () => {
    const res = await request(server)
      .get('/api/v1/articles');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Published One');
  });

  it('paginates results correctly', async () => {
    // Add more articles so pagination matters
    for (let i = 3; i <= 25; i++) {
      await db('articles').insert({
        id: i, title: `Article ${i}`, body: '...', author_id: 1,
        status: 'published', created_at: `2026-01-${String(i).padStart(2, '0')}T00:00:00Z`
      });
    }

    const res = await request(server)
      .get('/api/v1/articles')
      .query({ limit: 10, offset: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(10);
    expect(res.body.page.limit).toBe(10);
    expect(res.body.page.offset).toBe(0);
    expect(res.body.links.next).toContain('offset=10');
  });

  it('allows sorting by title ascending', async () => {
    const res = await request(server)
      .get('/api/v1/articles')
      .query({ sort: 'title', direction: 'asc' });

    expect(res.status).toBe(200);
    expect(res.body.data[0].title).toBe('Published One');
  });
});

describe('POST /api/v1/articles/:articleId/comments', () => {
  beforeEach(async () => {
    await db('articles').insert({
      id: 1, title: 'Target Article', body: '...', author_id: 1,
      status: 'published', created_at: '2026-01-01T00:00:00Z'
    });
  });

  it('allows an authenticated reader to create a comment', async () => {
    const res = await request(server)
      .post('/api/v1/articles/1/comments')
      .set('Authorization', `Bearer ${readerToken}`)
      .send({ body: 'A thoughtful comment.' });

    expect(res.status).toBe(201);
    expect(res.body.data.body).toBe('A thoughtful comment.');
    expect(res.body.data.author.id).toBe(2);
  });

  it('returns 401 without a token', async () => {
    const res = await request(server)
      .post('/api/v1/articles/1/comments')
      .send({ body: 'Anonymous comment.' });

    expect(res.status).toBe(401);
  });

  it('returns 400 when comment body is empty', async () => {
    const res = await request(server)
      .post('/api/v1/articles/1/comments')
      .set('Authorization', `Bearer ${readerToken}`)
      .send({ body: '' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the article does not exist', async () => {
    const res = await request(server)
      .post('/api/v1/articles/9999/comments')
      .set('Authorization', `Bearer ${readerToken}`)
      .send({ body: 'Comment on nonexistent article.' });

    expect(res.status).toBe(404);
  });
});
