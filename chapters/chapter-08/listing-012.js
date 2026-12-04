router.post('/articles', requireAuth, async (ctx) => {
  ctx.status = 201
  ctx.body = {
    message: 'Article would be created for the authenticated user',
    userId: ctx.state.user.id
  }
})
