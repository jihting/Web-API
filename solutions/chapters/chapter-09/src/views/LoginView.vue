<script setup>
import {ref} from 'vue';
import {useRouter} from 'vue-router';
import {useAuthStore} from '../stores/auth.js';
import ErrorMessage from '../components/ErrorMessage.vue';
const router=useRouter(),auth=useAuthStore();
const email=ref(''),password=ref(''),error=ref(''),submitting=ref(false);
async function submit(){if(submitting.value)return;if(!email.value.trim()||!password.value){error.value='Email and password are required.';return;}submitting.value=true;error.value='';
 try{await auth.login({email:email.value,password:password.value});password.value='';await router.push('/articles/new');}
 catch(err){error.value=err.status===401 ? 'Sign in failed. Check your email and password.' : err.message;}
 finally{submitting.value=false;}}
</script>
<template><main><h1>Sign in</h1><form @submit.prevent="submit"><label for="email">Email address</label><input id="email" v-model="email" type="email" autocomplete="email" required><label for="password">Password</label><input id="password" v-model="password" type="password" autocomplete="current-password" required><ErrorMessage :message="error"/><button :disabled="submitting" type="submit">{{submitting?'Signing in…':'Sign in'}}</button></form></main></template>
