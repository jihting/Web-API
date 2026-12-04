import { pool } from '../db/pool.js';

export async function findArticleById(id) {
  const [rows] = await pool.execute(
    `SELECT id, title, body, status, created_at, updated_at
     FROM articles
     WHERE id = ?`,
    [id]
  );

  return rows[0] ?? null;
}
