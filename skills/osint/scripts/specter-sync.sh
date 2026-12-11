#!/bin/bash
# SPECTER OSINT Dossier Sync Wrapper
# Usage: bash skills/osint/scripts/specter-sync.sh [--check|--lookup "<q>"|--input <file> ...]

set -euo pipefail

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
exec node "$SKILL_DIR/scripts/specter-sync.mjs" "$@"
