import Koa from 'koa';
import bodyParser from 'koa-bodyparser';
import { createMemoryModel } from './models/articleModel.js';
import { articleRoutes } from './routes/articleRoutes.js';
export function createApp(model = createMemoryModel()) {
  const app = new Koa();
  app.use(async (ctx, next) => {
    try { await next(); } catch (error) {
      ctx.status = [400, 413].includes(error.status) ? error.status : 500;
      ctx.body = { error: ctx.status === 400 ? 'Malformed JSON' : ctx.status === 413 ? 'Request body too large' : 'An unexpected error occurred' };
    }
  });
  app.use(bodyParser({ enableTypes: ['json'], jsonLimit: '32kb' }));
  const router = articleRoutes(model);
  app.use(router.routes()).use(router.allowedMethods());
  return app;
}
