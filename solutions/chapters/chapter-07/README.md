# Chapter 7 — validation and safe-error solutions

Standalone Koa + Ajv package, Node.js 22+ and npm; no database required. The explicit in-memory fixture is for boundary testing, **not a claimed MySQL persistence solution**. Chapter 6 independently implements and executes MySQL. No dependency on its files is needed here.

```sh
npm ci
npm test
PORT=3000 npm start
# second terminal: final Modify contract includes category
curl -i -H 'Content-Type: application/json' -d '{"title":"Valid","body":"Text","authorName":"Nora","status":"draft","category":"tutorial"}' http://127.0.0.1:3000/api/v1/articles
curl -i 'http://127.0.0.1:3000/api/v1/articles?sort=title&direction=asc&limit=10'
curl -i -H 'Content-Type: application/json' -d '{"displayName":"Nora","commentText":"Hello"}' http://127.0.0.1:3000/api/v1/articles/1/comments
```

Stop with Ctrl-C; articles are reset on restart. API tests use ephemeral loopback ports and close listeners. No account/password is stored, no real comments are created, and no external service is called.

## Complete reader-task map

Authority: `/home/jt/WebAPI/manuscript/part-02-building-the-api/chapter-07-validation-errors-and-defensive-api-design.md`, SHA-256 `deb63095c45cc1e1c8d8ca7e35b17ae9eff81321d558d853e8c2d3bbeb136d09`; all 646 lines read before implementation.

| Source task | Implementation | Executed tests in `test/validation.test.js` |
|---|---|---|
| Inline schemas, compile-once Ajv, formatting and middleware (89–249, 427–483) | `src/schemas.js`, `src/validation.js`, route composition in `src/app.js` | schema Copy/Run; HTTP create/update matrix |
| Inline path/query/sort allow-list and error safety (250–361) | positive integer path middleware; known query keys/status/sort/direction/page mapping; outer error handler | strict path/query including prototype names; malformed/media/size/internal failure tests |
| Worked article and registration-shaped schema including email format (362–426) | original `createArticleSchema`, `registrationInputSchema`; ajv-formats enabled explicitly | original schema rule checks, registration format/no password echo test |
| Copy/Run four original article bodies and Inspect failing rule (484–511) | original schema retained without category; compile exported for independent checks | `Copy/Run four original objects identify required/enum/additionalProperties rules` |
| Modify required string category enum news/opinion/tutorial (484–511) | separate `categoryArticleSchema`; POST/PUT use final extended contract | `Modify category is required, typed and enum-limited`; HTTP create/update failures |
| Try It Yourself comment schema/path and three failures (617–637) | `commentInputSchema`, `/api/v1/articles/:articleId/comments` validation-only adapter | missing text, overlong name and invalid id; valid and missing-parent cases |
| Portfolio create/update, required/type/length/enum/unknown/status/query/test decisions (572–587) | strict complete replacement PUT schema, POST schema, safe errors and query controls | each-field missing/type/empty/length/unknown rejection and before/after state comparison; valid CRUD/query test |

### Inspect answers

The original valid four-field body passes the original schema. Missing title fails `required`; archived status fails `enum`; `admin:true` fails `additionalProperties`. The original schema remains executable in tests, while the served endpoint intentionally uses the final category extension. Adding a fifth field does not silently rewrite what the original examples demonstrated.

### Explain: why validate category on the server?

A drop-down menu only constrains one particular frontend. A client can bypass it and send arbitrary HTTP requests. The server therefore requires a string category from the three documented choices. This prevents inconsistent data and catches old or faulty clients. Rejecting extra fields also stops unintended properties from being accepted as part of the contract.

### Try It Yourself design and failure checks

`displayName`: required string, 1–80 characters. `commentText`: required string, 1–2000 characters. Both are trimmed after schema/type validation and whitespace-only values are rejected; extra fields fail. `articleId` is parsed only if its decimal spelling is a positive safe integer: zero, negative, fraction, exponent, nonnumeric and unsafe integers produce 400/INVALID_ID before any model use. A missing placeholder fails the middleware's direct boundary check; an HTTP URL that does not match the route is 404/NOT_FOUND. A well-formed but absent article is 404/ARTICLE_NOT_FOUND.

The missing-commentText test sends only displayName and expects 400/VALIDATION_ERROR. The overlong-name test sends 81 characters and expects the same controlled error. The invalid-path test sends `abc` and expects 400/INVALID_ID. The adapter returns 200 `{valid:true,articleId:1}` after validation and parent existence checks; **it does not pretend to create a comment**. That keeps the chapter's explicit “do not implement a complete comment system” boundary.

## Contract and conceptual decisions

- POST and PUT require title(1–120), body(1–5000), authorName(1–80), status(draft/published), category(news/opinion/tutorial). PUT is full replacement, not PATCH. Generated id/createdAt and all unknown properties are rejected on input.
- Ajv uses strict mode, allErrors, no coercion, no removeAdditional and no implicit defaults. Type errors are rejected, not converted to strings. Selected text is trimmed after validation; passwords are never trimmed. Parameterised SQL and context-appropriate output encoding remain necessary in applications that use them.
- GET query supports status, sort(createdAt/title/status), direction(asc/desc), limit(1–50/default10) and offset(nonnegative/default0). Unknown/duplicate/malformed values fail closed. SQL-name mappings are from own allow-listed properties only; no SQL is executed by this fixture. Approved list controls demonstrably affect returned records.
- JSON required on write validation routes; malformed JSON is 400, oversized body (>32kb) is 413, unsupported media is 415. Item absence is 404; unexpected failures are 500/INTERNAL_ERROR with no SQL, stack, file path, input value or secret in the public response. Error details contain only path and stable message, not raw Ajv error objects. Internal logging hook receives only event/method/path, never request body/passwords.
- Registration route `/api/v1/validation/registration` validates name/email/password and returns `{valid:true}` only. Email format is actually enabled. Password length is 12–128; validation is not password strength, hashing, storage or authentication.
- 401 means valid authentication is missing; 403 means an authenticated actor lacks permission. Neither authentication nor authorisation is fabricated in this chapter. Rate limiting, persistent logging, OpenAPI publication and real portfolio-client choices remain conceptual previews, not implemented claims.

## Executed verification

Node v22.22.3/npm12.0.2: `npm ci && npm test && npm audit --omit=dev` exited 0. **8/8 tests passed**, no skips, audit **0 vulnerabilities**. Tests make actual HTTP calls and preserve pre-existing fixture state after rejected create/update requests. Includes lower/upper string lengths, types, missing/unknown fields, category/status enums, invalid paths/query controls, not-found writes, safe parse/size errors and injected unexpected failures. MySQL is not used or claimed tested by this package.
