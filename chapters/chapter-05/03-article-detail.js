router.get('/articles/:id', (ctx) => {
  const id = Number(ctx.params.id)
  const article = articleModel.findById(id)

  if (!article) {
    ctx.status = 404
    ctx.body = { error: 'Article not found' }
    return
  }

  ctx.status = 200
  ctx.body = article
})
