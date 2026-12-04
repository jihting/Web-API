const SORT_FIELDS = {
  createdAt: "articles.created_at",
  title: "articles.title",
  commentCount: "comment_count"
};

function parseSort(query) {
  const field = SORT_FIELDS[query.sort] ?? SORT_FIELDS.createdAt;
  const direction = query.direction === "asc" ? "ASC" : "DESC";
  return { field, direction };
}
