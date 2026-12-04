# Chapter 12: operations and evaluation solutions

Completed local code for the health/logging/rate-limiter reader exercises, plus specific evaluation and deployment documents. This is a self-contained **Koa operations slice**, not a claim to have deployed the complete ArticleHub product. It imports no other chapter.

## Exact setup and execution

Node **22.13+** and npm (verified Node 22.22.3). No MySQL installation, sudo, account, secrets purchase, cloud service or daemon changes.

```sh
npm ci --ignore-scripts
npm test
# Executes an owned temporary SQL database, closes that connection to cause real 503s,
# then demonstrates 429 after three requests; emits only JSON logs on stdout:
node scripts/rehearse.js > rehearsal.jsonl
node scripts/analyse-logs.js < rehearsal.jsonl
# Optional persistent foreground process; Ctrl-C to stop and remove its private fixtures:
npm start
```

Default listener is port 3000 on **0.0.0.0** for container compatibility. Use only in an isolated local environment; published Docker ports below bind loopback. `PORT=0` selects an ephemeral port. `npm start` prints startup information to stderr and redacted JSON requests to stdout. Tests listen on loopback ephemeral ports and use a fresh private SQLite file for each case. `TMPDIR` is respected. No database path is accepted from user configuration, so these exercises cannot migrate/reset an existing user database. SQLite's experimental warning on Node 22 is expected.

```sh
curl -i http://127.0.0.1:3000/api/v1/health
curl -i http://127.0.0.1:3000/openapi.json
# Repeat more than three times within ten seconds to see 429:
for n in 1 2 3 4; do curl -s -i http://127.0.0.1:3000/api/v1/health; done
```

Default **three requests per ten seconds per peer IP**. Every request consumes quota, including health and unknown routes; restart or wait for a new window if previous curl calls used the allowance. `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (Unix seconds) are supplied on normal responses and 429; rejected requests add `Retry-After` (positive delay seconds). Boundary expiry is tested with an injected clock, not a ten-second sleep. `X-Forwarded-For` is deliberately untrusted. The fixed-window store expires idle keys and caps keys; exhaustion fails closed with 503 rather than growing without bound. That capacity 503 also supplies `RateLimit-Limit` and `RateLimit-Remaining: 0`; it allocates no bucket, so no per-bucket reset timestamp is asserted for that branch.

Config is read from injected environment, **not automatically from .env**:

| Variable | Default / rule |
|---|---|
| NODE_ENV | development; development/test/production only |
| PORT | 3000, integer 0–65535 |
| RATE_LIMIT | 3, integer 1–100000 |
| RATE_WINDOW_MS | 10000, integer 1–3600000 |
| RATE_MAX_KEYS | 1000, integer 1–100000 |
| API_SECRET | local-only demo secret; **required >=32 characters in production** |

`GET /api/v1/health` performs **real `SELECT 1`** and returns status, ISO timestamp and uptime, or 503 Database unavailable. `GET /api/v1/metrics` requires `Authorization: Bearer <API_SECRET>` and reports request/error/duration totals and mean duration; metrics reflect completed requests before the current one. `GET /openapi.json` provides this service's OpenAPI 3.1 contract, not fictional article endpoints. Structured logs use server-generated UUID request IDs and route templates; credentials, payloads, query strings, dynamic personal paths and untrusted correlation IDs are not logged. Error responses are machine-readable except the intentionally specific health failure shape, documented as such.

## Per-task implementation / test map

| Reader task | Files | Verification |
|---|---|---|
| Health fragment; normal and failed DB | `src/app.js`, `src/db.js`, `scripts/rehearse.js` | `test/operations.test.js`: real SQLite query, then closed owned connection yields 503; no mocks or OS stop commands |
| Structured logging, status filtering and mean duration | `src/app.js`, `scripts/analyse-logs.js` | HTTP 200/404/503 logged; correlation IDs, redaction and exact analysis counts tested; rehearsal JSON piped through analyser |
| Three-per-ten-second limiter; add headers | `src/app.js`, `src/config.js` | HTTP 200/429, remaining 2/1/0, retry 10, reset exactly at window boundary, forged proxy cannot evade |
| Deployment configuration and versioned migration | `src/config.js`, `src/db.js`, `src/index.js`, `Dockerfile`, `.env.example` | Invalid configurations rejected; migration run twice preserves synthetic canary; foreground startup/shutdown rehearsed separately |
| Try It Yourself 300-word alternative comparison and matrix | `EVALUATION.md` | Worked contextual recommendation, not a live GraphQL/gRPC benchmark |
| Packaging/config/secrets/health/migration/rollback plan | `DEPLOYMENT.md`, `Dockerfile` | Specific plan; **Docker build/run, TLS, gateway and cloud rollout not executed** |
| AI OpenAPI review, at least three improvements | `EVALUATION.md`, `openapi.json` | Served JSON, operation ID, authentication and 503 contract checked in tests; not a live LLM run |

The local test suite contains **8 tests**, including capacity-exhaustion headers and expired-key reclamation.

## Boundaries

This deliberately small, disposable SQLite service does not demonstrate production MySQL compatibility, distributed rate-limiting, production monitoring/alert delivery, webhook delivery, external gateways, HTTPS certificates, load tests, browser accessibility, full GraphQL/gRPC implementations or cloud deployment. No external payments/services are invoked. It implements the assigned local fragments; the alternative technology and deployment tasks explicitly ask for designs/evaluation rather than mandatory deployments. See `DEPLOYMENT.md` for what must change before hosting user data. Docker is supplied as unexecuted packaging guidance, not certified deployment evidence. Node process graceful SIGTERM handling is local only; orchestrator behaviour is not verified.
