#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# No fallback to any working database. Never authenticate as solution in readiness checks.
name="webapi-ch06-test-$(date +%s)-$$"
keys=$(mktemp -d)
cleanup() { docker rm -fv "$name" >/dev/null 2>&1 || true; rm -rf "$keys"; }
trap cleanup EXIT
root_password=disposable-root-test
app_password=disposable-app-test
docker run --name "$name" --label purpose=webapi-ch06-test \
  -e MYSQL_ROOT_PASSWORD="$root_password" -e MYSQL_DATABASE=webapi_solution_test_6 \
  -e MYSQL_USER=solution -e MYSQL_PASSWORD="$app_password" \
  -p 127.0.0.1::3306 -d mysql:8.4 >/dev/null
wait_for_mysql() {
  for attempt in {1..120}; do
    if docker exec "$name" mysql --protocol=TCP -h127.0.0.1 -uroot "-p$root_password" -Nse 'SELECT 1' >/dev/null 2>&1; then return; fi
    sleep 1
  done
  docker logs "$name"; return 1
}
wait_for_mysql
for sql in sql/001-schema.sql sql/002-seed.sql; do
  docker exec -i "$name" mysql -uroot "-p$root_password" webapi_solution_test_6 < "$sql"
done
printf "%s\n" "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'solution'@'%'; GRANT SELECT,INSERT,UPDATE,DELETE ON webapi_solution_test_6.* TO 'solution'@'%';" | docker exec -i "$name" mysql -uroot "-p$root_password"
# Trusted out-of-band copy, not a key requested over an unauthenticated network.
docker cp "$name:/var/lib/mysql/public_key.pem" "$keys/public-key.pem"
export DB_HOST=127.0.0.1 DB_PORT="$(docker port "$name" 3306/tcp | cut -d: -f2)"
export DB_NAME=webapi_solution_test_6 DB_USER=solution DB_PASSWORD="$app_password" WEBAPI_PRIVATE_TEST=1
export DB_SERVER_PUBLIC_KEY="$keys/public-key.pem"
COLD_PHASE=fresh node --test --test-reporter=tap test/cold-start.integration.js
docker restart "$name" >/dev/null
wait_for_mysql
# Docker may assign a different random published port after restart.
export DB_PORT="$(docker port "$name" 3306/tcp | cut -d: -f2)"
COLD_PHASE=restart node --test --test-reporter=tap test/cold-start.integration.js
node --test --test-reporter=tap test/mysql.integration.js
