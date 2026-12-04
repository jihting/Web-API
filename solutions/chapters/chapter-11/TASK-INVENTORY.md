# Reader-task coverage

## Chapter 11
- Complete executable replacements for inline startup/db/auth/fixture placeholders (118–683): importable Koa app, real SQL schema and queries, real signed tokens, migrations and per-test temporary fixtures.
- Happy/sad integration cases for article list/create/detail and comment creation; validation, uploads, hypermedia, search secrecy, role/ownership boundaries.
- Copy/Run/Inspect/Modify/Explain (686–702): executable RED/GREEN mutations for missing role guard, published filter, title check, limit cap, and isolation failure.
- Try It Yourself (820–831): three protected endpoint-specific test files with success, auth failure, validation failure, exact shape assertions; three targeted regressions detected.
- Portfolio (779–792): setup, coverage, limitations and test strategy documented.

See README.md for setup, implementation/test mapping and supported database engines.
