# Reader-task coverage

## Chapter 12
- Health endpoint and logging/limiter sketches (340–427): completed locally executable service using real SQL SELECT 1, request IDs, redacted structured logs and bounded single-process rate limiter with limit/remaining/reset/retry headers.
- Copy/Run/Inspect/Modify/Explain (429–435): local rehearsal closes its own disposable database to verify 503, analyses JSON log lines and exercises three-per-ten-second rate limit without stopping any OS service.
- Portfolio / Try It Yourself (503–544): contextual comparison and four-plus-criterion matrix, deployment plan covering packaging/config/secrets/health/migrations/rollback, OpenAPI and at least three AI-consumer improvements.
- Container/gateway/cloud deployment are supplied plans/configuration boundaries, not claims of external deployment. No live provider, payment, production DB or system service is touched.
See README.md for setup, implementation/test mapping and supported database engines.
