function log(level, message, data = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data
  };
  console.log(JSON.stringify(entry));
}

// Usage in middleware
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const durationMs = Date.now() - start;
  log('info', 'request', {
    method: ctx.method,
    path: ctx.path,
    status: ctx.status,
    durationMs
  });
});
