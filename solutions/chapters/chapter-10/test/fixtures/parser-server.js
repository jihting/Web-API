import { fixture } from '../helpers.js';
const cleanup=[];
const f=await fixture({after:fn=>cleanup.push(fn)});
process.send({origin:f.origin,secret:f.secret});
let stopping=false;
process.on('SIGTERM',async()=>{if(stopping)return;stopping=true;for(const fn of cleanup)await fn();process.disconnect();});
