import { defineStore } from "pinia";
import { login as loginRequest } from "../api/auth.js";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: null,
    user: null
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token)
  },
  actions: {
    async login(credentials) {
      const result = await loginRequest(credentials);
      this.token = result.token;
      this.user = result.user;
    },
    logout() {
      this.token = null;
      this.user = null;
    }
  }
});
