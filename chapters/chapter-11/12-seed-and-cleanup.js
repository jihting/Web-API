beforeEach(async () => {
  await db('comments').del();
  await db('articles').del();
  await db('users').del();
  await db('users').insert([
    { id: 1, email: 'editor@test.com', /* ... */ },
    { id: 2, email: 'reader@test.com', /* ... */ }
  ]);
});
