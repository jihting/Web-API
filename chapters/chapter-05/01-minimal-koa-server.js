import Koa from 'koa'
import Router from '@koa/router'

const app = new Koa()
const router = new Router({ prefix: '/api/v1' })

router.get('/articles', (ctx) => {
  ctx.status = 200
  ctx.body = [{ id: 1, title: 'How APIs Connect Modern Software' }]
})

app.use(router.routes())
app.use(router.allowedMethods())

app.listen(3000)
