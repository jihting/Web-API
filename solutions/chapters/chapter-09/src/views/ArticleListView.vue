<script setup>
import {ref,watch,onUnmounted} from 'vue';
import {getArticles} from '../api/articles.js';
import {useAuthStore} from '../stores/auth.js';
import ArticleCard from '../components/ArticleCard.vue';
import ErrorMessage from '../components/ErrorMessage.vue';
const auth=useAuthStore();
const articles=ref([]),status=ref('published'),loading=ref(false),error=ref('');
let generation=0;
onUnmounted(()=>generation++);
async function load(){const id=++generation;loading.value=true;error.value='';
 try{const result=await getArticles(status.value,auth.token);if(id===generation) articles.value=result;}
 catch(err){if(id===generation){error.value=err.message;auth.handleError(err);}}
 finally{if(id===generation)loading.value=false;}}
watch([status,()=>auth.token],load,{immediate:true});
</script>
<template><main><h1>Articles</h1><label for="status">Status filter</label><select id="status" v-model="status"><option value="">All visible articles</option><option value="published">Published</option><option value="draft">Draft</option></select>
<p v-if="loading" role="status">Loading articles…</p><template v-else-if="error"><ErrorMessage :message="error"/><button @click="load">Retry</button></template><p v-else-if="!articles.length">No articles are available yet.</p><section v-else aria-label="Article list"><ArticleCard v-for="article in articles" :key="article.id" :article="article"/></section></main></template>
