const sql = 'SELECT id, title FROM articles WHERE title = ?';
const values = [ctx.query.title];
const [rows] = await pool.execute(sql, values);
