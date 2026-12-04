import mysql from 'mysql2/promise';
import {readFileSync} from 'node:fs';
import {createPublicKey} from 'node:crypto';

export function createPool(env = process.env) {
  for (const name of ['DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME']) if (!env[name]) throw new Error(`Missing ${name}`);
  // This chapter's non-TLS route is local only. Use verified TLS for remote databases.
  if (!['127.0.0.1','localhost','::1'].includes(env.DB_HOST)) throw new Error('Chapter 6 requires a loopback DB_HOST');
  const port = Number(env.DB_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DB_PORT');
  let serverPublicKey;
  if (env.DB_SERVER_PUBLIC_KEY) {
    serverPublicKey = readFileSync(env.DB_SERVER_PUBLIC_KEY);
    if (createPublicKey(serverPublicKey).asymmetricKeyType !== 'rsa') throw new Error('DB_SERVER_PUBLIC_KEY must contain an RSA public key');
  }
  // Without a trusted key, cold full authentication fails closed in mysql2.
  // Never enable allowPublicKeyRetrieval or downgrade the server's auth plugin.
  return mysql.createPool({host:env.DB_HOST,port,user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,serverPublicKey,allowPublicKeyRetrieval:false,connectionLimit:4,waitForConnections:true});
}
