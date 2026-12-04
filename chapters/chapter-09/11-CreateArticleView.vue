<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { createArticle } from "../api/articles.js";
import { useAuthStore } from "../stores/auth.js";

const router = useRouter();
const auth = useAuthStore();

const title = ref("");
const body = ref("");
const error = ref(null);
const submitting = ref(false);

async function submitArticle() {
  if (!auth.token) {
    error.value = "You must sign in before creating an article.";
    return;
  }

  submitting.value = true;
  error.value = null;

  try {
    const article = await createArticle(
      { title: title.value, body: body.value, status: "draft" },
      auth.token
    );
    router.push(`/articles/${article.id}`);
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Create article</h1>

    <form @submit.prevent="submitArticle">
      <label for="title">Title</label>
      <input id="title" v-model="title" maxlength="120" required />

      <label for="body">Body</label>
      <textarea id="body" v-model="body" rows="10" required></textarea>

      <p v-if="error" role="alert">{{ error }}</p>

      <button type="submit" :disabled="submitting">
        {{ submitting ? "Saving…" : "Save draft" }}
      </button>
    </form>
  </main>
</template>
