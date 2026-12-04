// Static checks on a proposed contract. No endpoints are executed here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const design = JSON.parse(await readFile(new URL('../design.json', import.meta.url), 'utf8'));
test('Try It Yourself: three resources, collection/item methods and success codes', () => {
  assert.deepEqual(design.resources, ['events','venues','registrations']);
  assert.deepEqual(design.operations.map(x => [x.method, x.path, x.success]), [
    ['GET','/api/v1/events',200], ['POST','/api/v1/events',201],
    ['GET','/api/v1/events/{eventId}',200], ['PATCH','/api/v1/events/{eventId}',200],
    ['DELETE','/api/v1/events/{eventId}',204]
  ]);
  for (const operation of design.operations) {
    assert.equal(operation.safe, operation.method === 'GET');
    assert.equal(operation.authentication, operation.method !== 'GET');
  }
});
test('Create request, server-generated ID, Location and consistent missing-item error', () => {
  assert.equal(design.createRequest.title, 'Repair workshop');
  assert.ok(Number.isFinite(Date.parse(design.createRequest.startsAt)));
  assert.ok(!('id' in design.createRequest));
  assert.deepEqual(design.createdResponse, {id: 42, ...design.createRequest});
  assert.equal(design.createdHeaders.Location, '/api/v1/events/' + design.createdResponse.id);
  assert.equal(design.createdHeaders['Content-Type'], 'application/json');
  assert.deepEqual(design.missingResponse, {error: {
    code: 'EVENT_NOT_FOUND', message: 'The requested event could not be found.', details: []
  }});
});
test('Modify: direct comment retrieval uses a top-level noun and GET with 404 alternative', () => {
  assert.deepEqual(design.directComment, {
    method: 'GET', path: '/api/v1/comments/{commentId}', success: 200, missing: 404
  });
});
