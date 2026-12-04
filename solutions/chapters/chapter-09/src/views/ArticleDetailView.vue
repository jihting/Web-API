<script setup>
import {ref,watch,onUnmounted} from 'vue';
import {useRoute} from 'vue-router';
import {getArticle} from '../api/articles.js';
import {useAuthStore} from '../stores/auth.js';
import ErrorMessage from '../components/ErrorMessage.vue';
const route=useRoute(),auth=useAuthStore();
const article=ref(null),loading=ref(false),error=ref('');let generation=0;
onUnmounted(()=>generation++);
async function load(){const id=++generation;loading.value=true;error.value='';article.value=null;
 try{const result=await getArticle(route.params.id,auth.token);if(id===generation)article.value=result;}
 catch(err){if(id===generation){error.value=err.message;auth.handleError(err);}}
 finally{if(id===generation)loading.value=false;}}
watch([()=>route.params.id,()=>auth.token],load,{immediate:true});
</script>
<template><main><p v-if="loading" role="status">Loading article…</p><template v-else-if="error"><ErrorMessage :message="error"/><RouterLink v-if="!auth.isAuthenticated" to="/login">Sign in</RouterLink><button @click="load">Retry</button></template><article v-else-if="article"><h1>{{article.title}}</h1><p>Status: {{article.status}}</p><div class="body">{{article.body}}</div></article></main></template>
