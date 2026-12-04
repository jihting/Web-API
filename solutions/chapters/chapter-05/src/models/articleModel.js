export function createMemoryModel(seed = [
  { id: 1, title: 'How APIs Connect Modern Software', summary: 'Clients and servers', author: 'Nora Ahmed' },
  { id: 2, title: 'HTTP Is More Than Transport', summary: 'Methods and statuses', author: 'Elliot Smith' }
]) {
  const rows = new Map(seed.map(row => [row.id, structuredClone(row)]));
  let nextId = Math.max(0, ...rows.keys()) + 1;
  return {
    async findAll() { return structuredClone([...rows.values()]); },
    async findById(id) { return structuredClone(rows.get(id) ?? null); },
    async create(input) { const row = { ...input, id: nextId++ }; rows.set(row.id, row); return structuredClone(row); },
    async update(id, input) { if (!rows.has(id)) return null; const row = { ...input, id }; rows.set(id, row); return structuredClone(row); },
    async delete(id) { return rows.delete(id); }
  };
}
