export async function postArticle(ctx) {
  const article = await createArticle(ctx.request.body);
  ctx.status = 201;
  ctx.body = article;
}
