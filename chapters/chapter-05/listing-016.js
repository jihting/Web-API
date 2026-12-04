router.get('/status', (ctx) => {
  ctx.status = 200
  ctx.body = {
    service: 'ArticleHub API',
    status: 'ok'
  }
})
