# Deployment plan — not an executed deployment

## Local scope and production gate

The supplied Dockerfile packages the **disposable operations demo**, not a persistent publishing service. `src/index.js` always creates a new private temporary SQLite fixture and deletes it on graceful shutdown. There is intentionally no way to point the demonstration at an existing user database. Do not host real data in this entry point. A production implementation must first supply its separately reviewed persistent MySQL adapter, migrations, backups and domain routes. Rehearse the target SQL dialect; do not copy PostgreSQL TRUNCATE syntax from the book's sketch into MySQL.

## Packaging (unexecuted Docker commands)

```sh
docker build -t articlehub-ops:local .
# API_SECRET must already be exported from an approved secret source.
# Passing only its variable name avoids putting the secret value into shell history.
docker run --rm --name articlehub-ops --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=16m --cap-drop=ALL \
  --security-opt no-new-privileges -e API_SECRET \
  -e RATE_LIMIT=100 -e RATE_WINDOW_MS=60000 \
  -p 127.0.0.1:3000:3000 articlehub-ops:local
```

Runtime is non-root Node 22, production-only exact-lockfile installation, no development/test files, writable bounded tmpfs only. Supply API_SECRET >=32 characters at runtime; startup refuses missing/short values in production. No real secret is included in `.env.example`. The base tag is illustrative; a release process must pin an approved **digest** after vulnerability review, not invent one in documentation. The container healthcheck uses the real SQL readiness route. Docker build, runtime tmpfs permissions and health transitions were **not executed** in this task; local Node execution is the evidence boundary.

## Configuration, TLS and secrets

Separate development, test, staging and production credentials/networks. Commit names and validation, not secret values. Use the deployment platform's encrypted secret injection and rotate credentials with an overlap/rollback plan. Do not expose metrics externally or send operator secrets to AI tools. The example operator key is a bounded service credential, not a full multi-user authentication system.

Put a maintained reverse proxy in front, terminate HTTPS there, redirect or reject plaintext public access, and restrict direct backend access by private network/firewall. Keep Koa proxy trust disabled until the trusted hop topology is explicit. Do not trust arbitrary X-Forwarded-For or identity headers. The gateway must strip untrusted forwarded fields, enforce body/time limits and route only intended public paths. App-level authorisation remains required even if gateway authentication is added. Certificates, domain/DNS and gateway policies are a future authorised staging rehearsal, not configured on this host.

## Health, logs and rate limits

- Liveness should answer whether the process/event loop can run; readiness must check SQL (as the local SELECT 1 does). Keep production health on an **internal isolated listener** not subject to public quotas; this tiny demo deliberately shares one limiter to make the exercise observable.
- Single-instance in-memory fixed-window counters are for learning. Before multiple replicas, use a shared bounded atomic store or gateway policy; otherwise each replica grants a separate allowance and restarts reset state. Define authenticated identity versus IP fairness and burst allowance. Never derive identity from an unverified header.
- Collect structured logs with request IDs, template routes, status and duration; avoid payloads, token-bearing query strings and passwords. Retain only what is needed, restrict operator access and define deletion periods.
- Proposed monitoring: request counts, error rate, latency histograms/p95, DB readiness/query latency, limiter hits and storage pressure. The local code provides counts/mean timing only, **not** a Prometheus exporter or genuine p95. Add histogram instrumentation before claiming percentile SLOs. Proposed alert: server errors >1% over five minutes with a minimum volume; page the named on-call owner for DB unavailability, not every 404.

## Migration, rollout and rollback

1. CI clean-installs lockfile and runs tests, configuration checks and dependency audit. Require failures to block promotion; never put production secrets in untrusted pull-request jobs.
2. Build an immutable reviewed image, scan it and record digest. Registry push is a separate authorised release action.
3. Backup production database and private objects, record schema version, and verify a restore into a dedicated isolated staging instance. A backup without restore evidence is insufficient.
4. Apply **expand-only** versioned migrations on staging, rehearse upgrade twice/idempotence and verify FK relationships/canary preservation. The local `schema_migrations` table and repeat-migration test illustrate this, but do not verify a MySQL migration engine.
5. Start candidate beside previous release on a private network. Check readiness, credentials/permissions and smoke tests before shifting traffic. Pause or abort if failures or latency exceed the agreed gates.
6. For application failure, return traffic to the previous immutable digest, verify its health and run permission smoke tests. Do not automatically run destructive down migrations. Keep old/new versions compatible with expanded schema. If data migration corrupts state, stop writes and use the reviewed restore/runbook; coordinate recovery with the business owner.
7. Stop the old instance with SIGTERM; allow request drain, then force termination after the platform timeout. Local entrypoint handles SIGTERM and closes its own DB/files; orchestrator rolling/draining semantics remain untested.

## Cost and feasibility

No cloud quote or payment is implied. Planning assumptions: one small instance, managed SQL, private object storage, backups and gateway/TLS; staff operations and incident response often outweigh the small traffic bill. Obtain current region-specific quotes, included backup/egress limits and institutional procurement approval before a funding decision. Budget training and staging time explicitly. A two-developer moderate-traffic service does not yet justify Kubernetes, a service mesh or a paid AI integration.
