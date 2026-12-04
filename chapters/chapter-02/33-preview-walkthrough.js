function toArticlePreview(article) {
  return {
    id: article.id,
    title: article.title,
    summary: article.summary,
    author: article.authorName,
    publishedAt: article.publishedAt
  };
}
