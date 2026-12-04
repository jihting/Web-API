router.get('/articles', (ctx) => {
  ctx.status = 200
  ctx.body = getAllArticles()
})

router.get('/articles/:id', (ctx) => {
  const id = Number(ctx.params.id)
  const article = findArticleById(id)

  if (!article) {
    ctx.status = 404
    ctx.body = { error: 'Article not found' }
    return
  }

  ctx.status = 200
  ctx.body = article
})
