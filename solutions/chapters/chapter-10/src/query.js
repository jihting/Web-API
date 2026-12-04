export function parseArticleListQuery(query = {}) {
  const allowed = new Set(['limit','offset','sort','direction','status','category','authorId','search']);
  const bad = message => { throw Object.assign(new Error(message), {status:400, code:'VALIDATION_ERROR'}); };
  for (const key of Object.keys(query)) if (!allowed.has(key) || Array.isArray(query[key])) bad('Unknown or duplicate query parameter');
  const integer = (s, fallback, min) => {
    if (s === undefined) return fallback;
    if (!/^\d+$/.test(String(s)) || !Number.isSafeInteger(Number(s)) || Number(s) < min) bad('Invalid pagination or authorId');
    return Number(s);
  };
  const limit = Math.min(integer(query.limit,20,1),100);
  const offset = integer(query.offset,0,0);
  const sort = query.sort ?? 'createdAt';
  const direction = query.direction ?? 'desc';
  if (!['title','createdAt'].includes(sort) || !['asc','desc'].includes(direction)) bad('Invalid sorting');
  if (query.status !== undefined && query.status !== 'published') bad('Public status must be published');
  if (query.category !== undefined && !/^[a-z][a-z0-9-]{0,39}$/.test(query.category)) bad('Invalid category');
  const authorId = integer(query.authorId,undefined,1);
  const search = query.search?.trim();
  if (search !== undefined && (search.length < 2 || search.length > 80)) bad('Search must contain 2–80 characters');
  return {limit,offset,sort,direction,category:query.category,authorId,search};
}
