function requireTitle(article) {
  if (!article.title) {
    throw new Error('Article title is required');
  }

  return article.title;
}
