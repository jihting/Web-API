export function getAllArticles() {
  return articles
}

export function findArticleById(id) {
  return articles.find(article => article.id === id)
}
