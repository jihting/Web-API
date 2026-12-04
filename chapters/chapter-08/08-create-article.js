router.post('/articles', requireAuth, async (ctx) => {
  const { title, summary } = ctx.request.body

  if (!title || !summary) {
    ctx.status = 400
    ctx.body = { error: 'Title and summary are required' }
    return
  }

  const article = {
    id: nextId(),
    title,
    summary,
    authorId: ctx.state.user.id,
    createdAt: new Date().toISOString()
  }

  articleModel.add(article)

  ctx.status = 201
  ctx.body = article
})
