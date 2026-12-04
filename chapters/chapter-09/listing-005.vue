<script setup>
import { onMounted, ref } from "vue";
import ArticleCard from "../components/ArticleCard.vue";
import { getArticles } from "../api/articles.js";

const articles = ref([]);
const loading = ref(false);
const error = ref(null);

onMounted(async () => {
  loading.value = true;
  error.value = null;

  try {
    articles.value = await getArticles();
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <main>
    <h1>Articles</h1>

    <p v-if="loading">Loading articles…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else-if="articles.length === 0">No articles are available yet.</p>

    <section v-else aria-label="Article list">
      <ArticleCard
        v-for="article in articles"
        :key="article.id"
        :article="article"
      />
    </section>
  </main>
</template>
