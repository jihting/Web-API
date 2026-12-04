import { createRouter, createWebHistory } from "vue-router";
import ArticleListView from "../views/ArticleListView.vue";
import ArticleDetailView from "../views/ArticleDetailView.vue";
import LoginView from "../views/LoginView.vue";
import CreateArticleView from "../views/CreateArticleView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/articles" },
    { path: "/articles", component: ArticleListView },
    { path: "/articles/new", component: CreateArticleView },
    { path: "/articles/:id", component: ArticleDetailView },
    { path: "/login", component: LoginView }
  ]
});
