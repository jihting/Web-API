describe('GET /api/v1/articles', () => {
  beforeEach(async () => {
    // Arrange: seed known data
    await db('articles').insert({
      id: 1,
      title: 'Test Article',
      body: 'A test article body.',
      author_id: 1,
      status: 'published',
      created_at: '2026-01-01T00:00:00Z'
    });
  });

  afterEach(async () => {
    // Clean: reset database
    await db('articles').del();
  });

  it('returns 200 and a paginated list of published articles', async () => {
    // Act: send the request
    const response = await request(server)
      .get('/api/v1/articles')
      .query({ limit: 20, offset: 0 });

    // Assert: check the response
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Test Article');
    expect(response.body.page.limit).toBe(20);
    expect(response.body.links.self).toContain('/api/v1/articles');
  });
});
