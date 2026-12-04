async function getStoredArticles() {
  return storedArticles;
}

async function listPublicArticlePreviews() {
  const articles = await getStoredArticles();

  return articles
    .filter(article => article.status === 'published')
    .map(article => toArticlePreview(article));
}
