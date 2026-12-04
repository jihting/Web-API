# Chapter 8 — completed security solutions

Independent runnable sample solution for Chapter 8. The original listings remain unchanged under `chapters/`. See `TASKS.md` for the reader-task mapping and the boundaries below before adapting this local teaching example.

## Run (Node 22.12 or newer)

From this directory:

```sh
npm ci
npm test
npm run build
export JWT_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))")"
npm start
```

`npm run build` is a JavaScript syntax check, not a transpilation step. The API binds only `127.0.0.1:3000`; change `PORT` if needed. A missing/short secret stops startup. Never reuse test keys in deployment. All data lives in memory and resets at restart. Seed accounts are synthetic: `nora@example.test`, `elliot@example.test`, `admin@example.test`, `reader@example.test`, each with the deliberately public local password `SyntheticPassword123!`. Registration always assigns `author`; public clients cannot choose a role.

In another terminal, from this directory:

```sh
# No authentication: 401
curl -i -X POST http://127.0.0.1:3000/api/v1/articles \
  -H 'Content-Type: application/json' -d '{"title":"Example","summary":"Synthetic content"}'
# Obtain a real signed 15-minute token
TOKEN=$(curl -fsS http://127.0.0.1:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"nora@example.test","password":"SyntheticPassword123!"}' \
  | node -e "let s='';process.stdin.on('data',c=>s+=c);process.stdin.on('end',()=>console.log(JSON.parse(s).token))")
curl -i -X POST http://127.0.0.1:3000/api/v1/articles \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Example","summary":"Synthetic content","status":"published"}'
# Owner update succeeds; owner delete is forbidden (administrator-only policy)
curl -i -X PUT http://127.0.0.1:3000/api/v1/articles/1 \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Revised","body":"Complete replacement","status":"published"}'
curl -i -X DELETE http://127.0.0.1:3000/api/v1/articles/1 -H "Authorization: Bearer $TOKEN"
```

## Task → implementation → verification

| Reader task | Completed implementation | Evidence |
|---|---|---|
| Registration/password storage | `src/app.js`: `addUser`, registration validation, bcrypt cost 12 and automatic salts | `test/security.test.js`: real bcrypt comparison, unequal hashes for identical passwords, role injection rejection, duplicate registration |
| Login/JWT/unfinished `verifyToken` | `signToken`, `verifyToken`, `requireAuth`; HS256 algorithm allowlist, issuer, audience, required expiry/subject, current user lookup | Login, absent/malformed/tampered/wrong-key/wrong-audience/no-expiry/expired tokens over real HTTP |
| Worked create / Copy→Run | Protected POST persists a real article, returns 201 and Location; server sets authorId | Author success; reader 403; injected authorId 400; missing/invalid tokens 401 |
| Unfinished update / ownership | Complete PUT validates replacement and preserves author/id; central `canEdit` rule | Owner/admin success; other author 403; missing article 404; denied state snapshots unchanged |
| Modify delete rule | DELETE is administrator-only, 204 on success | Owner forbidden, admin success, missing 404 and subsequent public read 404 |
| Portfolio/security planning | Policy table below, admin-only user list | User list denies unauthenticated/non-admin; public user output never contains hashes |
| Expiry / role changes | 15-minute expiry, no refresh; check current server role on every request | Expired token rejected and stale author claim cannot bypass reader role |
| Inspect/Explain/Try It Yourself | Answers/table below (conceptual tasks) | `test/planning.test.js` checks the three selected README endpoints return 401 without login and 403 for a reader, preserving state; broader negative HTTP tests check the remaining rules |

## Policy table / Try It Yourself solution

These are explicit example decisions, not universal rules. The three protected endpoints POST /articles, PUT /articles/:id and DELETE /articles/:id solve the three-endpoint planning exercise: each has a possible 401 case and a possible 403 case. The remaining rows provide additional policy examples. All paths have prefix `/api/v1`.

| Endpoint | Public/protected; role | Ownership | Possible 401 | Possible 403 | Rationale |
|---|---|---|---|---|---|
| POST /articles | Protected; author/admin | Server assigns authenticated user ID | Missing/invalid/expired token | Reader account | Prevent anonymous/spoofed creation |
| PUT /articles/:id | Protected; author/admin | Owner or admin | Missing/invalid/expired token | Other author or reader | Login must not allow editing others' work |
| DELETE /articles/:id | Protected; admin | Admin may delete any article | Missing/invalid/expired token | Ordinary author, including owner | Deletion is deliberately reserved for administrators |
| GET /articles | Public, published only unless authenticated owner/admin | Drafts visible only to owner/admin | N/A: public list needs no identity | N/A: private entries are excluded | Public summaries do not require login |
| GET /users | Protected; admin | None | Missing token | Ordinary author | Avoid exposing account lists to ordinary clients |
| GET /articles/:id | Published public; draft protected | Draft owner/admin | Anonymous draft request | Other author's draft | Do not publish unfinished private content |

Inspect answers: (1) `requireAuth` runs first. (2) Identity is in `ctx.state.user`. (3) Client-supplied IDs can impersonate another owner; server-derived identity cannot be selected by the client. (4) Missing authentication returns 401. (5) Authenticated but denied returns 403.

Three-sentence Explain solution: Login verifies credentials and establishes identity. A role check decides whether that identity belongs to an allowed permission category. An ownership check compares the authenticated identity with the stored owner of the particular record, rather than trusting request fields.

Review questions are conceptual: authentication establishes identity; authorisation grants actions; hashes avoid reversible password storage; random salts prevent identical hashes; a stolen bearer token can be replayed; JWTs carry minimal subject/role/expiry claims; server-derived ownership blocks impersonation; 401 means no valid authentication; 403 means authenticated but denied; hidden UI controls cannot stop direct requests. JWTs suit multiple bearer-token clients, while sessions/managed identity may better support central revocation or organisational SSO.

Parser regressions send raw malformed JSON containing a synthetic password marker over real HTTP and require a fixed `400 {"error":"Malformed JSON"}` without the marker. Oversized JSON returns sanitised `413 {"error":"Request body too large"}`. Intentional application error messages are checked unchanged.

## Contract and boundaries

Registration accepts `{email,password,displayName}`. Login accepts `{email,password}` and returns `{token,user:{id,displayName,name,role}}`. Public read/create/update responses are article objects; list is a bare array. Create/PUT accept `title`, either `summary` or `body`, and optional `status` (`draft` default or `published`); summary/body are filled from one another for the Chapter 8 and Chapter 9 examples. Unknown/security-sensitive fields are rejected. Error responses are `{error:"message"}`; DELETE returns empty 204. `GET /articles?status=published` filters centrally.

This sample intentionally does not implement persistence, refresh rotation, password reset, rate limits, production monitoring or server-side JWT revocation. Logout at a client only discards its token: a copied token remains valid until expiry. HTTPS and managed secrets are required for deployment; loopback HTTP here is for synthetic local exercises only. Password hash records stay in the server process and never appear in API output. Production account enumeration/timing resistance and concurrent registration uniqueness need additional controls/database constraints.

Verified with Node 22.22.3: `npm ci`, `npm test` (6 test cases with multiple HTTP assertions), `npm run build`, `npm audit` (0 vulnerabilities at verification time).
