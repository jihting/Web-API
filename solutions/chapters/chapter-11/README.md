# Chapter 11: testing solutions

Self-contained Koa application with **real SQLite** integration tests and a separately executable **Oracle MySQL 8.4** verification stack. Nothing imports a sibling chapter. These files complete the manuscript's partial design/testing listings; the verbatim extraction under `chapters/` is not modified.

## Setup, run and test (from this directory)

Requirements: Node **22.13+** with `node:sqlite` (verified with 22.22.3), npm. The default SQLite route needs no database server, sudo, service changes or external account. The optional MySQL verification route below requires Docker access and the `mysql:8.4` image. SQLite emits an experimental warning on Node 22; it is not a failed test.

```sh
npm ci --ignore-scripts
npm test
npm run queries
export JWT_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
npm start
```

Server binds **127.0.0.1:3000** (override `PORT`, including `0` for an ephemeral port). Startup prints two synthetic signed Bearer tokens for editor 1 and reader 2; copy into `TOKEN` in another terminal. These are demonstration users, not a login or password-management implementation. Tokens expire after one hour. Never print production credentials this way. No `.env` auto-loader is used.

```sh
curl 'http://127.0.0.1:3000/api/v1/articles?category=security&authorId=1&sort=title&direction=asc&limit=1'
curl -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"New article","body":"Useful body","status":"draft","categoryIds":[1]}' \
  http://127.0.0.1:3000/api/v1/articles
curl -H "Authorization: Bearer $TOKEN" -F 'file=@test/fixtures/valid-cover.png;type=image/png' \
  -F 'altText=Accessible cover' http://127.0.0.1:3000/api/v1/articles/1/cover-image
```

Ctrl-C gracefully closes the owned SQLite connection and deletes that run's private fixture directory. All demo data is disposable; restarting resets it. Tests create a **fresh private directory, database, storage and port per test**, close the server/database, and remove their own directory. They never open a path from `DATABASE_URL`, reuse a development DB, or reset user tables. `TMPDIR` is respected.

## API and implementation decisions

- `GET /api/v1/articles`: published-only even for authenticated users. Offset pagination defaults 20/0, max 100; high integer limits clamp to 100, malformed/zero/negative/fractional values return 400. SQL `LIMIT limit+1 OFFSET offset` decides `next` without an expensive total count. Ties use ID ascending.
- Filters: category slug, positive authorId, optional `status=published`. Search trims 2–80 characters and uses **parameterised literal substring** matching on public title/body, not wildcard SQL or ranked full-text search. This does not claim production search performance.
- Sorts: `title`, `createdAt`; direction `asc`, `desc`. Unknown/duplicate query keys and invalid sorting are errors, not the manuscript fragment's silent fallback. Raw identifiers never enter SQL.
- `GET /articles/:id`, `/authors/:id`, `/categories`, `/articles/:id/categories` under `/api/v1`: summaries and followable links. Draft/archived detail is owner-only, concealed with 404 otherwise. Public author records exclude role/secrets. Detail ETag hashes the **actual identity-dependent representation**, supports conditional 304 and uses no-store for authenticated responses.
- `POST /articles`: editor only, title 1–200, body 1–100000, status draft/published/archived, categoryIds up to ten existing distinct numeric IDs. Unknown fields rejected, author always taken from verified server identity. Article plus category links inserted transactionally.
- `GET/POST /articles/:id/comments`: public approved list; authenticated creation, body 1–2000. New comments are approved for the demonstration. Nested routes are the ordinary reader workflow.
- `GET /comments/:id`, `PATCH /comments/:id`, `DELETE /comments/:id`: independent identity and moderation. PATCH status is editor-only; DELETE is owner/editor soft archive with deleted timestamp/user. Public lists hide non-approved rows. `GET /comments?status=pending|approved|archived` is editor-only and paginated. These top-level routes support moderation across parents. Private parent checks still apply; another editor cannot inspect an owner's draft.
- `POST /articles/:id/cover-image`: owner/editor only, exactly one `file`, optional `altText` up to 500 bytes, **PNG only**, max **65536 bytes inclusive**. MIME, extension, signature, IHDR and final IEND structure are checked. Generated UUID storage key, private non-executable directory, mode 0600; filename is sanitised display metadata. Store uploader, parent, MIME, size, SHA-256, alt text, status. Response reveals neither storage key nor filesystem path. Replacement marks prior metadata replaced, retaining old binary for audit in this disposable demo.
- `GET /files/:id`: active files only; parent visibility rechecked. Published files are public, draft files owner-only. Attachment download and nosniff headers. No public static-upload directory.
- JSON request bodies are limited to **150000 raw bytes inclusive**, decoded as UTF-8 after buffering. Malformed or incomplete multipart uploads return structured 400 errors when connected; aborted uploads are cleaned up without terminating the server.
- Error envelope: `{error:{code,message}}`, with 400/401/403/404/413/415 as appropriate. Read routes do not treat a filter or role supplied in JSON as authority.

Typical collection response:
```json
{"data":[{"id":1,"title":"API security"}],"page":{"limit":1,"offset":0,"count":1},"links":{"self":"/api/v1/articles?limit=1&offset=0","next":"/api/v1/articles?limit=1&offset=1"}}
```
The actual data representation also contains body, status, author, categories and links. Query links preserve active filters/sort/search. Count is this page's count, not a total.

## Per-task source / test map

| Manuscript reader task | Completed files | Executed checks |
|---|---|---|
| Partial parser; Copy/Run/Inspect; added authorId filter | `src/query.js`, `scripts/queries.js` | `test/query.test.js`, `test/collections.test.js` invalid inputs and clamp |
| Related resource; nested and top-level routes | `src/db.js`, `src/app.js` | `test/comments.test.js`, `test/articles.test.js` real FK relationships/ownership |
| Two filters, two sorts, pagination, search, response example | `src/query.js`, `src/app.js` | `test/collections.test.js` exact IDs, followed next/prev, defaults, empty pages, private draft title/body |
| Upload policy, metadata fragment and actual file retrieval | `src/app.js`, `test/fixtures/valid-cover.png` | `test/uploads.test.js` real multipart, MIME/signature/empty/missing/size/auth, disk+SQL snapshots |
| Link helper and cache preview | `src/app.js` | `test/collections.test.js` resolves related links, ETag variants/304 |
| Standalone run and graceful shutdown | `src/index.js` | `test/entrypoint.test.js` real subprocess, HTTP, SIGTERM and no leftover files |
| Startup/db/auth/test fixture placeholders | `src/index.js`, `src/db.js`, `src/auth.js`, `test/helpers.js` | all integration suites use actual loopback HTTP, SQL and signed tokens |
| Required validation/denied cases | `src/app.js`, `src/query.js` | `test/reader-added.test.js` plus all test files, full stored-state equality after denied writes; min/max/one beyond; roles, token tampering/expiry |
| UTF-8, raw-byte limits and multipart lifecycle | `src/app.js` | `test/parser-regressions.test.js` split multibyte characters, inclusive body limit, malformed/aborted upload process survival |
| Three endpoint test files | `test/articles.test.js`, `test/comments.test.js`, `test/uploads.test.js` | each has happy path, authentication failure, invalid request, exact field/link assertions |

## Why this test design; boundaries

Node's built-in runner, assert and fetch replace Jest/Supertest to minimise dependencies, while exercising the same request/response contract. Koa and multipart parsing are real, not mocked. SQL schema, FK constraints, joins, filtering and inserts execute against disk-backed temporary SQLite. This gives stronger integration evidence than mocked model returns. Pure parsing tests remain separate and fast. Snapshot comparisons check that rejected writes do not alter **any fixture table**; upload failures also check storage.

SQLite remains the default account-free runtime. The separate MySQL route verifies this reconstructed application on Oracle MySQL, not the original book snippets verbatim. Production deployment, browser end-to-end flows, production JWT key rotation/revocation, malware scanning, complete PNG decoding/re-encoding, distributed upload transactions/quotas/retention, high-volume performance and external services are not verified. The manuscript's `TRUNCATE ... RESTART IDENTITY CASCADE` fragment is PostgreSQL syntax, so this reference does not execute it against MySQL. For production use a maintained JWT library with issuer/audience/key policy, robust image decoder/scanner, object store and DB integration tests on the target engine. This bounded helper verifies HMAC signatures/expiry and loads identity/role from SQL; it is not a complete identity provider.

ETags and soft deletion are working previews. Analytics, specialised search, paid side effects/idempotency workflows and full HATEOAS are not assigned reader coding tasks here; they remain evaluation topics. This example is reference learning material, not a personal portfolio to submit unchanged.

## Deliberate regressions: RED then GREEN

```sh
npm run test:mutations
```

The exercise mutates **scratch copies**, never live source. Six checks remove editor authorisation, public status filtering, title validation, the page-size cap, comment validation and the upload MIME response field. Each must fail at its expected assertion, not merely crash. The isolation exercise runs the actual article test file twice against the same owned per-test SQLite files: omitting fixture cleanup produces GREEN then RED; restoring cleanup produces GREEN twice. The unmodified **18-test** suite must remain GREEN. Owned scratch paths and random markers guard cleanup; this exercise is separate from MySQL verification.

## Optional Oracle MySQL verification

```sh
# Requires Docker access; may download mysql:8.4.
npm run test:mysql
```

SQLite is the default for `npm start` and `npm test`. The optional command runs a disposable Oracle MySQL 8.4 container on an ephemeral **loopback-only** port; it does not use a working database or change system services/accounts. `scripts/private-mysql.sh` owns the container, synthetic schema and random ownership marker, restricts application grants, validates server UUID/version/marker before resets, and removes its container on exit.

The verified suite totals are **18/18 for SQLite** and **19/19 for Oracle MySQL 8.4.13**. The MySQL command includes **15 HTTP/SQL tests on MySQL**, one pure parser test, **two SQLite subprocess tests** (entrypoint and multipart process survival), and one MySQL-specific identity/grant/FK/transaction test. The 19-test total does not mean the subprocess tests use MySQL.

`src/mysql.js`, `src/mysql-worker.js` and `sql/mysql-schema.sql` adapt the synchronous database contract using mysql2 **3.26.1**, MySQL-specific schema and one persistent worker connection. Transactions remain on that connection, but the bridge **blocks the main thread**: it is a teaching/test adapter, not a production pool or throughput design. MySQL is selected only by the guarded test harness. This verifies the reference application's SQL/driver paths, not Codio deployment, production migrations, restart persistence or multi-process concurrency.
