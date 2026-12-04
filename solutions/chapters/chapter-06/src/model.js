export function createArticleModel(pool) {
  const findById = async id => {
    const [rows] = await pool.execute('SELECT id,title,body,status,created_at,updated_at FROM articles WHERE id = ?', [id]);
    return rows[0] ?? null;
  };
  return {
    findById,
    async findAll({limit=10,offset=0} = {}) {
      const [rows] = await pool.execute("SELECT id,title,status,created_at FROM articles WHERE status = 'published' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?",[limit,offset]); return rows;
    },
    async create({title,body}) {
      const [result] = await pool.execute("INSERT INTO articles (title,body,status) VALUES (?,?,'draft')",[title,body]); return findById(result.insertId);
    },
    async update(id,{title,body}) {
      await pool.execute('UPDATE articles SET title = ?,body = ?,updated_at = CURRENT_TIMESTAMP WHERE id = ?',[title,body,id]);
      // Re-read handles no-op updates without confusing changedRows and existence.
      return findById(id);
    },
    async updateTitle(id,title) {
      await pool.execute('UPDATE articles SET title = ?,updated_at = CURRENT_TIMESTAMP WHERE id = ?',[title,id]); return Boolean(await findById(id));
    },
    async delete(id) { const [r] = await pool.execute('DELETE FROM articles WHERE id = ?',[id]); return r.affectedRows === 1; },
    async createWithEvent({title,body}, event='created') {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const [r] = await connection.execute("INSERT INTO articles (title,body,status) VALUES (?,?,'draft')",[title,body]);
        await connection.execute('INSERT INTO article_events (article_id,event) VALUES (?,?)',[r.insertId,event]);
        await connection.commit(); return r.insertId;
      } catch(error) { await connection.rollback(); throw error; }
      finally { connection.release(); }
    }
  };
}
export function createBookModel(pool) {
  return {
    async create({title,isbn,publishedYear}) { const [r] = await pool.execute('INSERT INTO books (title,isbn,published_year) VALUES (?,?,?)',[title,isbn,publishedYear]); return r.insertId; },
    async page(limit,offset) { const [rows] = await pool.execute('SELECT id,title,isbn,published_year FROM books ORDER BY id LIMIT ? OFFSET ?',[limit,offset]); return rows; },
    async update(id,title) { const [r] = await pool.execute('UPDATE books SET title = ? WHERE id = ?',[title,id]); return r.affectedRows === 1; }
  };
}
