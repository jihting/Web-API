<script setup>
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { getArticle } from "../api/articles.js";

const route = useRoute();
const article = ref(null);
const loading = ref(false);
const error = ref(null);

onMounted(async () => {
  loading.value = true;
  try {
    article.value = await getArticle(route.params.id);
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <main>
    <p v-if="loading">Loading article…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>

    <article v-else-if="article">
      <h1>{{ article.title }}</h1>
      <p class="meta">Status: {{ article.status }}</p>
      <div>{{ article.body }}</div>
    </article>
  </main>
</template>
