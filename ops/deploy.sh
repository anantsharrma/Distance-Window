#!/usr/bin/env bash
set -euo pipefail
# Secrets are available only to this trusted production step.
secrets_json="$(npx wrangler secret list --name distance-window)"
if ! jq -e 'any(.[]; .name == "PUSH_PRIVATE_JWK")' <<< "$secrets_json" >/dev/null; then
    node -e 'const {privateKey}=require("node:crypto").generateKeyPairSync("ec",{namedCurve:"P-256"});process.stdout.write(JSON.stringify(privateKey.export({format:"jwk"})))' | npx wrangler secret put PUSH_PRIVATE_JWK --name distance-window
fi
for file in schema.sql database/room_packages.sql; do
    npx wrangler d1 execute distance-window-db --remote --file="$file"
done
python ops/rollout.py deploy
