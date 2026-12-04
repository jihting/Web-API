const books = [{ id: 1, title: 'A Small Book', author: 'Example Author' }];
export async function getAllBooks() { return structuredClone(books); }
export async function findBookById(id) { return structuredClone(books.find(book => book.id === id) ?? null); }
