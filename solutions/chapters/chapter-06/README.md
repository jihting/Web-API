# Chapter 6 — MySQL persistence and SQL-task solutions

Standalone Koa + `mysql2/promise`, no sibling chapter dependency. Requires Node.js 22+, npm, and Docker for the isolated integration rehearsal. No SQLite or in-memory persistence substitute is used.

```sh
npm ci
npm test                   # 4 input/configuration/parser tests, no database needed
npm run test:integration    # real disposable MySQL, HTTP and SQL; fails if Docker unavailable
```

## Isolated integration setup and teardown

`scripts/private-mysql.sh` creates a **new, exclusively owned** `mysql:8.4` container, database `webapi_solution_test_6`, and synthetic fixtures from `sql/001-schema.sql` then `sql/002-seed.sql`. It binds MySQL only to a random `127.0.0.1` port. There is no host data-directory mount, external service connection, existing-database fallback, or OS installation. The image may need a network pull. Initialization uses the disposable container's root account; the tested application account is reduced to SELECT/INSERT/UPDATE/DELETE on the private schema and is explicitly tested as unable to CREATE TABLE.

The shell EXIT trap removes only the generated container name, including its writable-layer data, on success or failure. If the shell is forcibly killed, inspect `docker ps -a --filter label=purpose=webapi-ch06-test` and remove **only the container created by your run**, using `docker rm -f <that-name>`. Do not remove shared services or volumes. Downloaded Docker image layers remain cached. Disposable demonstration passwords are not real credentials and must not be reused outside this fixture. MySQL emits command-line-password warnings for these local disposable setup calls.

Integration refuses direct execution without `WEBAPI_PRIVATE_TEST=1`, exact private database name and loopback host. Use the wrapper rather than supplying working-database credentials. It never resets an existing teaching database. Each run starts fresh and cleans up. `npm test` is deliberately separate: unit passes are **not** evidence that MySQL ran.

## Run the API yourself

Provision **your own new disposable database** on MySQL, apply the SQL files in order with setup credentials, then grant a separate application account SELECT/INSERT/UPDATE/DELETE on only that database. The files are fresh-setup migrations, not destructive repeatable resets: do not import over an existing schema. Configure explicitly:

```sh
DB_HOST=127.0.0.1 DB_PORT=3306 DB_NAME=your_private_schema \
DB_USER=your_restricted_user DB_PASSWORD=your_local_password PORT=3000 npm start
curl -i 'http://127.0.0.1:3000/api/v1/articles?limit=1&offset=0'
curl -i http://127.0.0.1:3000/api/v1/articles/1
curl -i -H 'Content-Type: application/json' -d '{"title":"New","body":"Durable content"}' http://127.0.0.1:3000/api/v1/articles
```

No default host/database/account/password is provided. Stop the API with Ctrl-C. This chapter's create contract accepts **title and body only**, sets draft server-side, and rejects client status changes. The collection returns published-only summaries; single-item reads include body and can retrieve drafts. This is not authorisation: authentication/ownership arrive later. PUT replaces title/body, DELETE hard-deletes. IDs must be positive safe integers; absent IDs yield 404. Limit defaults to 10/max50, offset defaults to 0; malformed/unknown query inputs yield 400.

## Reader-task inventory and verification map

Authority: `/home/jt/WebAPI/manuscript/part-02-building-the-api/chapter-06-data-modelling-and-persistence-with-mysql.md`, SHA-256 `98dd72acc0bcbf1f86a704a7939dbf9d7f80f5a7e3faed4f253ea964027f3ebb`. All 630 lines read before coding.

| Source task | Solution | Executed test |
|---|---|---|
| Core inline pool, parameterisation, async reads, CRUD, pagination (111–330) | `src/db.js`, `src/model.js`, `src/input.js`, `src/app.js` | `unit.test.js`; all six integration subtests |
| Worked/annotated schema and find/list/create/updateTitle/delete/controller (331–484) | `sql/001-schema.sql`; article model and Koa adapter; no raw driver result sent over HTTP | HTTP CRUD, hostile-looking literal data, neighbour safety; updateTitle existing/no-op/missing |
| Copy/Run at least three rows, inspect collection/item; Modify published-only query and default10/max50 numeric pagination (485–505) | `sql/002-seed.sql`, `findAll` with published WHERE and deterministic created_at/id ordering | published-only projection/pages; invalid query tests |
| Try It Yourself schema PK/3 columns/optional related table, complete INSERT/page SELECT/safe UPDATE (602–619) | `books` + `authors` FK in schema, executable three queries in `createBookModel` | `Try It Yourself complete book INSERT/page/UPDATE` |
| Portfolio keys/data layer/parameterised inputs/pagination (566–574) | article implementation plus alternate book schema and controlled book model | FK test, HTTP/SQL tests; own-client recommendation remains conceptual |
| Migration/transaction previews, optional runnable demonstrations | ordered fresh-schema/seed SQL; `createWithEvent` on one checked-out connection | atomic commit, intentional event failure rollback with complete article snapshot unchanged; FK and denied DDL |
| Error safety and persistence verification extension | caught real SQL error; another Node process and another pool read the inserted article | `actual database error is safe at HTTP boundary`; cross-process read in HTTP CRUD test |

Tests compare complete article fixture snapshots before/after invalid writes, missing operations, failed transaction and delete lifecycle. Transactions are previews, not a claim the chapter assigned a complete audit system. The FK preview is integrated into the fresh migration rather than repeated as an ALTER at every startup. No ORM is introduced. The unsafe interpolation/missing-await snippets are teaching counterexamples: corrected equivalents run here, not intentionally unsafe production routes.

## Inspect/Explain and modelling answers

- Without ORDER BY, SQL does not promise the order needed to interpret pages. A unique id tie-breaker stabilises equal timestamps.
- Placeholders bind values, keeping quote-containing text as data. They do not parameterise arbitrary column names; this package does not accept dynamic sort names.
- `execute` returns `[rows, fields]`; clients should receive selected rows, not driver metadata. `await` resolves the query before building the HTTP response.
- MySQL stores the article outside the Node process. The integration test reads a newly inserted record in a separate Node process; the Chapter 5 array cannot provide that durability. Crash recovery, backups and physical server restart are not claimed as tested.
- Book facts are title, ISBN and publication year; author facts belong in `authors`. The client supplies book content; MySQL generates id/timestamps. ISBN/title/year are bound parameters; page sizes/offsets are validated at the HTTP boundary for the article resource. A missing article becomes 404, never a successful empty driver result.
- Raw SQL makes the data boundary visible for this teaching stage. An ORM can reduce repetition but does not remove the need to validate, inspect queries or enforce least privilege. Hard deletion is simple but lacks recovery; use a justified archival/retention design in a real client project.

Parser regressions send raw malformed JSON containing a synthetic password marker over real HTTP and require a fixed `400 {"error":"Malformed JSON"}` without the marker. Oversized JSON returns sanitised `413 {"error":"Request body too large"}`. The database-free parser tests use a fail-on-access model to ensure rejection occurs before database access.

## Executed results

Node v22.22.3/npm12.0.2, actual **Oracle MySQL 8.4.13** (not MariaDB): `npm ci && npm test && npm run test:integration && npm audit --omit=dev && bash -n scripts/private-mysql.sh` exited 0. **4/4 unit/parser tests; 7/7 integration TAP tests** (one parent plus six behaviour subtests), zero skipped, audit **0 vulnerabilities**. The exact lock pins mysql2 3.26.1; an initially selected older mysql2 was replaced after audit findings. The integration fixture was created and removed successfully on each final run. No Codio/deployment/production recovery claim.
