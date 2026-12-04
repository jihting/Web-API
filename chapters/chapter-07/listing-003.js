import Ajv from "ajv";

const ajv = new Ajv({ allErrors: true });
const validateCreateArticle = ajv.compile(createArticleSchema);

const isValid = validateCreateArticle(ctx.request.body);

if (!isValid) {
  ctx.status = 400;
  ctx.body = {
    error: {
      code: "VALIDATION_ERROR",
      message: "Request body failed validation",
      details: validateCreateArticle.errors
    }
  };
}
