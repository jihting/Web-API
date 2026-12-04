it('filters articles by category', async () => {
  // Arrange: seed articles in different categories
  await db('articles').insert([
    { id: 1, title: 'Security Article', category_id: 1, status: 'published' },
    { id: 2, title: 'Design Article', category_id: 2, status: 'published' }
  ]);

  const response = await request(server)
    .get('/api/v1/articles')
    .query({ category: 'security' });

  expect(response.body.data).toHaveLength(1);
  expect(response.body.data[0].title).toBe('Security Article');
});
