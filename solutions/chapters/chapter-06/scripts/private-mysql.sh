#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# No fallback to any working database. Docker creates an exclusively owned server.
name="webapi-ch06-test-$(date +%s)-$$"
cleanup() { docker rm -f "$name" >/dev/null; }
trap cleanup EXIT
root_password=disposable-root-test
app_password=disposable-app-test
docker run --rm --name "$name" --label purpose=webapi-ch06-test  -e MYSQL_ROOT_PASSWORD="$root_password" -e MYSQL_DATABASE=webapi_solution_test_6  -e MYSQL_USER=solution -e MYSQL_PASSWORD="$app_password"  -p 127.0.0.1::3306 -d mysql:8.4 >/dev/null
ready=0
for attempt in {1..90}; do
 if docker exec "$name" mysqladmin ping -uroot "-p$root_password" --silent >/dev/null 2>&1; then ready=1; break; fi
 sleep 1
done
if [ "$ready" != 1 ]; then docker logs "$name"; exit 1; fi
# The server can be pingable during initialization; wait for final TCP listener.
for attempt in {1..60}; do
 if docker exec "$name" mysqladmin ping -h127.0.0.1 -usolution "-p$app_password" --silent >/dev/null 2>&1; then break; fi
 sleep 1
done
for sql in sql/001-schema.sql sql/002-seed.sql; do
 docker exec -i "$name" mysql -uroot "-p$root_password" webapi_solution_test_6 < "$sql"
done
printf "%s\n" "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'solution'@'%'; GRANT SELECT,INSERT,UPDATE,DELETE ON webapi_solution_test_6.* TO 'solution'@'%';" | docker exec -i "$name" mysql -uroot "-p$root_password"
export DB_HOST=127.0.0.1 DB_PORT="$(docker port "$name" 3306/tcp | cut -d: -f2)"
export DB_NAME=webapi_solution_test_6 DB_USER=solution DB_PASSWORD="$app_password" WEBAPI_PRIVATE_TEST=1
node --test test/mysql.integration.js
