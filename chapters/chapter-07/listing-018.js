router.post("/articles", validateBody(createArticleSchema), async (ctx) => {
  const article = await articleModel.create(ctx.request.body);
  ctx.status = 201;
  ctx.body = article;
});
