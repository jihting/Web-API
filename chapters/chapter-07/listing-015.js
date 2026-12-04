export const registrationInputSchema = {
  type: "object",
  required: ["name", "email", "password"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1, maxLength: 80 },
    email: { type: "string", minLength: 3, maxLength: 254, format: "email" },
    password: { type: "string", minLength: 12, maxLength: 128 }
  }
};
