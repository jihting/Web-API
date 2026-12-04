it('returns consistent error shape on validation failure', async () => {
  const response = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${validEditorToken}`)
    .send({});

  expect(response.status).toBe(400);
  expect(response.body).toHaveProperty('error');
  expect(response.body.error).toHaveProperty('code');
  expect(response.body.error).toHaveProperty('message');
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
});
