function formatValidationErrors(errors = []) {
  // Ajv returns instance paths with a leading slash (e.g., "/title").
  // For public APIs, consider stripping it or mapping to user-facing field names.
  return errors.map((error) => ({
    path: error.instancePath || "/",
    message: error.message || "is invalid"
  }));
}
