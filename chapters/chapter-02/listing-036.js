const storedArticles = [
  {
    id: 1,
    title: 'How APIs Connect Modern Software',
    summary: 'A short explanation of clients, servers, and shared data.',
    authorName: 'Nora Ahmed',
    status: 'published',
    publishedAt: '2026-02-14'
  },
  {
    id: 2,
    title: 'Drafting Better Error Messages',
    summary: 'How error responses help API clients recover.',
    authorName: 'Elliot Smith',
    status: 'draft',
    publishedAt: null
  }
];

function toArticlePreview(article) {
  return {
    id: article.id,
    title: article.title,
    summary: article.summary,
    author: article.authorName,
    publishedAt: article.publishedAt
  };
}

async function getStoredArticles() {
  return storedArticles;
}

async function main() {
  const articles = await getStoredArticles();
  const previews = articles
    .filter(article => article.status === 'published')
    .map(article => toArticlePreview(article));

  console.log(JSON.stringify(previews, null, 2));
}

main();
