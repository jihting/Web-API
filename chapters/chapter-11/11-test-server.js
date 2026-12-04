beforeAll(async () => {
  server = app.listen(0);
  await db.migrate.latest();
  editorToken = createToken({ id: 1, role: 'editor' });
});
