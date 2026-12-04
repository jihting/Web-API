// Synthetic fixtures. This is a JavaScript data-flow exercise, not an HTTP API.
export const storedArticles = [
  { id: 1, title: 'How APIs Connect Modern Software', summary: 'Clients and servers.',
    authorName: 'Nora Ahmed', status: 'published', publishedAt: '2026-02-14',
    readingMinutes: 4, body: 'Long body...', internalReviewNote: 'Synthetic review' },
  { id: 2, title: 'Drafting Better Error Messages', summary: 'Recovering from errors.',
    authorName: 'Elliot Smith', status: 'draft', publishedAt: null,
    readingMinutes: 3, body: 'Draft body...', internalReviewNote: 'Not public' },
  { id: 3, title: 'Testing a Public Preview', summary: 'Keep the response deliberate.',
    authorName: 'Sam Rivera', status: 'published', publishedAt: '2026-02-20',
    readingMinutes: 1, body: 'Another body...', internalReviewNote: 'Synthetic only' }
];

export function requireTitle(article) {
  if (typeof article?.title !== 'string' || article.title.trim().length === 0) {
    throw new TypeError('Article title is required');
  }
  return article.title;
}

export function toArticlePreview(article) {
  requireTitle(article);
  if (!Number.isInteger(article.readingMinutes) || article.readingMinutes < 1) {
    throw new TypeError('readingMinutes must be a positive integer');
  }
  return {
    id: article.id, title: article.title, summary: article.summary,
    author: article.authorName, publishedAt: article.publishedAt,
    readingMinutes: article.readingMinutes
  };
}

export async function getStoredArticles() {
  // Simulates an async repository, with fresh copies for independent callers.
  return structuredClone(storedArticles);
}

export async function listPublicArticlePreviews(getArticles = getStoredArticles) {
  const articles = await getArticles();
  if (!Array.isArray(articles)) throw new TypeError('Article repository must return an array');
  return articles.filter(article => article?.status === 'published').map(toArticlePreview);
}

export function findArticle(articles, id) {
  return articles.find(article => article.id === id);
}

export function readConfiguration(env = process.env) {
  const portText = env.PORT ?? '3000';
  if (!/^\d+$/.test(portText) || !Number.isInteger(Number(portText)) ||
      Number(portText) < 1 || Number(portText) > 65535) {
    throw new TypeError('PORT must be an integer between 1 and 65535');
  }
  if (typeof env.DATABASE_URL !== 'string' || !env.DATABASE_URL.trim()) {
    throw new Error('DATABASE_URL must be configured');
  }
  // Reads only; no database connection is attempted by this chapter.
  return { port: Number(portText), databaseUrl: env.DATABASE_URL };
}
