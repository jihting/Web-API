import { readFile } from 'node:fs/promises';
import { validateContract } from './contract-validation.js';

for (const name of ['articlehub.openapi.json', 'community-events.openapi.json']) {
  const document = JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
  await validateContract(document);
  console.log(`Valid OpenAPI 3.1 contract: ${name}`);
}
