export function validateBody(schema) {
  const validate = ajv.compile(schema);

  return async (ctx, next) => {
    if (!validate(ctx.request.body)) {
      ctx.status = 400;
      ctx.body = {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request body failed validation",
          details: formatValidationErrors(validate.errors)
        }
      };
      return;
    }

    await next();
  };
}
