import { parseArticleListQuery } from '../src/query.js';
for(const q of [{sort:'title',direction:'asc',limit:'10'}, {sort:'unsafe SQL here',direction:'sideways',limit:'9999'}, {search:'  API security  '}, {authorId:'1',category:'security'}]) {
 try {console.log(JSON.stringify({input:q,output:parseArticleListQuery(q)}));} catch(e) {console.log(JSON.stringify({input:q,error:e.message,status:e.status}));}
}
