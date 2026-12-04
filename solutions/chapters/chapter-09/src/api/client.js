export class ApiError extends Error {
  constructor(message,status=0) { super(message); this.status=status; }
}
export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type','application/json');
  let response;
  try { response = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}${path}`,{...options,headers}); }
  catch { throw new ApiError('Cannot reach the API. Check the address and connection, then retry.'); }
  let body = null;
  if (response.status !== 204 && (response.headers.get('content-type') ?? '').includes('application/json')) {
    try { body = await response.json(); } catch { throw new ApiError('API returned invalid JSON',response.status); }
  }
  if (!response.ok) {
    const fallback = response.status===401 ? 'Your session has expired. Sign in again.' : response.status===403 ? 'Your account does not have permission.' : response.status===404 ? 'Article not found.' : `Request failed with ${response.status}`;
    throw new ApiError(typeof body?.error === 'string' ? body.error : body?.error?.message ?? fallback,response.status);
  }
  return body;
}
