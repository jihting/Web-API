export function config(env=process.env) {
 const integer=(name,defaultValue,min,max)=>{const v=env[name]??String(defaultValue);if(!/^\d+$/.test(v)||Number(v)<min||Number(v)>max)throw Error('Invalid '+name);return Number(v);};
 const mode=env.NODE_ENV??'development';if(!['development','test','production'].includes(mode))throw Error('Invalid NODE_ENV');
 if(mode==='production' && (!env.API_SECRET || env.API_SECRET.length<32))throw Error('Production API_SECRET must have at least 32 characters');
 return {mode,port:integer('PORT',3000,0,65535),maxRequests:integer('RATE_LIMIT',3,1,100000),windowMs:integer('RATE_WINDOW_MS',10000,1,3600000),maxKeys:integer('RATE_MAX_KEYS',1000,1,100000),secret:env.API_SECRET??'local-demo-only-not-a-production-secret'};
}
