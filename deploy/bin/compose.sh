#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
export DEPLOY_ROOT
if [ ! -f "$DEPLOY_ROOT/.env" ]; then
    printf '%s\n' 'Falta deploy/.env; ejecutar configure.py en este servidor.' >&2
    exit 1
fi
exec docker compose --project-directory "$DEPLOY_ROOT" --env-file "$DEPLOY_ROOT/.env" -f "$DEPLOY_ROOT/compose.yaml" "$@"
