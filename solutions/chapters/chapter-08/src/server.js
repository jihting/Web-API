import { createApp } from './app.js';
const {app,ready} = createApp({seed:true});
await ready;
app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => console.log('Synthetic ArticleHub API: http://127.0.0.1:' + (process.env.PORT ?? 3000) + '/api/v1'));
