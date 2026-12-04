// article-transformer.js
export function toArticlePreview(article) {
  return {
    id: article.id,
    title: article.title,
    summary: article.summary,
    author: article.authorName
  };
}
