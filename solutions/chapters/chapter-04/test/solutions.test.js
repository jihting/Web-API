import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateContract } from '../contract-validation.js';
import Ajv2020 from 'ajv/dist/2020.js';

const names = ['articlehub.openapi.json', 'community-events.openapi.json'];
const documents = await Promise.all(names.map(async name => JSON.parse(
  await readFile(new URL('../' + name, import.meta.url), 'utf8'))));
// JSON Schema 2020-12 (the OpenAPI 3.1 schema basis). Components are retained
// for local $ref resolution; OpenAPI metadata is not itself a data schema.
function validator(doc, schema) {
  return new Ajv2020({strict: false, allErrors: true}).compile({
    components: doc.components, ...schema
  });
}
for (const [index, doc] of documents.entries()) {
  test(`${names[index]}: full OpenAPI/reference validation`, async () => {
    const parsed = await validateContract(structuredClone(doc));
    assert.equal(parsed.openapi, '3.1.0');
  });
  test(`${names[index]}: every request/response example matches its schema`, () => {
    let examples = 0;
    for (const path of Object.values(doc.paths)) for (const operation of Object.values(path)) {
      const bodies = [operation.requestBody, ...Object.values(operation.responses)].filter(Boolean);
      for (const body of bodies) for (const media of Object.values(body.content ?? {})) {
        assert.ok('example' in media, 'Each documented body includes an example');
        const valid = validator(doc, media.schema);
        assert.equal(valid(media.example), true, JSON.stringify(valid.errors));
        examples++;
      }
    }
    assert.ok(examples >= 9);
  });
  test(`${names[index]}: input/output separation, required fields, types and extra fields`, () => {
    for (const [path, item] of Object.entries(doc.paths).filter(([,x]) => x.post)) {
      const input = item.post.requestBody.content['application/json'];
      const output = item.post.responses['201'].content['application/json'];
      const acceptsInput = validator(doc, input.schema);
      const acceptsOutput = validator(doc, output.schema);
      assert.equal(acceptsInput(input.example), true);
      assert.equal(acceptsInput(output.example), false, 'Clients cannot choose generated id');
      assert.equal(acceptsOutput(input.example), false, 'Responses require generated id');
      for (const field of Object.keys(input.example)) {
        const missing = {...input.example}; delete missing[field];
        assert.equal(acceptsInput(missing), false, `${path}: missing ${field}`);
        assert.equal(acceptsInput({...input.example, [field]: null}), false);
        assert.equal(acceptsInput({...input.example, [field]: typeof input.example[field] === 'number' ? '2' : 2}), false);
        if (typeof input.example[field] === 'string') {
          assert.equal(acceptsInput({...input.example, [field]: ''}), false);
        }
      }
      assert.equal(acceptsInput({...input.example, unexpected: true}), false);
      assert.equal(acceptsOutput({...output.example, id: 0}), false);
      assert.equal(acceptsOutput({...output.example, id: '1'}), false);
      assert.equal(acceptsOutput({...output.example, id: 1.5}), false);
      assert.equal(item.post.responses['201'].headers.Location.example, path + '/1');
    }
  });
  test(`${names[index]}: optional limit integer boundaries, required path id and failure bodies`, () => {
    for (const [path, item] of Object.entries(doc.paths)) {
      const operation = item.get;
      const parameter = operation.parameters[0];
      const valid = validator(doc, parameter.schema);
      if (!path.includes('{')) {
        assert.equal(parameter.name, 'limit'); assert.equal(parameter.in, 'query');
        assert.equal(parameter.required, false);
        assert.equal(valid(1), true); assert.equal(valid(50), true);
        for (const value of [0,51,-1,1.5,'10',null]) assert.equal(valid(value), false);
        assert.ok(!operation.requestBody);
      } else {
        assert.equal(parameter.name, 'id'); assert.equal(parameter.in, 'path');
        assert.equal(parameter.required, true); assert.equal(valid(1), true);
        for (const value of [0,-1,1.5,'1',null]) assert.equal(valid(value), false);
        assert.ok(operation.responses['404']);
      }
      assert.ok(operation.responses['400']);
      const error = validator(doc, operation.responses['400'].content['application/json'].schema);
      assert.equal(error({error:'informal error'}), false);
      assert.equal(error({error:{code:'INVALID',message:'Bad input'}}), false);
    }
  });
  test(`${names[index]}: documented public reads and protected writes are explicit`, () => {
    for (const item of Object.values(doc.paths)) {
      assert.deepEqual(item.get.security, []);
      if (item.post) {
        assert.deepEqual(item.post.security, [{bearerAuth:[]}]);
        assert.equal(item.post.requestBody.required, true);
        for (const code of ['201','400','401','403']) assert.ok(item.post.responses[code]);
      }
    }
  });
}
test('Try It Yourself extension has exactly three category operations and distinct schemas', () => {
  const doc = documents[0];
  assert.deepEqual(Object.keys(doc.paths['/categories']).sort(), ['get','post']);
  assert.deepEqual(Object.keys(doc.paths['/categories/{id}']), ['get']);
  assert.ok(doc.components.schemas.NewCategory);
  assert.ok(doc.components.schemas.Category);
  assert.notDeepEqual(doc.components.schemas.NewCategory, doc.components.schemas.Category);
});
test('OpenAPI validator rejects a broken reference and a mismatched path parameter', async () => {
  const brokenRef = structuredClone(documents[0]);
  brokenRef.paths['/articles'].post.requestBody.content['application/json'].schema.$ref = '#/components/schemas/Missing';
  await assert.rejects(validateContract(brokenRef));
  const brokenPath = structuredClone(documents[0]);
  brokenPath.paths['/articles/{id}'].get.parameters[0].name = 'wrong';
  await assert.rejects(validateContract(brokenPath), /Path parameters do not match template/);
  const optionalPath = structuredClone(documents[0]);
  optionalPath.paths['/articles/{id}'].get.parameters[0].required = false;
  await assert.rejects(validateContract(optionalPath), /Path parameters do not match template/);
});
