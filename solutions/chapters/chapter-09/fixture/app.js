import Koa from 'koa';
import Router from '@koa/router';
import { bodyParser } from '@koa/bodyparser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const publicUser = ({ id, displayName, role }) => ({ id, displayName, name: displayName, role });
export function createApp({ secret = process.env.JWT_SECRET, tokenLifetime = '15m', seed = false } = {}) {
  if (typeof secret !== 'string' || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET must contain at least 32 bytes');
  const app = new Koa();
  const router = new Router({ prefix: '/api/v1' });
  const users = [];
  const articles = [];
  let nextUser = 1;
  let nextArticle = 1;
  async function addUser(email, password, displayName, role = 'author') {
    const user = { id: nextUser++, email, passwordHash: await bcrypt.hash(password, 12), displayName, role };
    users.push(user); return user;
  }
  function signToken(user) {
    return jwt.sign({ role: user.role }, secret, { algorithm: 'HS256', subject: String(user.id), issuer: 'articlehub', audience: 'articlehub-client', expiresIn: tokenLifetime });
  }
  function verifyToken(token) {
    try {
      const claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer: 'articlehub', audience: 'articlehub-client' });
      if (!Number.isInteger(claims.exp) || !/^\d+$/.test(claims.sub)) return null;
      // Current server-side role wins over possibly stale signed role claims.
      return users.find(u => String(u.id) === claims.sub) ?? null;
    } catch { return null; }
  }
  async function requireAuth(ctx, next) {
    const match = /^Bearer ([^\s]+)$/i.exec(ctx.get('Authorization'));
    const user = match && verifyToken(match[1]);
    if (!user) { ctx.status = 401; ctx.set('WWW-Authenticate', 'Bearer'); ctx.body = { error: 'Invalid, expired or missing token' }; return; }
    ctx.state.user = user; await next();
  }
  const fail = (ctx, status, error) => { ctx.status = status; ctx.body = { error }; };
  const canEdit = (u, a) => u.role === 'admin' || (u.role === 'author' && u.id === a.authorId);
  function articleInput(body) {
    if (!body || Array.isArray(body) || Object.keys(body).some(k => !['title','summary','body','status'].includes(k))) return null;
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 120) return null;
    if (![body.summary,body.body].some(s => typeof s === 'string' && s.trim())) return null;
    if (body.summary !== undefined && typeof body.summary !== 'string' || body.body !== undefined && typeof body.body !== 'string') return null;
    if (body.status !== undefined && !['draft','published'].includes(body.status)) return null;
    return { title: body.title.trim(), summary: body.summary ?? body.body.slice(0,160), body: body.body ?? body.summary, status: body.status ?? 'draft' };
  }
  app.use(async (ctx, next) => {
    try { await next(); } catch (err) { fail(ctx, err.status ?? 500, err.status && err.status < 500 ? err.message : 'Internal server error'); }
  });
  app.use(bodyParser({
    jsonLimit: '64kb',
    onError(err, ctx) {
      // Parser diagnostics can contain raw credentials; never expose them.
      const status = [400, 413].includes(err.status) ? err.status : 500;
      ctx.throw(status, status === 400 ? 'Malformed JSON' : status === 413 ? 'Request body too large' : 'Internal server error');
    }
  }));
  router.post('/auth/register', async ctx => {
    const b = ctx.request.body;
    if (!b || Object.keys(b).some(k => !['email','password','displayName'].includes(k)) || typeof b.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) || typeof b.password !== 'string' || b.password.length < 12 || Buffer.byteLength(b.password) > 72 || typeof b.displayName !== 'string' || !b.displayName.trim()) return fail(ctx,400,'Valid email, displayName and 12–72 byte password required');
    const email = b.email.toLowerCase().trim();
    if (users.some(u => u.email === email)) return fail(ctx,409,'Registration unavailable');
    const user = await addUser(email,b.password,b.displayName.trim());
    ctx.status = 201; ctx.body = publicUser(user);
  });
  router.post('/auth/login', async ctx => {
    const {email,password} = ctx.request.body ?? {};
    const user = typeof email === 'string' && users.find(u => u.email === email.toLowerCase().trim());
    if (!user || typeof password !== 'string' || !await bcrypt.compare(password,user.passwordHash)) return fail(ctx,401,'Invalid credentials');
    ctx.body = { token: signToken(user), user: publicUser(user) };
  });
  // Separate read-only resource for the Chapter 9 adaptation exercise.
  router.get('/events', ctx => { ctx.body = [{id:1,title:'Synthetic community workshop',description:'A fictional local API workshop.',date:'2027-01-15'}]; });
  router.get('/articles', ctx => {
    const user = verifyToken(ctx.get('Authorization').replace(/^Bearer /i,''));
    const status = ctx.query.status;
    if (status && !['draft','published'].includes(status)) return fail(ctx,400,'Invalid status');
    ctx.body = articles.filter(a => (a.status === 'published' || user && canEdit(user,a)) && (!status || a.status === status));
  });
  router.get('/articles/:id', ctx => {
    const a = articles.find(a => String(a.id) === ctx.params.id);
    if (!a) return fail(ctx,404,'Article not found');
    if (a.status !== 'published') {
      const user = verifyToken(ctx.get('Authorization').replace(/^Bearer /i,''));
      if (!user) return fail(ctx,401,'Sign in to view this draft');
      if (!canEdit(user,a)) return fail(ctx,403,'You are not allowed to view this draft');
    }
    ctx.body = a;
  });
  router.post('/articles', requireAuth, ctx => {
    if (!['author','admin'].includes(ctx.state.user.role)) return fail(ctx,403,'Author role required');
    const data = articleInput(ctx.request.body);
    if (!data) return fail(ctx,400,'Title and summary or body required; fields/status invalid');
    const article = { ...data, id: nextArticle++, authorId: ctx.state.user.id, createdAt: new Date().toISOString() };
    articles.push(article); ctx.status = 201; ctx.set('Location',`/api/v1/articles/${article.id}`); ctx.body = article;
  });
  router.put('/articles/:id', requireAuth, ctx => {
    const a = articles.find(a => String(a.id) === ctx.params.id);
    if (!a) return fail(ctx,404,'Article not found');
    if (!canEdit(ctx.state.user,a)) return fail(ctx,403,'You are not allowed to edit this article');
    const data = articleInput(ctx.request.body);
    if (!data) return fail(ctx,400,'Invalid article fields');
    Object.assign(a,data,{ updatedAt: new Date().toISOString() }); ctx.body = a;
  });
  router.delete('/articles/:id', requireAuth, ctx => {
    if (ctx.state.user.role !== 'admin') return fail(ctx,403,'Administrator role required');
    const index = articles.findIndex(a => String(a.id) === ctx.params.id);
    if (index < 0) return fail(ctx,404,'Article not found');
    articles.splice(index,1); ctx.status = 204;
  });
  router.get('/users', requireAuth, ctx => {
    if (ctx.state.user.role !== 'admin') return fail(ctx,403,'Administrator role required');
    ctx.body = users.map(publicUser);
  });
  app.use(router.routes()).use(router.allowedMethods());
  async function ready() {
    if (seed) {
      await addUser('nora@example.test','SyntheticPassword123!','Nora','author');
      await addUser('elliot@example.test','SyntheticPassword123!','Elliot','author');
      await addUser('admin@example.test','SyntheticPassword123!','Admin','admin');
      await addUser('reader@example.test','SyntheticPassword123!','Reader','reader');
      articles.push({ id: nextArticle++, authorId: 1, title: 'Synthetic article', summary: 'Local teaching fixture', body: 'No real personal data.', status: 'published', createdAt: new Date().toISOString() });
    }
  }
  return { app, ready: ready(), users, articles, signToken, verifyToken };
}
