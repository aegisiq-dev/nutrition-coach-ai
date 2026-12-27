#!/usr/bin/env bash
# Builds a web export of artifacts/nutrition-companion for the Lovable preview.
# Metro cannot follow this sandbox's symlinked node_modules, so the app is
# copied to /tmp, installed there with a flat node_modules, and exported.
set -euo pipefail

SRC="$(cd "$(dirname "$0")/.." && pwd)/artifacts/nutrition-companion"
WORK=/tmp/nc-build
OUT=/tmp/nc-web

# The backend's public address and key are in the repository's .env under their
# web names; the app reads them as EXPO_PUBLIC_*. Both are safe to ship.
ROOT_ENV="$SRC/../../.env"
if [ -f "$ROOT_ENV" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ROOT_ENV"
  set +a
  export EXPO_PUBLIC_SUPABASE_URL="${VITE_SUPABASE_URL:-}"
  export EXPO_PUBLIC_SUPABASE_ANON_KEY="${VITE_SUPABASE_PUBLISHABLE_KEY:-}"
fi

mkdir -p "$WORK"
# Refresh sources without touching the installed node_modules.
find "$WORK" -mindepth 1 -maxdepth 1 ! -name node_modules ! -name bun.lock -exec rm -rf {} +
tar -C "$SRC" --exclude=node_modules --exclude=dist --exclude=.expo -cf - . | tar -xf - -C "$WORK"

cd "$WORK"
if [ ! -d node_modules ] || [ package.json -nt node_modules ]; then
  bun install --linker=hoisted
  touch node_modules
fi

# Metro caches bundled files without noticing a changed EXPO_PUBLIC_* value,
# so the cache is cleared whenever the environment differs from the last build.
ENV_SIG="$( (env | grep '^EXPO_PUBLIC_' | sort; cat .env 2>/dev/null) | sha256sum | cut -d' ' -f1)"
CLEAR=""
if [ "$(cat /tmp/nc-build.env-sig 2>/dev/null)" != "$ENV_SIG" ]; then CLEAR="--clear"; fi

rm -rf "$OUT.next"
CI=1 EXPO_NO_TELEMETRY=1 ./node_modules/.bin/expo export --platform web --output-dir "$OUT.next" $CLEAR
echo "$ENV_SIG" > /tmp/nc-build.env-sig
rm -rf "$OUT"
mv "$OUT.next" "$OUT"
