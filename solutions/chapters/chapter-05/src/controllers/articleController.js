export function articleController(model) {
  const missing = ctx => { ctx.status = 404; ctx.body = { error: 'Article not found' }; };
  return {
    list: async ctx => { ctx.status = 200; ctx.body = await model.findAll(); },
    get: async ctx => { const row = await model.findById(ctx.state.id); if (!row) return missing(ctx); ctx.status = 200; ctx.body = row; },
    create: async ctx => { const row = await model.create(ctx.request.body); ctx.status = 201; ctx.set('Location', `/api/v1/articles/${row.id}`); ctx.body = row; },
    update: async ctx => { const row = await model.update(ctx.state.id, ctx.request.body); if (!row) return missing(ctx); ctx.status = 200; ctx.body = row; },
    delete: async ctx => { if (!await model.delete(ctx.state.id)) return missing(ctx); ctx.status = 204; }
  };
}
