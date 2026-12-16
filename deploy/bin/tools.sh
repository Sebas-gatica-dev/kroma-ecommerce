#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps code-tools "$@"
