export const createArticleSchema = {
  type: "object",
  required: ["title", "body", "authorName", "status"],
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: 120 },
    body: { type: "string", minLength: 1, maxLength: 5000 },
    authorName: { type: "string", minLength: 1, maxLength: 80 },
    status: { type: "string", enum: ["draft", "published"] }
  }
};
