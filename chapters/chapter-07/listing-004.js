import Ajv from "ajv";

const ajv = new Ajv({ allErrors: true });

export function validateBody(schema) {
  const validate = ajv.compile(schema);

  return async function validationMiddleware(ctx, next) {
    const valid = validate(ctx.request.body);

    if (!valid) {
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
