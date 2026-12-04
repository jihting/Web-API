# Chapter 6 — MySQL persistence and SQL-task solutions

Standalone Koa + `mysql2/promise`; no sibling chapter dependency. Requires Node.js **22.13 or newer**, npm, Bash, curl and a running Docker Engine accessible to your user. Run all commands from this chapter directory (`solutions/chapters/chapter-06` in the repository). Docker downloads `mysql:8.4` if needed. No host MySQL installation is required.

## 1. Install and test

```sh
npm ci
npm test
npm run test:integration
```

`npm test` runs database-free input/configuration/parser tests. `test:integration` creates and removes its own disposable Oracle MySQL container: it does **not** leave a database running for interactive use. Use the following separate setup to run the API yourself.

## 2. Create your interactive database — terminal 1

Keep this terminal open: subsequent commands use its variables. This creates a **new**, exclusively owned container and schema, not a connection to an existing database. The passwords below are disposable teaching values, not real credentials; do not reuse them elsewhere. They are visible to local Docker administrators. All data is synthetic. Docker access itself grants substantial host privileges; use your own development machine/workspace.

```sh
umask 077
mkdir -p .local-mysql
export CH6_STATE="$(mktemp -d "$PWD/.local-mysql/run-XXXXXX")"
export CH6_CONTAINER="webapi-ch06-local-$(date +%s)-$$"
export CH6_ROOT_PASSWORD=disposable-root-local
export DB_HOST=127.0.0.1 DB_NAME=webapi_ch06_local
export DB_USER=solution DB_PASSWORD=disposable-app-local
export DB_SERVER_PUBLIC_KEY="$CH6_STATE/public-key.pem"
docker run --name "$CH6_CONTAINER" --label purpose=webapi-ch06-local   -e MYSQL_ROOT_PASSWORD="$CH6_ROOT_PASSWORD" -e MYSQL_DATABASE="$DB_NAME"   -e MYSQL_USER="$DB_USER" -e MYSQL_PASSWORD="$DB_PASSWORD"   -p 127.0.0.1::3306 -d mysql:8.4
```

The output is a container ID. Only a random **loopback** port is published. There is no host data-directory mount. The server owns an anonymous Docker data volume until you explicitly remove it during cleanup.

Wait for the final TCP server, using **root only**. Do not use the application account for readiness checks: that would warm MySQL's authentication cache and conceal a first-login defect.

```sh
ch6_wait() {
  for attempt in {1..120}; do
    if docker exec "$CH6_CONTAINER" mysql --protocol=TCP -h127.0.0.1       -uroot "-p$CH6_ROOT_PASSWORD" -Nse 'SELECT 1' >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  docker logs "$CH6_CONTAINER"
  return 1
}
ch6_wait
```

Continue only if that succeeds. Initialisation can take a minute or two. On timeout inspect the logs and stop here; do not import into a partly initialised server.

Import both files in order and restrict the application account. Run this block **once for the fresh container**, not again after a restart. The Docker image created the database/account from the explicit `MYSQL_DATABASE`, `MYSQL_USER` and `MYSQL_PASSWORD` settings above.

```sh
docker exec -i "$CH6_CONTAINER" mysql -uroot "-p$CH6_ROOT_PASSWORD" "$DB_NAME" < sql/001-schema.sql && docker exec -i "$CH6_CONTAINER" mysql -uroot "-p$CH6_ROOT_PASSWORD" "$DB_NAME" < sql/002-seed.sql && printf '%s\n' "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'solution'@'%'; GRANT SELECT,INSERT,UPDATE,DELETE ON webapi_ch06_local.* TO 'solution'@'%';" |   docker exec -i "$CH6_CONTAINER" mysql -uroot "-p$CH6_ROOT_PASSWORD"
```

Continue only if all commands succeed. Password-on-command-line warnings are expected for these disposable local setup calls. No existing host database or root authentication setting is changed. The application account can manipulate data in this one schema, but cannot create/drop tables or administer users.

Copy the server's **public** RSA key directly through Docker, a trusted local administration channel, and discover the published port. Never copy its private key or obtain a replacement public key from an untrusted network connection.

```sh
docker cp "$CH6_CONTAINER:/var/lib/mysql/public_key.pem" "$DB_SERVER_PUBLIC_KEY"
export DB_PORT="$(docker port "$CH6_CONTAINER" 3306/tcp | cut -d: -f2)"
docker exec "$CH6_CONTAINER" mysql -uroot "-p$CH6_ROOT_PASSWORD" -Nse   "SELECT COUNT(*) FROM webapi_ch06_local.articles; SHOW GRANTS FOR 'solution'@'%';"
```

Expected: row count `3`, `USAGE` on `*.*` (no global privileges), and SELECT/INSERT/UPDATE/DELETE on `webapi_ch06_local.*`. The key path and other local files are ignored by Git.

The pool uses `DB_SERVER_PUBLIC_KEY` to pin the RSA key for `caching_sha2_password` full authentication. Untrusted public-key retrieval remains disabled; the authentication plugin is not downgraded. This **local-only** route protects the password exchange but does not encrypt SQL traffic. Remote/production connections require verified TLS and a separate deployment configuration. This chapter rejects non-loopback database hosts.

## 3. Start the API — terminal 1

```sh
PORT=3000 npm start
```

Keep it running in the foreground. Expect a JSON log containing `"port":3000`. If port 3000 is occupied, stop the other process you own or choose another free port and adjust every URL below. The API binds only to `127.0.0.1`.

## 4. Try requests — terminal 2

Open a **second terminal**. No database variables or sibling chapter are needed here.

```sh
curl --fail-with-body -i 'http://127.0.0.1:3000/api/v1/articles?limit=1&offset=0'
curl --fail-with-body -i http://127.0.0.1:3000/api/v1/articles/1
curl --fail-with-body -i -H 'Content-Type: application/json'   -d '{"title":"New","body":"Durable content"}' http://127.0.0.1:3000/api/v1/articles
```

Expect 200 with `Published B`, 200 with the seeded `Draft` and its body, then 201 with the new draft and its generated ID (normally 4 in a fresh setup). Record that ID. The collection intentionally lists **published-only** summaries; new drafts are visible via `/api/v1/articles/<id>`, not the collection.

Create accepts **title and body only**, sets draft server-side, and rejects client status changes. Single-item reads can retrieve drafts. This is not authorisation: authentication/ownership arrive later. PUT replaces title/body; DELETE hard-deletes. IDs must be positive safe integers; absent IDs yield 404. Limit defaults to 10/max50, offset defaults to 0; malformed/unknown query inputs yield 400.

## 5. Restart and check persistence — terminal 1

Stop **only the API** with Ctrl-C. Keep the terminal and variables. Restart the same database container, wait as root, and rediscover its port (Docker can change the random mapping). **Do not recreate the container or reimport SQL.** Its public key and data remain in the same volume.

```sh
docker restart "$CH6_CONTAINER"
ch6_wait
export DB_PORT="$(docker port "$CH6_CONTAINER" 3306/tcp | cut -d: -f2)"
PORT=3000 npm start
```

In terminal 2, GET `/api/v1/articles/<id>` using the ID from your POST: expect 200 with `New` / `Durable content`. This checks both stored data and cold application login after MySQL restart. A Node-only restart uses the same `npm start` command and needs no database provisioning.

## 6. Shutdown and remove your disposable data — terminal 1

Stop the API with Ctrl-C. The next commands **permanently delete only this run's disposable database and local public-key folder**. Run them only when you no longer need its data.

```sh
docker rm -fv "${CH6_CONTAINER:?Keep the original terminal variables}"
rm -r -- "${CH6_STATE:?Keep the original terminal variables}"
unset DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD DB_SERVER_PUBLIC_KEY
unset CH6_CONTAINER CH6_STATE CH6_ROOT_PASSWORD
```

The `-v` removes this container's anonymous database volume too. The downloaded image stays cached. If you close the original terminal or interrupt setup, inspect `docker ps -a --filter label=purpose=webapi-ch06-local` and `docker inspect <your-exact-container-name>`; remove only your own run with `docker rm -fv <your-exact-container-name>`. Never remove all containers or prune shared volumes. Reopen a **fresh** setup for another session rather than guessing lost credentials or importing over existing data.

## Automated cold-start regression

`npm run test:integration` uses a separate uniquely named container labelled `purpose=webapi-ch06-test`, database `webapi_solution_test_6`, and no working-database fallback. Readiness and provisioning authenticate only as root. Before the first successful application login, the test proves an unpinned connection fails with `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` and a wrong pinned key is rejected. It then requires HTTP 200 using the trusted key and creates an article through HTTP. The wrapper really restarts MySQL, refreshes the published port, repeats both negative probes while the cache is cold, and requires HTTP access to the surviving article. The existing CRUD/SQL/transaction/privilege suite runs afterwards.

The EXIT trap removes only its own container **and anonymous volume**, plus the temporary public-key directory, on success/failure. If forcibly killed, inspect the `webapi-ch06-test` label and remove only the exact container from your run with `docker rm -fv <that-name>`. Direct integration-test execution refuses non-private database settings; use the wrapper. Database-free unit passes alone do not establish MySQL correctness.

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
- MySQL stores the article outside the Node process. The integration test reads a newly inserted record in a separate Node process; the Chapter 5 array cannot provide that durability. The cold-start regression also restarts the database container and checks committed data; backups and crash recovery are separate concerns.
- Book facts are title, ISBN and publication year; author facts belong in `authors`. The client supplies book content; MySQL generates id/timestamps. ISBN/title/year are bound parameters; page sizes/offsets are validated at the HTTP boundary for the article resource. A missing article becomes 404, never a successful empty driver result.
- Raw SQL makes the data boundary visible for this teaching stage. An ORM can reduce repetition but does not remove the need to validate, inspect queries or enforce least privilege. Hard deletion is simple but lacks recovery; use a justified archival/retention design in a real client project.

Parser regressions send raw malformed JSON containing a synthetic password marker over real HTTP and require a fixed `400 {"error":"Malformed JSON"}` without the marker. Oversized JSON returns sanitised `413 {"error":"Request body too large"}`. The database-free parser tests use a fail-on-access model to ensure rejection occurs before database access.

## Verification commands

```sh
npm test
npm run test:integration
npm audit --omit=dev
bash -n scripts/private-mysql.sh
```

The lockfile pins mysql2 3.26.1. The integration output prints the actual Oracle MySQL version and TAP results separately for fresh authentication, restarted authentication, and the existing six-behaviour persistence suite. Missing Docker or a failed database setup is an error, never a skipped passing database run.
