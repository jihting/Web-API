import { getAllBooks, findBookById } from '../models/bookModel.js';
export async function listBooks(ctx) { ctx.status = 200; ctx.body = await getAllBooks(); }
export async function getBook(ctx) { const book = await findBookById(ctx.state.id); ctx.status = book ? 200 : 404; ctx.body = book ?? { error: 'Book not found' }; }
