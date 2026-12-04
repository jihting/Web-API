export async function findAllArticles({ limit, offset }) {
  const [rows] = await pool.execute(
    `SELECT id, title, status, created_at
     FROM articles
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  return rows;
}
