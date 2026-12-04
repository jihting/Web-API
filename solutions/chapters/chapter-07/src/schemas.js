export const createArticleSchema = {
  type:'object', required:['title','body','authorName','status'], additionalProperties:false,
  properties:{ title:{type:'string',minLength:1,maxLength:120}, body:{type:'string',minLength:1,maxLength:5000},
    authorName:{type:'string',minLength:1,maxLength:80},status:{type:'string',enum:['draft','published']} }
};
// Copy/Run's original contract stays available; Modify is a distinct extended schema.
export const categoryArticleSchema = {
  ...createArticleSchema,required:[...createArticleSchema.required,'category'],
  properties:{...createArticleSchema.properties,category:{type:'string',enum:['news','opinion','tutorial']}}
};
// PUT is a complete replacement, not a partial PATCH.
export const updateArticleSchema = categoryArticleSchema;
export const registrationInputSchema = {
  type:'object',required:['name','email','password'],additionalProperties:false,
  properties:{name:{type:'string',minLength:1,maxLength:80},email:{type:'string',minLength:3,maxLength:254,format:'email'},password:{type:'string',minLength:12,maxLength:128}}
};
export const commentInputSchema = {
  type:'object',required:['displayName','commentText'],additionalProperties:false,
  properties:{displayName:{type:'string',minLength:1,maxLength:80},commentText:{type:'string',minLength:1,maxLength:2000}}
};
