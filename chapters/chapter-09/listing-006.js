import { apiRequest } from "./client.js";

export function getArticles() {
  return apiRequest("/articles");
}

export function getArticle(id) {
  return apiRequest(`/articles/${encodeURIComponent(id)}`);
}

export function createArticle(article, token) {
  return apiRequest("/articles", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(article)
  });
}
