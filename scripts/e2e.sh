#!/usr/bin/env sh
set -eu

docker compose up -d app mail

docker compose run --rm --no-deps app sh -c '
  case "$DATABASE_URL" in
    *host.docker.internal*|*127.0.0.1*|*localhost*) ;;
    *) echo "Refusing to reset a non-local database: $DATABASE_URL" >&2; exit 1 ;;
  esac
  node ./node_modules/prisma/build/index.js migrate reset --force >/dev/null
  npm run --silent db:seed
  npm run --silent staff:create -- --name "VK Admin" --phone 9840012345 --email admin@lakshmiwoodcurving.local --password "admin-local-2026"
'

docker compose restart app >/dev/null
docker compose --profile prod up -d --build web
until [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3001/)" = "200" ]; do sleep 2; done

docker compose --profile test run --rm e2e sh -c "npm install --no-audit --no-fund --silent && (node storage-forward.mjs &) && npx playwright test $*"
