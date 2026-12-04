# Chapter 5 — runnable Koa solutions

A standalone teaching package, not a replacement for the verbatim listings. Requires Node.js 22+ and npm. No database or sibling chapter required.

```sh
npm ci
npm test
PORT=3000 npm start
# in another terminal
curl -i http://127.0.0.1:3000/api/v1/status
curl -i http://127.0.0.1:3000/api/v1/articles
curl -i http://127.0.0.1:3000/api/v1/books/999
```

Stop with Ctrl-C. Data resets when the process restarts. Tests listen on ephemeral loopback ports, create independent fixtures, and close all listeners.

## Reader-task coverage

Authority: [complete Chapter 5](../../../../manuscript/part-02-building-the-api/chapter-05-building-a-rest-api-with-nodejs-and-koa.md) in the adjacent manuscript checkout. Source SHA-256 `a6af1475c0e7632dbff66a0946be526d80e1f4a3527ba769f7a2551d2d27857a`; all 627 lines read. The manuscript is not distributed inside this repository; that link describes the author's checkout.

| Source task | Implementation | Executed verification (`test/http.test.js`) |
|---|---|---|
| Basic Idea/Core Concepts and worked/annotated incomplete app (56–346): wire Koa, version prefix, body parsing, model and HTTP responses | `src/app.js`, `src/routes/articleRoutes.js`, `src/controllers/articleController.js`, `src/models/articleModel.js` | `collection, item, status and alternate books resource`; HTTP CRUD test |
| Copy/Run collection; Modify status (347–390) | GET `/api/v1/articles`, GET `/api/v1/status` | collection/status test |
| Try It Yourself 1–2 (607–617): different resource collection and parameterised item | GET `/api/v1/books`, `/api/v1/books/:id`; `bookController.js` and `bookModel.js` | books collection, book 1 and book 999 assertions |
| Try 3–5: success/missing JSON, separation | examples below; separate book model/controller and article router | books success/missing assertions |
| Portfolio milestone (551–581): collection, item, missing, model, predictable JSON | article GET collection/item, 404, isolated model | collection/item and missing operation tests |
| Commission extension: complete actual HTTP POST/PUT/DELETE | article controller/model with monotonic generated IDs and Location | `actual HTTP CRUD, missing operations, fresh model restart` |
| Defensive extension preparing Chapter 7 | positive safe integer IDs; write-field allow-list; caught internal errors | `invalid IDs and fields do not mutate state`; `unexpected model errors never expose internal details` |

### Copy/Inspect/Explain answers

`router.get` supplies the method; `'/articles'` supplies the local path; `prefix: '/api/v1'` supplies the version prefix. `ctx.status` is the status and `ctx.body` is the response representation. Data access changes in the model, not the route. Middleware uses `await next()` to continue processing; forgetting it can prevent a route from running.

A status endpoint lets monitoring or a developer check that the process responds over HTTP. This particular endpoint proves neither database health nor authentication nor whole-system readiness.

### Try It Yourself JSON and structure

Collection success: `[{"id":1,"title":"A Small Book","author":"Example Author"}]` (200). Item success: `{"id":1,"title":"A Small Book","author":"Example Author"}` (200). Missing item: `{"error":"Book not found"}` (404). The route chooses URL/method, the controller chooses the HTTP response, and the model retrieves the record.

### CRUD example

```sh
curl -i -H 'Content-Type: application/json' -d '{"title":"New","summary":"Short summary","author":"Example"}' http://127.0.0.1:3000/api/v1/articles
curl -i -X PUT -H 'Content-Type: application/json' -d '{"title":"Replacement","summary":"Updated summary","author":"Example"}' http://127.0.0.1:3000/api/v1/articles/3
curl -i -X DELETE http://127.0.0.1:3000/api/v1/articles/3
```

POST returns 201/resource/Location; PUT is full replacement returning 200; DELETE returns 204 with no body. Nonexistent item operations return 404. Invalid IDs/fields return 400 without a write. This is public teaching code, not authenticated production code. In-memory storage and the early simple error shape are deliberate Chapter 5 boundaries. Chapter 7's stronger schema rules are not silently required here.

Parser regressions send raw malformed JSON containing a synthetic password marker over real HTTP and require a fixed `400 {"error":"Malformed JSON"}` without the marker. Oversized JSON returns sanitised `413 {"error":"Request body too large"}`.

## Recorded verification

Node v22.22.3, npm 12.0.2: `npm ci && npm test && npm audit --omit=dev` exited 0; **6/6 tests passed**, no skipped tests, audit **0 vulnerabilities**. These tests make actual HTTP requests, not mocked Koa contexts. No deployment or browser UI is claimed.
