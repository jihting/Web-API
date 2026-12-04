const listPublicArticlePreviews = async () =>
  (await getStoredArticles())
    .filter(article => article.status === 'published')
    .map(toArticlePreview);
