export async function requireAuth(ctx, next) {
  const header = ctx.get('Authorization')

  if (!header?.startsWith('Bearer ')) {
    ctx.status = 401
    ctx.body = { error: 'Authentication required' }
    return
  }

  const token = header.slice('Bearer '.length)
  const user = verifyToken(token)

  if (!user) {
    ctx.status = 401
    ctx.body = { error: 'Invalid or expired token' }
    return
  }

  ctx.state.user = user
  await next()
}
