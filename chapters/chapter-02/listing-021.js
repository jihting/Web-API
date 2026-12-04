async function listArticlePreviews() {
  const articles = await getArticles();
  return articles.map(article => toArticlePreview(article));
}
