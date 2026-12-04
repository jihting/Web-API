import {describe,it,expect,vi,afterEach} from 'vitest';
import {mount,flushPromises} from '@vue/test-utils';
import {createPinia} from 'pinia';
import {createRouter,createMemoryHistory} from 'vue-router';
import {nextTick} from 'vue';
import App from '../src/App.vue';
import {routes} from '../src/router/index.js';
import {useAuthStore} from '../src/stores/auth.js';
import {apiRequest} from '../src/api/client.js';
const response=(body,status=200,type='application/json')=>new Response(status===204?null:type.includes('json')?JSON.stringify(body):body,{status,headers:{'Content-Type':type}});
const article={id:1,title:'Published example',summary:'Summary',body:'Full article',status:'published'};
const wrappers=[];
afterEach(()=>{wrappers.splice(0).forEach(w=>w.unmount());vi.unstubAllGlobals();});
async function setup(path='/articles',authenticated=false){
 const pinia=createPinia();const auth=useAuthStore(pinia);if(authenticated){auth.token='verified-by-server';auth.user={name:'Nora',role:'author'};}
 const router=createRouter({history:createMemoryHistory(),routes});await router.push(path);await router.isReady();
 const wrapper=mount(App,{global:{plugins:[pinia,router]}});wrappers.push(wrapper);return {wrapper,router,auth};
}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
describe('actual Vue views and shared authentication',()=>{
 it('shows loading, renders card/detail links and centralised status query',async()=>{
  const d=deferred();const fetch=vi.fn().mockReturnValueOnce(d.promise).mockResolvedValueOnce(response([]));vi.stubGlobal('fetch',fetch);
  const {wrapper}=await setup();expect(wrapper.text()).toContain('Loading articles');
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/articles?status=published');
  d.resolve(response([article]));await flushPromises();expect(wrapper.find('article h2 a').attributes('href')).toBe('/articles/1');expect(wrapper.text()).toContain('Summary');
  await wrapper.get('select').setValue('draft');await flushPromises();expect(fetch.mock.calls[1][0]).toBe('/api/v1/articles?status=draft');expect(wrapper.text()).toContain('No articles are available');
 });
 it('wrong API address/network error is visible and retry recovers',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(response([article])));
  const {wrapper}=await setup();await flushPromises();expect(wrapper.get('[role=alert]').text()).toContain('Cannot reach the API');
  await wrapper.get('main button').trigger('click');await flushPromises();expect(wrapper.text()).toContain('Published example');
 });
 it('rejects stale filter responses',async()=>{
  const first=deferred(),second=deferred();vi.stubGlobal('fetch',vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise));
  const {wrapper}=await setup();await wrapper.get('select').setValue('draft');second.resolve(response([]));await flushPromises();first.resolve(response([article]));await flushPromises();expect(wrapper.text()).toContain('No articles are available');
 });
 it('loads detail, refetches reused route and displays 404',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(response(article)).mockResolvedValueOnce(response({error:'Article not found'},404)));
  const {wrapper,router}=await setup('/articles/1');await flushPromises();expect(wrapper.get('main h1').text()).toBe(article.title);expect(wrapper.text()).toContain('Full article');await router.push('/articles/999');await flushPromises();expect(wrapper.get('[role=alert]').text()).toContain('Article not found');expect(wrapper.find('article').exists()).toBe(false);
 });
 it('submits login once, disables pending, updates nav and logs out',async()=>{
  const d=deferred();const fetch=vi.fn().mockReturnValue(d.promise);vi.stubGlobal('fetch',fetch);
  const {wrapper,auth,router}=await setup('/login');await wrapper.get('#email').setValue('nora@example.test');await wrapper.get('#password').setValue('SyntheticPassword123!');await wrapper.get('form').trigger('submit');await wrapper.get('form').trigger('submit');
  expect(fetch).toHaveBeenCalledTimes(1);expect(wrapper.get('form button').attributes('disabled')).toBeDefined();
  d.resolve(response({token:'server-token',user:{name:'Nora',role:'author'}}));await flushPromises();expect(router.currentRoute.value.path).toBe('/articles/new');expect(auth.token).toBe('server-token');expect(wrapper.text()).toContain('Sign out');
  await wrapper.get('nav button').trigger('click');await nextTick();expect(auth.token).toBe(null);expect(auth.user).toBe(null);expect(wrapper.text()).toContain('Sign in');
 });
 it('failed login shows safe error, retains entered email, resets pending',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response({error:'Invalid credentials'},401)));
  const {wrapper,auth}=await setup('/login');await wrapper.get('#email').setValue('nora@example.test');await wrapper.get('#password').setValue('bad');await wrapper.get('form').trigger('submit');await flushPromises();expect(wrapper.get('[role=alert]').text()).toContain('Sign in failed');expect(auth.token).toBe(null);expect(wrapper.get('#email').element.value).toBe('nora@example.test');expect(wrapper.get('form button').attributes('disabled')).toBeUndefined();
 });
 it('requires sign-in and useful local form values without a request',async()=>{
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const {wrapper,auth}=await setup('/articles/new');await wrapper.get('form').trigger('submit');expect(wrapper.get('[role=alert]').text()).toContain('must sign in');auth.token='token';await wrapper.get('form').trigger('submit');expect(wrapper.get('[role=alert]').text()).toContain('Title');expect(fetch).not.toHaveBeenCalled();
 });
 it('creates a draft with bearer and only allowed fields, then navigates to detail',async()=>{
  const d=deferred();const fetch=vi.fn().mockReturnValueOnce(d.promise).mockResolvedValueOnce(response({...article,id:9,status:'draft'}));vi.stubGlobal('fetch',fetch);
  const {wrapper,router}=await setup('/articles/new',true);await wrapper.get('#title').setValue('New draft');await wrapper.get('#body').setValue('Draft content');await wrapper.get('form').trigger('submit');await wrapper.get('form').trigger('submit');expect(fetch).toHaveBeenCalledTimes(1);expect(wrapper.get('form button').text()).toBe('Saving…');
  const [url,options]=fetch.mock.calls[0];expect(url).toBe('/api/v1/articles');expect(options.headers.get('Authorization')).toBe('Bearer verified-by-server');expect(options.headers.get('Content-Type')).toBe('application/json');expect(JSON.parse(options.body)).toEqual({title:'New draft',body:'Draft content',status:'draft'});
  d.resolve(response({...article,id:9,status:'draft'},201));await flushPromises();expect(router.currentRoute.value.path).toBe('/articles/9');expect(wrapper.text()).toContain('Status: draft');
 });
 for(const status of [400,401,403]) it(`create handles ${status} without claiming success`,async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response({error:{message:'Server validation problem'}},status)));
  const {wrapper,auth,router}=await setup('/articles/new',true);await wrapper.get('#title').setValue('Title');await wrapper.get('#body').setValue('Body');await wrapper.get('form').trigger('submit');await flushPromises();
  expect(router.currentRoute.value.path).toBe('/articles/new');expect(wrapper.get('#body').element.value).toBe('Body');expect(wrapper.get('[role=alert]').text()).toContain(status===401?'Sign in again':status===403?'does not have permission':'Server validation');expect(Boolean(auth.token)).toBe(status!==401);
 });
 it('every form control has a connected label and native semantics',async()=>{
  vi.stubGlobal('fetch',vi.fn());for(const route of ['/login','/articles/new']){const {wrapper}=await setup(route);for(const field of wrapper.findAll('input,textarea'))expect(wrapper.find(`label[for="${field.attributes('id')}"]`).exists()).toBe(true);expect(wrapper.get('form button').attributes('type')).toBe('submit');expect(wrapper.find('nav[aria-label]').exists()).toBe(true);}
 });
});
describe('HTTP helper',()=>{
 it('handles 204 without parsing JSON and HTML errors with fallback',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(response(null,204)).mockResolvedValueOnce(response('<h1>failed</h1>',500,'text/html')));
  expect(await apiRequest('/empty')).toBe(null);await expect(apiRequest('/bad')).rejects.toMatchObject({status:500,message:'Request failed with 500'});
 });
 it('surfaces malformed JSON',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{oops',{headers:{'Content-Type':'application/json'}})));await expect(apiRequest('/broken')).rejects.toThrow('invalid JSON');
 });
});
