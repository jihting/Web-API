// Optional real-Chromium smoke; no external account, network service or static signing key.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {chromium} from 'playwright-core';
import {createServer,preview} from 'vite';
import {createApp} from '../fixture/app.js';
const fixture=createApp({secret:randomBytes(48).toString('hex'),seed:true});
await fixture.ready;
const api=fixture.app.listen(0,'127.0.0.1');await new Promise(r=>api.once('listening',r));
let vite,browser;
try{
 if(process.env.SMOKE_PRODUCTION==='1'){
  const built=await preview({preview:{host:'127.0.0.1',port:0,proxy:{'/api':`http://127.0.0.1:${api.address().port}`}}});
  vite={httpServer:built.httpServer,close:()=>new Promise(r=>built.httpServer.close(r))};
 }else{vite=await createServer({server:{host:'127.0.0.1',port:0,proxy:{'/api':`http://127.0.0.1:${api.address().port}`}}});await vite.listen();}
 const url=`http://127.0.0.1:${vite.httpServer.address().port}`;
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/articles');await page.getByRole('link',{name:'Synthetic article',exact:true}).waitFor();
 await page.getByRole('link',{name:'Synthetic article',exact:true}).click();await page.getByRole('heading',{name:'Synthetic article',exact:true}).waitFor();
 await page.getByRole('link',{name:'Sign in',exact:true}).click();
 await page.getByLabel('Email address').fill('nora@example.test');await page.getByLabel('Password',{exact:true}).fill('SyntheticPassword123!');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByRole('heading',{name:'Create article'}).waitFor();
 await page.getByLabel('Title',{exact:true}).fill('Browser-created synthetic draft');await page.getByLabel('Body',{exact:true}).fill('Complete browser workflow');await page.getByRole('button',{name:'Save draft'}).click();
 await page.getByRole('heading',{name:'Browser-created synthetic draft'}).waitFor();assert.match(await page.locator('main').innerText(),/Status: draft/);
 await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('alert').waitFor();assert.match(await page.getByRole('alert').innerText(),/Sign in/);
 // Reload loses memory-only state; direct detail URL exercises history fallback.
 await page.reload();await page.getByRole('alert').waitFor();
 await page.goto(url+'/articles/999');await page.getByRole('alert').waitFor();assert.match(await page.getByRole('alert').innerText(),/not found/);
 await page.route('**/api/v1/articles?*',route=>route.abort());await page.goto(url+'/articles');await page.getByRole('alert').waitFor();assert.match(await page.getByRole('alert').innerText(),/Cannot reach/);
 await page.unroute('**/api/v1/articles?*');await page.getByRole('button',{name:'Retry'}).click();await page.getByRole('link',{name:'Synthetic article',exact:true}).waitFor();
 await page.getByLabel('Status filter').selectOption('draft');await page.getByText('No articles are available yet.').waitFor();
 await page.getByRole('link',{name:'Events exercise'}).click();await page.getByRole('heading',{name:'Synthetic community workshop'}).waitFor();
 assert.deepEqual(errors,[]);console.log('PASS real Chromium: list/detail/login/create/draft/logout/reload/404/network error/retry/empty; no page errors');
}finally{await browser?.close();await vite?.close();await new Promise(r=>api.close(r));}
