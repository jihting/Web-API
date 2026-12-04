# Worked evaluation: a small community publishing service

## REST versus GraphQL (approximately 300 words, excluding matrix)

The proposed service publishes local articles, lets registered readers comment, and gives volunteer editors moderation tools. Its two JavaScript developers maintain a Vue website and expect thousands of daily requests. The priority is dependable public reading with private drafts, not an unrestricted data-exploration platform. The following scores are contextual judgements, not measured performance results.

REST with OpenAPI is recommended. Familiar HTTP methods and resource URLs let the team deliver useful endpoints without first learning a resolver architecture. Public article representations can use ordinary HTTP validators; separate paginated comment collections prevent large responses. OpenAPI provides machine-readable contracts for external clients and keeps validation, permissions and errors explicit. REST can require several round-trips for an article page, but embedding compact author and category summaries reduces that cost without returning every comment.

GraphQL's strongest benefit is flexible selection: a client can request title, author name and the first five comments together. This becomes attractive if future mobile clients need substantially different projections, or measured latency shows multi-request views are a real problem. It does not remove the need for authorisation: every resolver path must independently avoid leaking drafts and moderation data. Query depth, breadth, batching and cost limits create operational work that this small team cannot currently justify. GraphQL queries may use GET as well as POST; caching is possible, but ordinary resource-level HTTP caching is less straightforward. A client library is useful, not mandatory.

The principal risk of the recommendation is underestimating future client diversity. Mitigate that by instrumenting article-page latency and keeping domain services separate from transport handlers so a focused GraphQL facade can be added later. Another risk is mistaking local success for production readiness: SQLite demonstrations do not establish MySQL behaviour or cloud reliability. Before hosting, verify the target database, gateway and restore procedure. Success should mean fewer than one percent server errors and p95 public-list latency below 500 ms under a defined staging workload, alongside tested permission boundaries. These are proposed acceptance targets, not achieved service-level measurements.

| Criterion (1 poor, 5 strong) | Weight | REST | GraphQL | Rationale |
|---|---:|---:|---:|---|
| Existing team skill | 30% | 5 | 2 | Avoid retraining during initial delivery |
| Browser interoperability | 20% | 5 | 4 | Both work through fetch; REST simpler existing tooling |
| Public HTTP caching | 20% | 5 | 3 | Resource validators fit public reads |
| Flexible projections / round trips | 15% | 3 | 5 | GraphQL wins varied nested views |
| Operational simplicity | 15% | 4 | 2 | Resolver cost/complexity controls add work |
| Weighted score | 100% | **4.55** | **3.05** | Judgements depend on this team/context |

## Recommendation, risks, next steps, success

1. **What:** Koa REST with OpenAPI, explicit resource permissions, bounded collections and one reverse proxy.
2. **Why:** fits existing skills, moderate traffic and public browser readers; avoids spending the volunteer budget on unnecessary platforms.
3. **Risks:** single-instance availability, private-file leakage, migration failure, in-memory limiter resets. Mitigate with backups/restoration drill, private storage, tested permissions, staging migrations and shared limiter before scaling out.
4. **Next steps:** week 1 verify MySQL adapter/migrations and staging data isolation; week 2 build image and configure TLS/gateway/secrets; week 3 rehearse staging restore, deploy/rollback and representative load; week 4 make a go/no-go decision against acceptance evidence. No account creation or deployment was performed for this solution.
5. **Measures:** proposed 99.9% monthly availability, p95 list <500 ms, server error rate <1%, no detected unauthorised writes in the security suite; define sample size, exclusion rules and alert owner before interpreting them. Local tests do not establish these production measures.

## AI-consumer OpenAPI review and concrete improvements

The original fragments did not provide a discoverable machine contract. This package supplies `GET /openapi.json` describing only its real operations.

1. **Discovery and stable operations:** named `getReadiness`, `getSpecification` and `getMetrics`; documented methods/paths and local server URL. A production service must publish the external HTTPS URL and document article/comment pagination independently rather than pretend this operations slice contains the full domain.
2. **Permissions:** metrics explicitly declares HTTP Bearer security while public health/spec use empty security arrays. A model's request, OpenAPI declaration or forwarded role header never confers authority; middleware enforces the credential. Keep credentials and private response bodies away from unapproved model providers.
3. **Response and error shapes:** explicit required fields, types and ISO timestamps; describe health's 503 shape separately from generic structured errors. Include 401/429/503, no misleading 200-error bodies. Before production, add worked examples and exhaustive request/response schema validation against the selected OpenAPI toolchain.
4. **Backoff and limits:** document fixed-window semantics and limit/remaining/reset headers, plus delay-seconds Retry-After. A deterministic client should wait on 429, cap retries and not aggressively explore unknown endpoints.
5. **Trust and scope:** route discovery does not mean approval for writes. Any future tool adapter must allow-list operations, carry server-authenticated identity and request user confirmation for irreversible actions. Webhooks need signing, event IDs/replay defence and retry policy if introduced; they are a conceptual preview, not a task implemented here.

OpenAPI is tested as served JSON with expected operation IDs, responses and security. No external AI provider, autonomous client, live GraphQL implementation or accessibility audit was run. These are honest remaining boundaries, not failures hidden by mocked assertions.
