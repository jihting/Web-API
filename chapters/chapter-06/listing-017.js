export async function deleteArticle(id) {
  const [result] = await pool.execute(
    'DELETE FROM articles WHERE id = ?',
    [id]
  );

  return result.affectedRows === 1;
}
