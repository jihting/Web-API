router.get('/api/v1/health', async (ctx) => {
  try {
    await db.raw('SELECT 1');
    ctx.body = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    };
  } catch (err) {
    ctx.status = 503;
    ctx.body = {
      status: 'error',
      message: 'Database unavailable',
      timestamp: new Date().toISOString()
    };
  }
});
