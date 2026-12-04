import {createRouter,createWebHistory} from 'vue-router';
import ArticleListView from '../views/ArticleListView.vue';
import EventListView from '../views/EventListView.vue';
import ArticleDetailView from '../views/ArticleDetailView.vue';
import LoginView from '../views/LoginView.vue';
import CreateArticleView from '../views/CreateArticleView.vue';
export const routes=[{path:'/events',component:EventListView},{path:'/',redirect:'/articles'},{path:'/articles',component:ArticleListView},{path:'/articles/new',component:CreateArticleView},{path:'/articles/:id',component:ArticleDetailView},{path:'/login',component:LoginView},{path:'/:pathMatch(.*)*',component:{template:'<main><h1>Page not found</h1><RouterLink to="/articles">Articles</RouterLink></main>'}}];
export const router=createRouter({history:createWebHistory(),routes});
