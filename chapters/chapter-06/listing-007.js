const rows = pool.execute('SELECT id, title FROM articles');
ctx.body = rows;
