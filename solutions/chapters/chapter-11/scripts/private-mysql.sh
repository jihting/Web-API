#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
chapter=$(basename "$PWD" | cut -d- -f2)
[[ "$chapter" == 10 || "$chapter" == 11 ]] || exit 1
name="webapi-ch${chapter}-test-$(date +%s)-$$"
cleanup() { docker rm -f "$name" >/dev/null; }
trap cleanup EXIT
root_password=disposable-root-test
app_password=disposable-app-test
marker=$(node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('hex'))")
database="webapi_solution_test_$chapter"
docker run --rm --name "$name" --label purpose="webapi-ch${chapter}-test" -e MYSQL_ROOT_PASSWORD="$root_password" -e MYSQL_DATABASE="$database" -e MYSQL_USER=solution -e MYSQL_PASSWORD="$app_password" -p 127.0.0.1::3306 -d mysql:8.4 >/dev/null
ready=0
for attempt in {1..120}; do
 if docker exec "$name" mysqladmin ping -h127.0.0.1 -usolution "-p$app_password" --silent >/dev/null 2>&1; then ready=1; break; fi
 sleep 1
done
if [[ "$ready" != 1 ]]; then docker logs "$name"; exit 1; fi
docker exec -i "$name" mysql -uroot "-p$root_password" "$database" < sql/mysql-schema.sql
printf "INSERT INTO fixture_owner VALUES('%s'); REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'solution'@'%%'; GRANT SELECT ON %s.fixture_owner TO 'solution'@'%%';\n" "$marker" "$database" | docker exec -i "$name" mysql -uroot "-p$root_password" "$database"
for table in users articles categories article_categories comments files; do
 printf "GRANT SELECT,INSERT,UPDATE,DELETE ON %s.%s TO 'solution'@'%%';\n" "$database" "$table" | docker exec -i "$name" mysql -uroot "-p$root_password"
done
export ARTICLEHUB_MYSQL_PORT="$(docker port "$name" 3306/tcp | cut -d: -f2)"
export ARTICLEHUB_MYSQL_UUID="$(docker exec "$name" mysql -uroot "-p$root_password" -Nse 'SELECT @@server_uuid')"
export ARTICLEHUB_MYSQL_MARKER="$marker" ARTICLEHUB_MYSQL_DATABASE="$database" ARTICLEHUB_MYSQL_PASSWORD="$app_password"
node --test --test-concurrency=1 test/*.test.js test/mysql.integration.js
