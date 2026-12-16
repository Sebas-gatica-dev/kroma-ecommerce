#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SCRIPT=${1:?configure.py or validate.py required}
shift
case "$SCRIPT" in configure.py|validate.py) ;; *) printf '%s\n' 'Script de configuración no admitido.' >&2; exit 2 ;; esac
if command -v python3 >/dev/null 2>&1; then
    exec python3 "$DEPLOY_ROOT/$SCRIPT" "$@"
fi
exec docker run --rm --mount "type=bind,src=$DEPLOY_ROOT,dst=/config" python:3.12-slim@sha256:09f7da3bc104798d0afb40bc08d23ab2da20a76130cec1f2ef170848f5d85217 python "/config/$SCRIPT" "$@"
