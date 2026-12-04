import {apiRequest} from './client.js';
const authorization = token => token ? {Authorization:`Bearer ${token}`} : {};
export function getArticles(status='',token) {
  const query = new URLSearchParams(); if(status) query.set('status',status);
  return apiRequest(`/articles${query.size ? '?'+query : ''}`,{headers:authorization(token)});
}
export const getArticle = (id,token) => apiRequest(`/articles/${encodeURIComponent(id)}`,{headers:authorization(token)});
export const createArticle = (article,token) => apiRequest('/articles',{method:'POST',headers:authorization(token),body:JSON.stringify(article)});
