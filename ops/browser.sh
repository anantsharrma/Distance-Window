#!/usr/bin/env bash
set -euo pipefail
for file in schema.sql database/room_packages.sql; do
    npx wrangler d1 execute distance-window-db --local --file="$file" >/dev/null
done
log="$(mktemp)"
pywrangler dev --local --port 18742 --test-scheduled >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT
for i in {1..60}; do
    if curl -fsS --max-time 3 http://localhost:18742/api/health >/dev/null 2>&1; then break; fi
    if ! kill -0 "$pid" || [[ "$i" == 60 ]]; then tail -50 "$log"; exit 1; fi
    sleep 2
done
curl -fsS --max-time 30 'http://localhost:18742/cdn-cgi/handler/scheduled?cron=7,22,37,52%20*%20*%20*%20*' | grep -qx ok
python ops/smoke.py --local --expected --browser
python tests/home_tour.py
python tests/reliability.py
