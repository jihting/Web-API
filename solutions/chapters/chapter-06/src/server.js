import {createPool} from './db.js';
import {createArticleModel} from './model.js';
import {createApp} from './app.js';
const pool=createPool();
const server=createApp(createArticleModel(pool)).listen(Number(process.env.PORT??3000),'127.0.0.1',()=>console.log(JSON.stringify({port:server.address().port})));
for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>server.close(async()=>{await pool.end();}));
