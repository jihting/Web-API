it('returns 403 for a reader', async () => {
  const res = await request(server)
    .post('/api/v1/articles')
    .set('Authorization', `Bearer ${readerToken}`)
    .send(validArticle);
  expect(res.status).toBe(403);
});
