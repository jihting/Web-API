SELECT id, title, status, created_at
FROM articles
WHERE status = 'published'
ORDER BY created_at DESC
LIMIT ? OFFSET ?;
