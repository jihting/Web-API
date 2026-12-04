import Ajv from 'ajv';
import addFormats from 'ajv-formats';
const ajv = new Ajv({allErrors:true,strict:true,coerceTypes:false,removeAdditional:false,useDefaults:false});
addFormats(ajv);
export function publicError(ctx,status,code,message,details) {
  ctx.status=status;ctx.body={error:{code,message,...(details?{details}:{})}};
}
const messages={required:'is required',type:'has the wrong type',minLength:'is too short',maxLength:'is too long',enum:'is not an allowed value',additionalProperties:'is not allowed',format:'has an invalid format'};
export function formatValidationErrors(errors=[]) {
  return errors.map(error=>({path:error.instancePath || '/',message:messages[error.keyword]??'is invalid'}));
}
export function compile(schema){return ajv.compile(schema);}
export function validateBody(schema) {
  const validate=compile(schema);
  return async(ctx,next)=>{
    if(!validate(ctx.request.body)) return publicError(ctx,400,'VALIDATION_ERROR','Request body failed validation',formatValidationErrors(validate.errors));
    // Trim only explicitly selected text fields after type/schema validation. Never coerce types or trim passwords.
    const clean={...ctx.request.body};
    for(const key of ['title','body','authorName','displayName','commentText','name']) if(typeof clean[key]==='string') {
      clean[key]=clean[key].trim();
      if(!clean[key]) return publicError(ctx,400,'VALIDATION_ERROR','Text fields must not be blank',[{path:`/${key}`,message:'must not be blank'}]);
    }
    ctx.state.input=clean;await next();
  };
}
export async function validateArticleId(ctx,next) {
  const raw=ctx.params.articleId??ctx.params.id;
  if(!/^[1-9]\d*$/.test(raw??'')||!Number.isSafeInteger(Number(raw))) return publicError(ctx,400,'INVALID_ID','Article identifier must be a positive integer');
  ctx.state.id=Number(raw);await next();
}
export const sortFields=Object.freeze({createdAt:'created_at',title:'title',status:'status'});
export async function validateQuery(ctx,next) {
  const q=ctx.query;
  if(Object.keys(q).some(k=>!['status','sort','direction','limit','offset'].includes(k)) ||
    (q.status!==undefined&&!['draft','published'].includes(q.status)) ||
    !Object.hasOwn(sortFields,q.sort??'createdAt') || !['asc','desc'].includes(q.direction??'desc') ||
    !/^[1-9]\d*$/.test(q.limit??'10') || Number(q.limit??10)>50 ||
    !/^(0|[1-9]\d*)$/.test(q.offset??'0') || !Number.isSafeInteger(Number(q.offset??0)))
    return publicError(ctx,400,'INVALID_QUERY','Unsupported query parameters');
  ctx.state.query={status:q.status,sort:q.sort??'createdAt',sortColumn:sortFields[q.sort??'createdAt'],direction:q.direction??'desc',limit:Number(q.limit??10),offset:Number(q.offset??0)};
  await next();
}
