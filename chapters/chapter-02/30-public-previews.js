function toArticlePreview(article) {
  return {
    id: article.id,
    title: article.title,
    summary: article.summary,
    author: article.authorName,
    publishedAt: article.publishedAt
  };
}

const publicArticles = storedArticles
  .filter(article => article.status === 'published')
  .map(article => toArticlePreview(article));
