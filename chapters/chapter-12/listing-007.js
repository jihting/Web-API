const requestCounts = new Map();

function rateLimiter(maxRequests, windowMs) {
  return async (ctx, next) => {
    const key = ctx.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = requestCounts.get(key) ?? [];
    const recent = timestamps.filter(t => t > windowStart);

    if (recent.length >= maxRequests) {
      const retryAfter = Math.ceil((timestamps[0] + windowMs - now) / 1000);
      ctx.set('Retry-After', String(retryAfter));
      ctx.status = 429;
      ctx.body = {
        error: 'Too Many Requests',
        retryAfterSeconds: retryAfter
      };
      return;
    }

    recent.push(now);
    requestCounts.set(key, recent);
    await next();
  };
}
