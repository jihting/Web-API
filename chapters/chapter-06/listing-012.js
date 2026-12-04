export async function createArticle({ title, body }) {
  const [result] = await pool.execute(
    `INSERT INTO articles (title, body, status)
     VALUES (?, ?, 'draft')`,
    [title, body]
  );

  return findArticleById(result.insertId);
}
