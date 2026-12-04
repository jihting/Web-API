# Chapter 3 — resource-oriented design solutions

This chapter asks for endpoint **design**, not handler implementation. `design.json` is a proposed contract with synthetic examples; it is not a server. Static tests check that the saved design contains the requested elements, not runtime HTTP/security behaviour.

## Setup / checks

Node.js 22+, no dependencies or installation needed.

```sh
cd solutions/chapters/chapter-03
npm test
npm run build
```

Read `design.json` in an editor to inspect the design. `build` syntax-checks the test file; no compiler is needed.

## Task map

Source: `manuscript/part-01-foundations/chapter-03-http-rest-and-resource-oriented-design.md`.

| Exact section/task | Solution | Checks |
| --- | --- | --- |
| Copy → Run → Inspect → Modify → Explain (576–615): direct single comment endpoint | `design.json` → `directComment`; explanation below | direct-comment static test |
| Try It Yourself (735–756), steps 1–4 | `resources`, `operations` | resources/methods/paths/success-code static test |
| Try It Yourself steps 5–6 | `createRequest`, `createdResponse`, `createdHeaders`, `missingResponse` | JSON examples, input/server ID distinction, Location and error static test |
| Try It Yourself step 7 / Portfolio Connection (687–705) | recommendation and policy below | Reflective design; no executable implementation requested |

## Copy/Inspect answers

The three GET operations in the supplied endpoint set (article collection, article detail and nested comment collection) are safe and idempotent. POST creates articles/comments, is unsafe and normally non-idempotent, and should return 201. DELETE is unsafe but idempotent in intended effect; a second deletion may return 404 rather than repeating 204. PATCH is unsafe and not guaranteed idempotent: an assignment-only patch can be idempotent, while increment/append operations may not be. Writes should require authentication and permission checks. Pagination belongs in query parameters on collection GET operations, not in their bodies.

## Modify/Explain

The added endpoint is `GET /api/v1/comments/{commentId}`. A moderation dashboard can link directly to a comment without first finding its parent article. A public article page can still use the nested collection for context. A test suite can compare direct and nested representations of the same comment. Direct access must apply the same visibility/permission rules, otherwise it creates a data-exposure bypass.

## Try It Yourself — community events design

The three resources are events, venues and registrations. The five operations in `design.json` list/create/read/patch/delete events, returning 200/201/200/200/204 respectively. This design deliberately limits PATCH to assigning supplied fields (`title`, `startsAt`, `venueId`); no increment or append instructions are accepted, making this particular patch idempotent. A replacement operation would instead use PUT with all required fields; it is not requested here.

POST accepts the `createRequest` JSON and would return `createdResponse`, `Location` and JSON content type with 201. A missing detail/update/delete target would return 404 with `missingResponse`. Successful DELETE returns 204 **without** a body. Malformed data should use 400; missing identity 401; known but disallowed writers 403. Public reads must expose only public events, while staff writes and registrations need explicit permissions. Invalid query controls would use 400. These are proposed policies, not implemented security guarantees.

RESTful JSON over HTTP suits a public website and staff dashboard because events and venues have clear resource identities and conventional operations. GraphQL is unnecessary for this small fixed-shape slice and would add query-governance work. Webhooks could complement REST later to notify subscribed systems of schedule changes; delivery retries and signatures would need their own design. RPC-style commands may be appropriate for specialised bulk scheduling, not ordinary event CRUD.

Portfolio prompts and review questions ask for project-specific judgement. These sample artefacts illustrate the method, rather than inventing a runnable API or a full portfolio submission.
