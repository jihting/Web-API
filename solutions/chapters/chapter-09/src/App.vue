<script setup>
import {useAuthStore} from './stores/auth.js';
const auth=useAuthStore();
</script>
<template><a href="#content">Skip to content</a><header><nav aria-label="Main navigation"><RouterLink to="/articles">Articles</RouterLink><RouterLink to="/events">Events exercise</RouterLink><RouterLink v-if="auth.isAuthenticated" to="/articles/new">Create</RouterLink><RouterLink v-if="!auth.isAuthenticated" to="/login">Sign in</RouterLink><button v-else type="button" @click="auth.logout">Sign out</button></nav><p v-if="auth.user">Signed in as {{auth.user.displayName ?? auth.user.name}}</p></header><div id="content" tabindex="-1"><RouterView/></div><footer>Synthetic local teaching demonstration, not a production identity service.</footer></template>
