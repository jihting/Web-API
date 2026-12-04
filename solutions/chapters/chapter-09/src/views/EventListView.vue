<script setup>
import {ref,onMounted} from 'vue';
import {apiRequest} from '../api/client.js';
import ErrorMessage from '../components/ErrorMessage.vue';
const events=ref([]),loading=ref(true),error=ref('');
async function load(){loading.value=true;error.value='';try{events.value=await apiRequest('/events');}catch(err){error.value=err.message;}finally{loading.value=false;}}
onMounted(load);
</script>
<template><main><h1>Community events — Try It Yourself</h1><p v-if="loading" role="status">Loading events…</p><template v-else-if="error"><ErrorMessage :message="error"/><button @click="load">Retry</button></template><p v-else-if="!events.length">No events are available yet.</p><ul v-else><li v-for="event in events" :key="event.id"><h2>{{event.title}}</h2><p>{{event.description}}</p><time :datetime="event.date">{{event.date}}</time></li></ul></main></template>
