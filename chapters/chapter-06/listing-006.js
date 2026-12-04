export async function findArticleById(id) {
  const [rows] = await pool.execute(
    'SELECT id, title, body, status FROM articles WHERE id = ?',
    [id]
  );
  return rows[0] ?? null;
}
