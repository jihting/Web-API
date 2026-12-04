import Router from '@koa/router';
import { articleController } from '../controllers/articleController.js';
import { listBooks, getBook } from '../controllers/bookController.js';
export function articleRoutes(model) {
  const router = new Router({ prefix: '/api/v1' });
  const c = articleController(model);
  const id = async (ctx, next) => {
    if (!/^[1-9]\d*$/.test(ctx.params.id) || !Number.isSafeInteger(Number(ctx.params.id))) {
      ctx.status = 400; ctx.body = { error: 'id must be a positive integer' }; return;
    }
    ctx.state.id = Number(ctx.params.id); await next();
  };
  const body = async (ctx, next) => {
    const input = ctx.request.body;
    if (!input || Array.isArray(input) || Object.keys(input).some(key => !['title','summary','author'].includes(key)) ||
      !['title','summary','author'].every(key => typeof input[key] === 'string' && input[key].trim().length > 0)) {
      ctx.status = 400; ctx.body = { error: 'Expected title, summary and author strings only' }; return;
    }
    await next();
  };
  router.get('/status', ctx => { ctx.status = 200; ctx.body = { service: 'ArticleHub API', status: 'ok' }; });
  router.get('/articles', c.list);
  router.get('/articles/:id', id, c.get);
  router.post('/articles', body, c.create);
  router.put('/articles/:id', id, body, c.update);
  router.delete('/articles/:id', id, c.delete);
  // Try It Yourself: a different, deliberately read-only resource.
  router.get('/books', listBooks);
  router.get('/books/:id', id, getBook);
  return router;
}
