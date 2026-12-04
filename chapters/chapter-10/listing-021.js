const SORT_FIELDS = {
  createdAt: "articles.created_at",
  title: "articles.title"
};

const ALLOWED_DIRECTIONS = new Set(["asc", "desc"]);
const ALLOWED_STATUS = new Set(["published"]);

export function parseArticleListQuery(query) {
  const limit = Math.min(Number(query.limit) || 20, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);

  const sortColumn = SORT_FIELDS[query.sort] ?? SORT_FIELDS.createdAt;
  const direction = ALLOWED_DIRECTIONS.has(query.direction)
    ? query.direction.toUpperCase()
    : "DESC";

  const filters = {
    status: ALLOWED_STATUS.has(query.status) ? query.status : "published",
    category: typeof query.category === "string" ? query.category : undefined,
    search: typeof query.search === "string" ? query.search.trim().slice(0, 80) : undefined
  };

  return { limit, offset, sortColumn, direction, filters };
}
