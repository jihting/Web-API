import mysql from 'mysql2/promise';
export function createPool(env = process.env) {
  for (const name of ['DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME']) if (!env[name]) throw new Error(`Missing ${name}`);
  return mysql.createPool({host:env.DB_HOST,port:Number(env.DB_PORT),user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,connectionLimit:4,waitForConnections:true});
}
