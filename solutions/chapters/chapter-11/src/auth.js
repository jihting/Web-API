import { createHmac, timingSafeEqual } from 'node:crypto';
export function createToken(id, secret, expires = Math.floor(Date.now()/1000)+3600) {
  const head = Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const body = Buffer.from(JSON.stringify({sub:String(id),exp:expires})).toString('base64url');
  const signature = createHmac('sha256',secret).update(head+'.'+body).digest('base64url');
  return head+'.'+body+'.'+signature;
}
export function authenticate(header, secret, db) {
  if (!header) return undefined;
  try {
    const [head,body,sig,...extra] = header.replace(/^Bearer /,'').split('.');
    if (!header.startsWith('Bearer ') || extra.length || JSON.parse(Buffer.from(head,'base64url')).alg !== 'HS256') throw Error();
    const expected = createHmac('sha256',secret).update(head+'.'+body).digest();
    const actual = Buffer.from(sig,'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual,expected)) throw Error();
    const claims = JSON.parse(Buffer.from(body,'base64url'));
    if (!Number.isFinite(claims.exp) || claims.exp <= Date.now()/1000 || !/^[1-9]\d*$/.test(claims.sub)) throw Error();
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(Number(claims.sub));
    if (!user) throw Error();
    return user;
  } catch { throw Object.assign(new Error('Invalid or expired token'),{status:401,code:'UNAUTHENTICATED'}); }
}
