it('includes hypermedia links in an article detail response', async () => {
  const response = await request(server)
    .get('/api/v1/articles/1');

  expect(response.status).toBe(200);
  expect(response.body.links.self).toBe('/api/v1/articles/1');
  expect(response.body.links.comments).toBe('/api/v1/articles/1/comments');
  expect(response.body.data.author.links.self).toBe('/api/v1/authors/1');
});
