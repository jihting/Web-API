import { createInterface } from 'node:readline';
export function analyse(entries) {
 const statuses={};let total=0;for(const e of entries){statuses[e.status]=(statuses[e.status]??0)+1;total+=e.durationMs;}
 return {count:entries.length,statuses,averageDurationMs:entries.length?total/entries.length:0};
}
if(process.argv[1]===new URL(import.meta.url).pathname){const entries=[];for await(const line of createInterface({input:process.stdin})){if(line.trim())entries.push(JSON.parse(line));}console.log(JSON.stringify(analyse(entries)));}
