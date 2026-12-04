export function positiveId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) return null;
  return Number(value);
}
export function pagination(query) {
  if (Object.keys(query).some(k => !['limit','offset'].includes(k))) return null;
  const limit = query.limit ?? '10', offset = query.offset ?? '0';
  if (!/^[1-9]\d*$/.test(limit) || !/^(0|[1-9]\d*)$/.test(offset)) return null;
  if (!Number.isSafeInteger(Number(offset)) || Number(limit) > 50) return null;
  return { limit:Number(limit), offset:Number(offset) };
}
export function validBody(body) {
  return body && !Array.isArray(body) && Object.keys(body).every(k => ['title','body'].includes(k)) &&
    typeof body.title === 'string' && body.title.trim().length > 0 && body.title.length <=160 &&
    typeof body.body === 'string' && body.body.trim().length > 0 && body.body.length <=5000;
}
