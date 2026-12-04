import {defineStore} from 'pinia';
import {login} from '../api/auth.js';
export const useAuthStore = defineStore('auth',{
 state:()=>({token:null,user:null}), getters:{isAuthenticated:state=>Boolean(state.token)},
 actions:{async login(credentials){this.logout();const result=await login(credentials);this.token=result.token;this.user=result.user;},logout(){this.token=null;this.user=null;},handleError(error){if(error.status===401)this.logout();}}
});
