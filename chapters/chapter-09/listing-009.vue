<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth.js";

const router = useRouter();
const auth = useAuthStore();

const email = ref("");
const password = ref("");
const error = ref(null);
const submitting = ref(false);

async function submitLogin() {
  submitting.value = true;
  error.value = null;

  try {
    await auth.login({ email: email.value, password: password.value });
    router.push("/articles/new");
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Sign in</h1>
    <form @submit.prevent="submitLogin">
      <label for="email">Email address</label>
      <input id="email" v-model="email" type="email" autocomplete="email" required />

      <label for="password">Password</label>
      <input id="password" v-model="password" type="password" autocomplete="current-password" required />

      <p v-if="error" role="alert">{{ error }}</p>

      <button type="submit" :disabled="submitting">
        {{ submitting ? "Signing in…" : "Sign in" }}
      </button>
    </form>
  </main>
</template>
