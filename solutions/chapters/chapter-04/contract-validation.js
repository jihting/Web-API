import SwaggerParser from '@apidevtools/swagger-parser';

export async function validateContract(document) {
  // Swagger Parser checks OAS structure and references, but does not catch all
  // path-template/parameter mismatches in 3.1. Check this invariant explicitly.
  for (const [path, item] of Object.entries(document.paths)) {
    const placeholders = [...path.matchAll(/\{([^}]+)\}/g)].map(match => match[1]).sort();
    for (const [method, operation] of Object.entries(item)) {
      if (!['get','post','put','patch','delete','head','options','trace'].includes(method)) continue;
      const merged = new Map();
      for (const parameter of [...(item.parameters ?? []), ...(operation.parameters ?? [])]) {
        if (parameter.$ref) throw new Error('This bounded validator expects inline parameters');
        merged.set(parameter.in + ':' + parameter.name, parameter);
      }
      const pathParameters = [...merged.values()].filter(parameter => parameter.in === 'path');
      const actual = pathParameters.map(parameter => parameter.name).sort();
      if (JSON.stringify(actual) !== JSON.stringify(placeholders) ||
          pathParameters.some(parameter => parameter.required !== true)) {
        throw new Error(`Path parameters do not match template: ${method.toUpperCase()} ${path}`);
      }
    }
  }
  return SwaggerParser.validate(structuredClone(document));
}
