it('returns 400 when title is missing', async () => {
  const response = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${validEditorToken}`)
    .send({ body: 'No title here.' });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
});

it('returns 401 when no authentication token is provided', async () => {
  const response = await request(server)
    .post('/api/v1/articles')
    .send({ title: 'Unauthenticated attempt', body: '...' });

  expect(response.status).toBe(401);
});

it('returns 403 when a reader tries to create an article', async () => {
  const response = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${validReaderToken}`)
    .send({ title: 'Reader article', body: '...' });

  expect(response.status).toBe(403);
});

it('returns 400 when body exceeds maximum length', async () => {
  const longBody = 'x'.repeat(100001);
  const response = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${validEditorToken}`)
    .send({ title: 'Oversized body', body: longBody });

  expect(response.status).toBe(400);
});
