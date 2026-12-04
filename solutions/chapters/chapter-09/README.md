# Chapter 9 — working Vue client and local fixture

A self-contained Vue 3/Vite/Vue Router/Pinia teaching reconstruction. `TASKS.md` records the complete chapter inventory. The original listings are preserved elsewhere; this directory finishes their missing connections without depending on another chapter package.

## Exact run commands (Node 22.12+)

From this directory:

```sh
npm ci
npm test
npm run build
```

Terminal A (same directory):

```sh
export JWT_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))")"
npm run fixture
```

Terminal B (same directory):

```sh
npm run dev
```

Open the Vite URL (normally `http://127.0.0.1:5173/articles`). Sign in as `nora@example.test` / `SyntheticPassword123!`, save a draft and view it. Other synthetic accounts: `elliot@example.test`, `admin@example.test`, `reader@example.test`, same public local-only password. The reader account demonstrates 403 on create. Sign out and reload: tokens are memory-only, and protected drafts stop being visible. Restarting the fixture resets all data.

**Fixture, not a deployed ArticleHub API:** `fixture/app.js` is a local in-memory API reconstruction with real bcrypt/JWT authentication and server-side permissions. It uses no other solution's files. Default dev requests use Vite's `/api` proxy to loopback port 3000, so no cross-origin headers are needed. Never expose the seeded credentials publicly.

To use your own compatible API, set `VITE_API_BASE_URL=https://your-api.example/api/v1` before starting/building Vite. That value is public configuration, never a secret. Configure that API's CORS to allow the precise client origin and appropriate methods/headers, including Authorization. CORS only controls browser response sharing; it never replaces authentication.

`npm run build` produces `dist/`. With the fixture still running, `npm run preview` previews production output with the explicitly configured local `/api` proxy. This preview server is a local rehearsal, not a production deployment server. Deploy `/api/v1` to the API and all other HTML navigation paths (e.g. `/articles/1`) to `dist/index.html`. Do not publish `node_modules` or the fixture as a production identity service.

Optional real-browser verification (requires installed Chromium/Chrome):

```sh
CHROME_BIN=/usr/bin/google-chrome npm run smoke
# Exercise the built dist/ output too (run npm run build first):
SMOKE_PRODUCTION=1 CHROME_BIN=/usr/bin/google-chrome npm run smoke
```

The smoke script launches and tears down its own isolated fixture and Vite server on free ports, with a randomly generated test-only key. It needs neither terminal above nor a live account. Browser executable path may differ on your machine.

## API contract and implementation choices

- `GET /api/v1/articles[?status=published|draft]` → bare article array. Public readers see published articles only; authenticated authors additionally see their own drafts, administrators all drafts.
- `GET /api/v1/articles/:id` → article object. Missing 404; anonymous draft 401; another author's draft 403.
- `POST /api/v1/auth/login` with `{email,password}` → `{token,user}`; user has `id`, `displayName`, `name`, `role`.
- `POST /api/v1/articles` with `{title,body,status:"draft"}` plus bearer token → 201 article object. No authorId/id/time/role comes from the form. `fixture/app.js` validates and assigns those values.
- Both string `{error:"..."}` and structured `{error:{message:"..."}}` API failures are accepted by `src/api/client.js`. HTTP status is retained on `ApiError`; 204 skips parsing, non-JSON errors get status-specific fallback, network failures get useful connection feedback.
- The Chapter 8 snippet used `summary`; Chapter 9 uses `body/status`. This explicitly reconstructed fixture accepts either, deriving a summary for cards. No silent assumption about another worker's API.
- Pinia stores only current token and limited user identity. 401 clears stale auth and invites re-login; 403 retains auth but explains missing permission; 404 displays not-found text without pretending the record exists. Logout is local only; a copied JWT lasts until its 15-minute expiry.

## Every task → files → checks

| Chapter task | Files | Verification |
|---|---|---|
| Scaffold/components/reactivity | `index.html`, `vite.config.js`, `src/main.js`, `src/App.vue`, `src/components/*` | Production build and mounted real components |
| Copy/read-only list | `src/views/ArticleListView.vue`, `ArticleCard.vue`, `src/api/articles.js` | `test/components.test.js`: pending, cards/links, empty, retry |
| Run/network inspection | Same list + fixture | Open browser Network panel, select `/api/v1/articles?status=published`: GET, 200, JSON array, timing. `test/browser-smoke.mjs` exercises a real Chromium client against real fixture |
| Inspect/broken base URL | `src/api/client.js`, list error/retry | Component test rejects fetch as a wrong-port request would; smoke aborts actual browser request and recovers on Retry |
| Modify/status filter | Central `URLSearchParams` in `src/api/articles.js`; labelled native select | Component test asserts `?status=published`, then `?status=draft`; stale responses cannot overwrite newer filter results |
| Detail/routes | `src/router/index.js`, `ArticleDetailView.vue` | Component tests refetch reused route and show 404; browser direct/reload routes |
| Complete login/Pinia/navigation | `LoginView.vue`, `src/api/auth.js`, `src/stores/auth.js`, `App.vue` | Login failure/success, duplicate guard, pending disabled state, shared nav update, sign out |
| Complete draft form | `CreateArticleView.vue` | Actual form submission, pending state, exact allowed payload/Bearer+JSON headers, navigation; 400/401/403 preserve inputs and avoid false success |
| Accessible controls | Labels/id, native links/buttons/forms/select, alert/status, focus CSS, skip link | Connected-label/native-submit component assertions; real browser uses accessible labels/roles. This is not a full WCAG or screen-reader audit |
| Try It Yourself adaptation | `EventListView.vue`, `/events` route, fixture `GET /events` | `test/events.test.js`: adapted read-only event view, loading/data/network failure/retry/empty; plan below |
| Portfolio/Explain/review | State/policy explanations below | Conceptual work, not additional endpoints beyond the specified event read-only exercise |
| Fixture security | `fixture/app.js` | `fixture-test/security.test.js`: real HTTP hashing/login/JWT expiry/signature/role/ownership/spoofed fields/unchanged denied state |

## Inspect and Explain solutions

To reproduce an actually broken URL, stop Vite, run `VITE_API_BASE_URL=http://127.0.0.1:1/api/v1 npm run dev`, open `/articles` or `/events`, and confirm connection-error text rather than a blank page. Stop it and run normal `npm run dev` to restore the proxy. Browser security may reject port 1 immediately; that is still a real failed connection and must remain visible.

Rendering cards, route selection, loading text, required fields and button disabling are presentation/usability concerns. API validation, token verification, role and ownership checks, authoritative timestamps and IDs remain server responsibilities. A visible token/role in Pinia is not proof of authority. Local view state holds lists/details/form values/loading/errors; Pinia holds auth shared by nav and forms; server state holds password hashes, resource ownership and actual permissions. In-memory token storage loses login on refresh but avoids persistent browser storage; it does not make XSS harmless. A production storage/refresh design needs a separate threat-modelled decision.

SPA trade-off (review/portfolio): ArticleHub's editors benefit from quick navigation and API reuse, but HTML-first server rendering can improve resilience/search visibility for public content and reduce frontend complexity. Fetch must check `response.ok` because HTTP failures do not inherently reject its promise. Native semantics, associated labels, focus visibility and announced feedback improve keyboard/assistive use. An API tool bypasses browser CORS checks, explaining why it may succeed when a browser cannot read the response. Hiding Create is convenience, not protection.

## Try It Yourself: community-events project plan

One different resource is a fictional community event. Only the read-only list is requested for implementation here; detail/create are **plans**, not advertised as working event endpoints. The complete ArticleHub routes above already demonstrate all four working patterns.

| Planned view | Endpoint | Local state | Pinia state | Loading/error display | Client usability checks | Server checks |
|---|---|---|---|---|---|---|
| List (implemented `/events`) | GET /events | events, loading, error | None | Loading / empty / alert + Retry | Native list, text feedback | Public published synthetic event data only |
| Detail (plan) | GET /events/:id | event, loading, error | Token if private | Loading; 404 not found; 401 sign-in; 403 denied | Real links/date semantics | Existence and visibility |
| Account (ArticleHub login demonstrates pattern) | POST /auth/login | email, password, submitting, error | token/user | Signing in / safe failure | Required labelled fields, duplicate guard | Credentials, expiry, limited identity output |
| Create (plan) | POST /events | title, description, date, submitting, error | token/user | Saving / validation / 401 re-login / 403 denied | Required future date, disable pending | Role, valid date, ownership assigned by server |

Portfolio evidence: `npm run smoke` exercises successful list/detail/login/create and failures (401 after signout, 404, failed network/retry, empty filter) in real Chrome, not just mocked helpers. Component tests additionally inject 400/401/403. Capture your own screenshots if your portfolio requires images; none are claimed as delivered here. Explain the decisions above in your own domain rather than submitting ArticleHub unchanged.

Parser regressions send raw malformed JSON containing a synthetic password marker over real HTTP and require a fixed `400 {"error":"Malformed JSON"}` without the marker. Oversized JSON returns sanitised `413 {"error":"Request body too large"}`. Intentional application error messages are checked unchanged.

## Verification and known limits

Verified from a clean chapter-only copy on Node 22.22.3: `npm ci`, `npm test` (15 component/helper tests, 3 tooling-compatibility tests and 5 real-HTTP fixture tests), `npm run build`, and real Chrome smoke checks of both development and production-preview servers. Build artifacts are ignored, not committed. Both `npm audit` and `npm audit --omit=dev` report 0 vulnerabilities at verification time (4 December 2026).

Vue Test Utils is updated to 2.6.0. Its formatter still requests vulnerable transitive dependency ranges, so `package.json` scopes overrides to `js-beautify`: `editorconfig ^4.0.3` and `glob ^15.0.0`. The lockfile resolves these to 4.0.3 and 15.0.0, both using patched `minimatch 11.0.10`. These tooling major versions support the documented Node 22.12+ requirement. `test/tooling.test.js` checks Vue wrapper HTML formatting, synchronous/asynchronous EditorConfig parsing, and glob expansion/ignore behaviour alongside the existing application tests. Keep these overrides until upstream dependency ranges include patched versions; recheck the audit and compatibility tests when updating them.

Keep tooling loopback-only and do not process untrusted test inputs. No rate limits, persistence, refresh/revocation, password reset or deployment TLS implementation are claimed; this is a synthetic local teaching package, not production approval.
