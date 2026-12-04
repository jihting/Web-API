export async function getArticle(ctx) {
  const article = await findArticleById(Number(ctx.params.id));

  if (!article) {
    ctx.status = 404;
    ctx.body = { error: 'Article not found' };
    return;
  }

  ctx.body = article;
}
