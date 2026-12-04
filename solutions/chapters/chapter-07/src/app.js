import Koa from 'koa';
import Router from '@koa/router';
import bodyParser from 'koa-bodyparser';
import {categoryArticleSchema,updateArticleSchema,commentInputSchema,registrationInputSchema} from './schemas.js';
import {validateBody,validateArticleId,validateQuery,publicError} from './validation.js';
import {createMemoryModel} from './model.js';
export function createApp(model=createMemoryModel(), {logError=()=>{}}={}) {
 const app=new Koa(),router=new Router({prefix:'/api/v1'});
 app.use(async(ctx,next)=>{
  try {
   await next();
   if(ctx.status===404&&!ctx.body) publicError(ctx,404,'NOT_FOUND','Route not found');
   else if(ctx.status>=400 && !ctx.body?.error) publicError(ctx,ctx.status,'HTTP_ERROR','Request could not be handled');
  }
  catch(error) {
   // Do not echo arbitrary error.message, error.expose, raw JSON or validator internals.
   if(error.status===400) return publicError(ctx,400,'MALFORMED_JSON','Request body is not valid JSON');
   if(error.status===413) return publicError(ctx,413,'BODY_TOO_LARGE','Request body exceeds the size limit');
   logError({event:'request_failed',method:ctx.method,path:ctx.path});
   publicError(ctx,500,'INTERNAL_ERROR','An unexpected error occurred');
  }
 });
 app.use(bodyParser({enableTypes:['json'],strict:false,jsonLimit:'32kb'}));
 const json=async(ctx,next)=>{if(!ctx.is('application/json'))return publicError(ctx,415,'UNSUPPORTED_MEDIA_TYPE','Use application/json');await next();};
 const missing=ctx=>publicError(ctx,404,'ARTICLE_NOT_FOUND','Article not found');
 router.get('/articles',validateQuery,async ctx=>{ctx.status=200;ctx.body=await model.findAll(ctx.state.query);});
 router.get('/articles/:id',validateArticleId,async ctx=>{const row=await model.findById(ctx.state.id);if(!row)return missing(ctx);ctx.status=200;ctx.body=row;});
 router.post('/articles',json,validateBody(categoryArticleSchema),async ctx=>{const row=await model.create(ctx.state.input);ctx.status=201;ctx.set('Location',`/api/v1/articles/${row.id}`);ctx.body=row;});
 router.put('/articles/:id',validateArticleId,json,validateBody(updateArticleSchema),async ctx=>{const row=await model.update(ctx.state.id,ctx.state.input);if(!row)return missing(ctx);ctx.status=200;ctx.body=row;});
 router.delete('/articles/:id',validateArticleId,async ctx=>{if(!await model.delete(ctx.state.id))return missing(ctx);ctx.status=204;});
 // Validation-only routes. No account creation, password storage or complete comment system.
 router.post('/validation/registration',json,validateBody(registrationInputSchema),ctx=>{ctx.status=200;ctx.body={valid:true};});
 router.post('/articles/:articleId/comments',validateArticleId,json,validateBody(commentInputSchema),async ctx=>{
  if(!await model.findById(ctx.state.id))return missing(ctx);
  ctx.status=200;ctx.body={valid:true,articleId:ctx.state.id};
 });
 app.use(router.routes()).use(router.allowedMethods());return app;
}
