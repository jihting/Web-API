<script setup>
defineProps({
  article: {
    type: Object,
    required: true
  }
});
</script>

<template>
  <article class="article-card">
    <h2>
      <RouterLink :to="`/articles/${article.id}`">
        {{ article.title }}
      </RouterLink>
    </h2>
    <p>{{ article.summary }}</p>
    <p class="meta">Status: {{ article.status }}</p>
  </article>
</template>
