function articleLinks(article) {
  return {
    self: `/api/v1/articles/${article.id}`,
    comments: `/api/v1/articles/${article.id}/comments`,
    author: `/api/v1/authors/${article.authorId}`
  };
}
