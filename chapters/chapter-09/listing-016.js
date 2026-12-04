export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers ?? {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const body = await parseJsonIfPresent(response);

  if (!response.ok) {
    throw new Error(body?.error?.message ?? `HTTP ${response.status}`);
  }

  return body;
}
