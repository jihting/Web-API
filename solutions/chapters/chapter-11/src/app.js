import Koa from 'koa';
import Busboy from 'busboy';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArticleListQuery } from './query.js';
import { authenticate } from './auth.js';
export const MAX_FILE = 65536;
const base='/api/v1';
function fail(status,message,code) { throw Object.assign(new Error(message),{status,code:code??({400:'VALIDATION_ERROR',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',413:'PAYLOAD_TOO_LARGE',415:'UNSUPPORTED_MEDIA_TYPE'}[status])}); }
async function jsonBody(ctx) {
  if (!ctx.is('application/json')) fail(415,'Expected application/json');
  const chunks=[];let bytes=0;
  for await (const chunk of ctx.req) {
    bytes+=chunk.length; if (bytes>150000) fail(413,'Body too large');
    chunks.push(chunk);
  }
  // Decode once: a transport chunk may end halfway through a UTF-8 character.
  const body=Buffer.concat(chunks,bytes).toString('utf8');
  try { const value=JSON.parse(body); if (!value || Array.isArray(value) || typeof value!=='object') throw Error(); return value; }
  catch { fail(400,'Malformed JSON object'); }
}
function fields(body,allowed) { if(Object.keys(body).some(k=>!allowed.includes(k))) fail(400,'Unexpected field'); }
function text(s,min,max) { return typeof s==='string' && s.trim().length>=min && s.length<=max; }
async function multipart(ctx) {
  if (!ctx.is('multipart/form-data')) fail(415,'Expected multipart/form-data');
  return new Promise((resolve,reject)=>{
    let parser; try { parser=Busboy({headers:ctx.req.headers,limits:{fileSize:MAX_FILE+1,files:1,fields:1,fieldSize:500,parts:3}}); } catch { reject(Object.assign(Error('Invalid multipart'),{status:400})); return; }
    let file,altText='',failure;
    const invalid=(status,message)=>{ failure??=Object.assign(Error(message),{status}); };
    const malformed=()=>{invalid(400,'Malformed multipart');parser.destroy();};
    const cleanupRequest=()=>{
      ctx.req.off('aborted',malformed);ctx.req.off('error',malformed);ctx.req.off('close',requestClosed);
    };
    const requestClosed=()=>{if(!ctx.req.complete) malformed();cleanupRequest();};
    ctx.req.once('aborted',malformed);ctx.req.on('error',malformed);ctx.req.once('close',requestClosed);
    parser.on('file',(name,stream,info)=>{
      const chunks=[]; if(name!=='file') invalid(400,'Expected file field');
      // Busboy can emit the same truncation error on BOTH the file and parser.
      stream.on('error',malformed);
      stream.on('data',chunk=>chunks.push(chunk)); stream.on('limit',()=>invalid(413,'File too large'));
      stream.on('end',()=>{file={...info,bytes:Buffer.concat(chunks)};});
    });
    parser.on('field',(name,value,info)=>{if(name!=='altText'||info.valueTruncated) invalid(400,'Invalid altText'); else altText=value;});
    parser.on('filesLimit',()=>invalid(400,'Only one file allowed'));
    parser.on('fieldsLimit',()=>invalid(400,'Too many fields'));
    parser.on('partsLimit',()=>invalid(400,'Too many parts'));
    parser.on('error',malformed);
    parser.on('close',()=>{
      if(!parser.writableFinished) invalid(400,'Malformed multipart');
      ctx.req.unpipe(parser);
      // Drain a still-connected rejected request; never destroy its response socket.
      if(!ctx.req.destroyed) ctx.req.resume();
      // On abort, retain the error listener until request close (error follows aborted).
      if(ctx.req.complete || ctx.req.closed) cleanupRequest();
      failure?reject(failure):resolve({file,altText});
    });
    ctx.req.pipe(parser);
  });
}
export function createApp({db,storage,secret}) {
  if (!secret || secret.length<32) throw Error('Signing secret must have at least 32 characters');
  const app=new Koa();
  app.use(async(ctx,next)=>{
    ctx.set('X-Content-Type-Options','nosniff'); ctx.set('Cache-Control','private, no-store');
    try { await next(); } catch(e) {ctx.status=e.status??500;ctx.body={error:{code:e.code??({400:'VALIDATION_ERROR',413:'PAYLOAD_TOO_LARGE'}[e.status]??'INTERNAL_ERROR'),message:e.status?e.message:'Internal error'}};}
  });
  app.use(async ctx=>{
    const user=authenticate(ctx.get('Authorization'),secret,db);
    const requireUser=()=>{if(!user) fail(401,'Authentication required');};
    const editor=()=>{requireUser(); if(user.role!=='editor') fail(403,'Editor required');};
    const article=(id)=>{const a=db.prepare('SELECT * FROM articles WHERE id=?').get(id);if(!a || (a.status!=='published' && (!user || a.author_id!==user.id))) fail(404,'Article not found');return a;};
    const links=a=>({self:`${base}/articles/${a.id}`,comments:`${base}/articles/${a.id}/comments`,author:`${base}/authors/${a.author_id}`,categories:`${base}/articles/${a.id}/categories`,...(user && (user.id===a.author_id||user.role==='editor')?{coverImage:`${base}/articles/${a.id}/cover-image`}:{})});
    const representation=a=>({id:a.id,title:a.title,body:a.body,status:a.status,createdAt:a.created_at,author:{...db.prepare('SELECT id,name FROM users WHERE id=?').get(a.author_id),links:{self:`${base}/authors/${a.author_id}`,articles:`${base}/articles?authorId=${a.author_id}`}},categories:db.prepare('SELECT c.* FROM categories c JOIN article_categories ac ON ac.category_id=c.id WHERE ac.article_id=? ORDER BY c.id').all(a.id),links:links(a)});
    const commentQuery=query=>{if(Object.keys(query).some(k=>!['limit','offset'].includes(k)))fail(400,'Comments accept only limit and offset');return parseArticleListQuery(query);};
    const paginate=(rows,q,alreadyPaged=false)=>{
      const data=alreadyPaged?rows.slice(0,q.limit):rows.slice(q.offset,q.offset+q.limit);
      const hasNext=alreadyPaged?rows.length>q.limit:q.offset+q.limit<rows.length;
      const url=new URL(ctx.url,'http://local');
      const href=offset=>{url.searchParams.set('limit',String(q.limit));url.searchParams.set('offset',String(offset));return url.pathname+url.search;};
      return {data,page:{limit:q.limit,offset:q.offset,count:data.length},links:{self:href(q.offset),...(hasNext?{next:href(q.offset+q.limit)}:{}),...(q.offset>0?{prev:href(Math.max(0,q.offset-q.limit))}:{})}};
    };
    if(ctx.path===base+'/categories' && ctx.method==='GET') {ctx.body={data:db.prepare('SELECT * FROM categories ORDER BY id').all()};return;}
    const author=ctx.path.match(/^\/api\/v1\/authors\/(\d+)$/);
    if(author && ctx.method==='GET'){const a=db.prepare('SELECT id,name FROM users WHERE id=?').get(Number(author[1]));if(!a)fail(404,'Author not found');ctx.body={data:a};return;}
    if(ctx.path===base+'/articles' && ctx.method==='GET') {
      const q=parseArticleListQuery(ctx.query);
      const where=["a.status='published'"]; const values=[];
      if(q.authorId) {where.push('a.author_id=?');values.push(q.authorId);}
      if(q.category) {where.push('EXISTS(SELECT 1 FROM article_categories ac JOIN categories c ON ac.category_id=c.id WHERE ac.article_id=a.id AND c.slug=?)');values.push(q.category);}
      if(q.search) {where.push('(instr(lower(a.title),lower(?))>0 OR instr(lower(a.body),lower(?))>0)');values.push(q.search,q.search);}
      const column={title:'a.title',createdAt:'a.created_at'}[q.sort];
      const rows=db.prepare(`SELECT a.* FROM articles a WHERE ${where.join(' AND ')} ORDER BY ${column} ${q.direction.toUpperCase()},a.id ASC LIMIT ? OFFSET ?`).all(...values,q.limit+1,q.offset);
      ctx.body=paginate(rows.map(representation),q,true);return;
    }
    if(ctx.path===base+'/articles' && ctx.method==='POST') {
      editor(); const b=await jsonBody(ctx);fields(b,['title','body','status','categoryIds']);
      if(!text(b.title,1,200)||!text(b.body,1,100000)||!['draft','published','archived'].includes(b.status)) fail(400,'Invalid article fields');
      const ids=b.categoryIds??[];
      if(!Array.isArray(ids)||ids.length>10||new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||!db.prepare('SELECT id FROM categories WHERE id=?').get(id))) fail(400,'Invalid categoryIds');
      db.exec('BEGIN');let id;
      try {id=Number(db.prepare('INSERT INTO articles(title,body,status,author_id,created_at) VALUES(?,?,?,?,?)').run(b.title,b.body,b.status,user.id,new Date().toISOString()).lastInsertRowid);for(const c of ids) db.prepare('INSERT INTO article_categories VALUES(?,?)').run(id,c);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      const a=db.prepare('SELECT * FROM articles WHERE id=?').get(id);ctx.status=201;ctx.set('Location',`${base}/articles/${id}`);ctx.body={data:representation(a)};return;
    }
    const item=ctx.path.match(/^\/api\/v1\/articles\/(\d+)(?:\/(comments|categories|cover-image))?$/);
    if(item) {
      const id=Number(item[1]); const a=article(id);const sub=item[2];
      if(!sub && ctx.method==='GET') {
        const data=representation(a); const etag='"'+createHash('sha256').update(JSON.stringify(data)).digest('hex')+'"';
        ctx.set('ETag',etag);if(!user && a.status==='published') ctx.set('Cache-Control','public, max-age=0, must-revalidate');
        if(ctx.get('If-None-Match').split(/,\s*/).some(t=>t==='*'||t.replace(/^W\//,'')===etag)){ctx.status=304;return;}
        ctx.body={data,links:data.links};return;
      }
      if(sub==='categories' && ctx.method==='GET'){ctx.body={data:representation(a).categories};return;}
      if(sub==='comments' && ctx.method==='GET') {
        const q=commentQuery(ctx.query);const rows=db.prepare("SELECT id,body,author_id FROM comments WHERE article_id=? AND status='approved' ORDER BY id LIMIT ? OFFSET ?").all(id,q.limit+1,q.offset).map(c=>({id:c.id,body:c.body,author:{id:c.author_id},links:{self:`${base}/comments/${c.id}`}}));ctx.body=paginate(rows,q,true);return;
      }
      if(sub==='comments' && ctx.method==='POST') {
        requireUser();const b=await jsonBody(ctx);fields(b,['body']);if(!text(b.body,1,2000))fail(400,'Comment must contain 1–2000 characters');
        const cid=Number(db.prepare('INSERT INTO comments(article_id,author_id,body) VALUES(?,?,?)').run(id,user.id,b.body).lastInsertRowid);
        ctx.status=201;ctx.set('Location',`${base}/comments/${cid}`);ctx.body={data:{id:cid,body:b.body,author:{id:user.id},links:{self:`${base}/comments/${cid}`}}};return;
      }
      if(sub==='cover-image' && ctx.method==='POST') {
        requireUser();if(user.role!=='editor'&&user.id!==a.author_id)fail(403,'Owner or editor required');
        const {file,altText}=await multipart(ctx);
        if(!file?.bytes.length)fail(400,'File is required');
        if(file.bytes.length>MAX_FILE)fail(413,'File too large');
        // PNG only: signature + IHDR + terminal IEND checks. Not a malware scanner or full image decoder.
        const b=file.bytes;
        if(file.mimeType!=='image/png'||!file.filename.toLowerCase().endsWith('.png')||b.length<45||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||b.toString('ascii',12,16)!=='IHDR'||b.toString('ascii',b.length-8,b.length-4)!=='IEND')fail(415,'Only structurally recognisable PNG files accepted');
        const storageKey=randomUUID()+'.png';const filename=file.filename.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
        await mkdir(storage,{recursive:true});await writeFile(join(storage,storageKey),b,{flag:'wx',mode:0o600});
        let fid;db.exec('BEGIN');try{db.prepare("UPDATE files SET status='replaced' WHERE article_id=? AND status='active'").run(id);fid=Number(db.prepare('INSERT INTO files(article_id,uploaded_by,filename,storage_key,mime_type,size_bytes,checksum,alt_text) VALUES(?,?,?,?,?,?,?,?)').run(id,user.id,filename,storageKey,'image/png',b.length,createHash('sha256').update(b).digest('hex'),altText).lastInsertRowid);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');await unlink(join(storage,storageKey));throw e;}
        ctx.status=201;ctx.body={data:{id:fid,articleId:id,filename,mimeType:'image/png',sizeBytes:b.length,altText,links:{download:`${base}/files/${fid}`,article:`${base}/articles/${id}`}}};return;
      }
    }
    if(ctx.path===base+'/comments' && ctx.method==='GET') {
      editor();const status=ctx.query.status??'pending';if(!['approved','pending','archived'].includes(status))fail(400,'Invalid moderation status');
      const q=commentQuery(Object.fromEntries(Object.entries(ctx.query).filter(([k])=>k!=='status')));
      ctx.body=paginate(db.prepare("SELECT c.* FROM comments c JOIN articles a ON a.id=c.article_id WHERE c.status=? AND (a.status='published' OR a.author_id=?) ORDER BY c.id LIMIT ? OFFSET ?").all(status,user.id,q.limit+1,q.offset),q,true);return;
    }
    const comment=ctx.path.match(/^\/api\/v1\/comments\/(\d+)$/);
    if(comment) {
      const c=db.prepare('SELECT * FROM comments WHERE id=?').get(Number(comment[1]));if(!c)fail(404,'Comment not found');article(c.article_id);
      if(ctx.method==='GET'){if(c.status!=='approved' && user?.role!=='editor')fail(404,'Comment not found');ctx.body={data:c};return;}
      if(ctx.method==='DELETE'||ctx.method==='PATCH') {
        requireUser();if(user.role!=='editor'&&user.id!==c.author_id)fail(403,'Comment owner or editor required');
        if(ctx.method==='DELETE'){db.prepare("UPDATE comments SET status='archived',deleted_at=?,deleted_by=? WHERE id=?").run(new Date().toISOString(),user.id,c.id);ctx.status=204;return;}
        if(user.role!=='editor')fail(403,'Editor required');const b=await jsonBody(ctx);fields(b,['status']);if(!['approved','pending','archived'].includes(b.status))fail(400,'Invalid status');db.prepare('UPDATE comments SET status=? WHERE id=?').run(b.status,c.id);ctx.body={data:db.prepare('SELECT * FROM comments WHERE id=?').get(c.id)};return;
      }
    }
    const file=ctx.path.match(/^\/api\/v1\/files\/(\d+)$/);
    if(file && ctx.method==='GET') {
      const f=db.prepare("SELECT * FROM files WHERE id=? AND status='active'").get(Number(file[1]));if(!f)fail(404,'File not found');article(f.article_id);
      ctx.type=f.mime_type;ctx.set('Content-Disposition','attachment; filename="'+f.filename+'"');ctx.body=await readFile(join(storage,f.storage_key));return;
    }
    fail(404,'Route not found');
  });
  return app;
}
