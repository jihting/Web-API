router.get('/articles', (ctx) => {
  ctx.status = 200
  ctx.body = getAllArticles()
})
