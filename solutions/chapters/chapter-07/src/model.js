// Explicit in-memory boundary fixture: Chapter 7 teaches validation, not SQL persistence.
// SQL/mysql2 persistence is implemented and tested independently in Chapter 6.
export function createMemoryModel() {
 const rows=new Map();let nextId=1;
 return {
  async create(input){const row={...input,id:nextId++,createdAt:new Date().toISOString()};rows.set(row.id,row);return structuredClone(row);},
  async findById(id){return structuredClone(rows.get(id)??null);},
  async update(id,input){if(!rows.has(id)) return null;const row={...input,id,createdAt:rows.get(id).createdAt};rows.set(id,row);return structuredClone(row);},
  async delete(id){return rows.delete(id);},
  async findAll({status,sort='createdAt',direction='desc',limit=10,offset=0}={}){
   return structuredClone([...rows.values()].filter(r=>status===undefined||r.status===status).sort((a,b)=>{
    const comparison=a[sort].localeCompare(b[sort])||a.id-b.id;return direction==='asc'?comparison:-comparison;
   }).slice(offset,offset+limit));
  }
 };
}
