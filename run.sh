#!/usr/bin/env bash
# One-command way to run FitCheck locally: installs deps, starts the API
# server and the frontend dev server together, and opens the app in a browser.
set -e
set -m # give each backgrounded job its own process group, so cleanup can kill it and its children together

cd "$(dirname "$0")"

PORT_API="${PORT_API:-8080}"
PORT_WEB="${PORT_WEB:-20978}"

# This project targets Node 24 (see .replit). Vite 7 requires Node >=20.19 or
# >=22.12 and fails at runtime on older Node 20.x, so prefer an nvm-installed
# Node 24/22 over an older system default if one's available.
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  \. "$HOME/.nvm/nvm.sh"
  nvm use 24 >/dev/null 2>&1 || nvm use 22 >/dev/null 2>&1 || true
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 22 ] 2>/dev/null; then
  echo "Warning: running Node $(node --version 2>/dev/null). This project needs Node >=20.19 (or >=22.12+) for Vite 7 — if the frontend fails to start, install Node 22+ (e.g. via nvm)." >&2
fi

# Use pnpm if it's installed, otherwise run the version this repo pins through
# npx, which comes with Node.
if command -v pnpm >/dev/null 2>&1; then
  PNPM="pnpm"
else
  PNPM="npx --yes $(node -p 'require("./package.json").packageManager')"
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
  echo "Open .env, set MONGODB_URI (and optionally OPENROUTER_API_KEY), then run ./run.sh again."
  exit 1
fi

# Read .env as plain text. Sourcing it as a script would cut an Atlas address
# short at the "&" in "?retryWrites=true&w=majority".
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%$'\r'}"
  line="${line#export }"
  [[ "$line" =~ ^([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=[[:space:]]*(.*)$ ]] || continue
  key="${BASH_REMATCH[1]}"
  value="${BASH_REMATCH[2]}"
  value="${value%"${value##*[![:space:]]}"}"
  if [[ "$value" =~ ^\"(.*)\"$ || "$value" =~ ^\'(.*)\'$ ]]; then
    value="${BASH_REMATCH[1]}"
  fi
  export "$key=$value"
done < .env

if [ -z "$MONGODB_URI" ]; then
  echo "MONGODB_URI is not set in .env — add your MongoDB connection string and re-run ./run.sh." >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies (first run only, this can take a minute)..."
  $PNPM install
fi

echo "Checking the database (adds the starter catalog if it's empty)..."
if ! $PNPM --filter @workspace/scripts run seed-mongo --if-empty; then
  echo "Could not reach the database. Check MONGODB_URI in .env, and that the database is running and allows your IP address." >&2
  exit 1
fi

echo "Starting API server on port $PORT_API..."
(cd artifacts/api-server && node build.mjs)
# Run node directly rather than through pnpm, so stopping this script stops the
# server itself on every system.
(cd artifacts/api-server && PORT="$PORT_API" exec node --enable-source-maps dist/index.mjs) &
API_PID=$!

cleanup() {
  echo ""
  echo "Shutting down..."
  kill -- "-$API_PID" 2>/dev/null || kill "$API_PID" 2>/dev/null || true
  wait "$API_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Waiting for the API server to be ready..."
API_READY=""
for _ in $(seq 1 60); do
  # Checked first: another program on the same port could answer the request below.
  kill -0 "$API_PID" 2>/dev/null || break
  if [ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT_API/api/healthz" 2>/dev/null)" = "200" ]; then
    API_READY=1
    echo "API server is up."
    break
  fi
  sleep 1
done
if [ -z "$API_READY" ]; then
  echo "The API server did not start, so the app would have no data. The error is above. If port $PORT_API is taken, try: PORT_API=8090 ./run.sh" >&2
  exit 1
fi

URL="http://localhost:$PORT_WEB"
(
  sleep 3
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1
  elif command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -c "Start-Process '$URL'" >/dev/null 2>&1
  fi
) &

echo ""
echo "FitCheck is starting at $URL — it'll open in your browser automatically."
echo "Press Ctrl+C to stop everything."
echo ""

cd artifacts/fitcheck
PORT="$PORT_WEB" API_PROXY_PORT="$PORT_API" node node_modules/vite/bin/vite.js --host 0.0.0.0
