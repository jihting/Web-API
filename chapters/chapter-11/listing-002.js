it('creates an article and returns 201 with the new resource', async () => {
  const response = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${validEditorToken}`)
    .send({
      title: 'New Article',
      body: 'A thoughtful body.',
      status: 'draft'
    });

  expect(response.status).toBe(201);
  expect(response.body.data).toHaveProperty('id');
  expect(response.body.data.title).toBe('New Article');
  expect(response.body.data.status).toBe('draft');
  expect(response.headers['location']).toContain(
    `/api/v1/articles/${response.body.data.id}`
  );
});
