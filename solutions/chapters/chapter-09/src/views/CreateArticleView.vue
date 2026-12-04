<script setup>
import {ref} from 'vue';
import {useRouter} from 'vue-router';
import {createArticle} from '../api/articles.js';
import {useAuthStore} from '../stores/auth.js';
import ErrorMessage from '../components/ErrorMessage.vue';
const router=useRouter(),auth=useAuthStore();
const title=ref(''),body=ref(''),error=ref(''),submitting=ref(false);
async function submit(){if(submitting.value)return;if(!auth.token){error.value='You must sign in before creating an article.';return;}if(!title.value.trim()||!body.value.trim()||title.value.length>120){error.value='Title (up to 120 characters) and body are required.';return;}submitting.value=true;error.value='';
 try{const article=await createArticle({title:title.value.trim(),body:body.value.trim(),status:'draft'},auth.token);await router.push(`/articles/${article.id}`);}
 catch(err){auth.handleError(err);error.value=err.status===401?'Your session has expired. Sign in again.':err.status===403?'Your account does not have permission to create articles.':err.message;}
 finally{submitting.value=false;}}
</script>
<template><main><h1>Create article</h1><p v-if="!auth.isAuthenticated">Sign in to save a draft. <RouterLink to="/login">Sign in</RouterLink></p><form @submit.prevent="submit"><label for="title">Title</label><input id="title" v-model="title" maxlength="120" required><label for="body">Body</label><textarea id="body" v-model="body" rows="10" required></textarea><ErrorMessage :message="error"/><button type="submit" :disabled="submitting">{{submitting?'Saving…':'Save draft'}}</button></form></main></template>
