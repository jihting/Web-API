beforeEach(async () => {
  // Roll back any uncommitted work and ensure clean tables
  await db.raw('TRUNCATE TABLE articles RESTART IDENTITY CASCADE');
  await db.raw('TRUNCATE TABLE users RESTART IDENTITY CASCADE');
  await db.raw('TRUNCATE TABLE comments RESTART IDENTITY CASCADE');

  // Seed baseline data needed by many tests
  await db('users').insert([
    { id: 1, email: 'editor@test.com', role: 'editor', /* ... */ },
    { id: 2, email: 'reader@test.com', role: 'reader', /* ... */ }
  ]);
});
