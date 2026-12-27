#!/usr/bin/env bash
# Copies the generated database types into the mobile app, which cannot import
# from outside its own folder. Run after every migration.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/artifacts/nutrition-companion/src/services/database.types.ts"
{
  echo '// Copy of /src/integrations/supabase/types.ts (generated from the database). Do not edit:'
  echo '// run `bash scripts/sync-db-types.sh` from the repository root after each migration.'
  cat "$ROOT/src/integrations/supabase/types.ts"
} > "$OUT"
