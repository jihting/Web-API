it('accepts a valid PNG cover image', async () => {
  const response = await request(server)
    .post('/api/v1/articles/1/cover-image')
    .set('Authorization', `Bearer ${validEditorToken}`)
    .attach('file', path.resolve(__dirname, 'fixtures/valid-cover.png'))
    .field('altText', 'A test cover image');

  expect(response.status).toBe(201);
  expect(response.body.data.filename).toContain('.png');
  expect(response.body.data.mimeType).toBe('image/png');
  expect(response.body.data).toHaveProperty('sizeBytes');
  expect(response.body.data.links.download).toContain('/api/v1/files/');
});
