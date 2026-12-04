import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseArticleListQuery as parse } from '../src/query.js';
test('query utility defaults, added filter, trimming and maximum',()=>{
 assert.equal(parse({limit:'10000'}).limit,100);assert.equal(parse().limit,20);
 assert.equal(parse({authorId:'2',search:'  API  '}).search,'API');assert.equal(parse({authorId:'2'}).authorId,2);
 for(const q of [{limit:'0'},{limit:'-1'},{limit:'1.5'},{limit:'abc'},{offset:'-1'},{offset:'no'},{sort:'title; DROP TABLE articles'},{sort:'toString'},{direction:'sideways'},{authorId:'0'},{search:'x'},{search:'x'.repeat(81)},{category:'../x'},{status:'draft'},{extra:'yes'},{limit:['1','2']}]) assert.throws(()=>parse(q),e=>e.status===400);
});
