<script setup>
import { useAuthStore } from "../stores/auth.js";

const auth = useAuthStore();
</script>

<template>
  <nav aria-label="Main navigation">
    <RouterLink to="/articles">Articles</RouterLink>
    <RouterLink v-if="auth.isAuthenticated" to="/articles/new">Create</RouterLink>
    <RouterLink v-if="!auth.isAuthenticated" to="/login">Sign in</RouterLink>
    <button v-else type="button" @click="auth.logout">Sign out</button>
  </nav>
</template>
