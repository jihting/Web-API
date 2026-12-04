export async function updateArticleTitle(id, title) {
  const [result] = await pool.execute(
    `UPDATE articles
     SET title = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [title, id]
  );

  return result.affectedRows === 1;
}
