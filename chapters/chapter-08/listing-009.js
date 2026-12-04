router.put('/articles/:id', requireAuth, async (ctx) => {
  const article = articleModel.findById(Number(ctx.params.id))

  if (!article) {
    ctx.status = 404
    ctx.body = { error: 'Article not found' }
    return
  }

  if (article.authorId !== ctx.state.user.id && ctx.state.user.role !== 'admin') {
    ctx.status = 403
    ctx.body = { error: 'You are not allowed to edit this article' }
    return
  }

  // update logic follows
})
