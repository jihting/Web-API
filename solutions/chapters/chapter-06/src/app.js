import Koa from 'koa';
import Router from '@koa/router';
import bodyParser from 'koa-bodyparser';
import { positiveId,pagination,validBody } from './input.js';
export function createApp(model) {
  const app = new Koa(), router = new Router({prefix:'/api/v1'});
  const error = (ctx,status,message) => { ctx.status=status; ctx.body={error:message}; };
  app.use(async(ctx,next) => { try { await next(); } catch(e) { error(ctx,[400,413].includes(e.status) ? e.status:500,e.status ===400 ? 'Malformed JSON':e.status ===413 ? 'Request body too large':'An unexpected error occurred'); } });
  app.use(bodyParser({enableTypes:['json'],jsonLimit:'32kb'}));
  const id = async(ctx,next) => { ctx.state.id=positiveId(ctx.params.id); if (!ctx.state.id) return error(ctx,400,'Invalid id'); await next(); };
  const body = async(ctx,next) => { if (!validBody(ctx.request.body)) return error(ctx,400,'Expected title and body strings only'); await next(); };
  router.get('/articles',async ctx => { const page=pagination(ctx.query); if (!page) return error(ctx,400,'Invalid pagination'); ctx.status=200; ctx.body=await model.findAll(page); });
  router.get('/articles/:id',id,async ctx => { const row=await model.findById(ctx.state.id); if(!row) return error(ctx,404,'Article not found'); ctx.status=200; ctx.body=row; });
  router.post('/articles',body,async ctx => { const row=await model.create(ctx.request.body); ctx.status=201;ctx.set('Location',`/api/v1/articles/${row.id}`);ctx.body=row; });
  router.put('/articles/:id',id,body,async ctx => { const row=await model.update(ctx.state.id,ctx.request.body); if(!row) return error(ctx,404,'Article not found');ctx.status=200;ctx.body=row; });
  router.delete('/articles/:id',id,async ctx => { if(!await model.delete(ctx.state.id)) return error(ctx,404,'Article not found');ctx.status=204; });
  app.use(router.routes()).use(router.allowedMethods());return app;
}
