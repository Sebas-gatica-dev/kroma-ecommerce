#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
printf '%s\n' 'OpenCode usa la configuración y el proveedor que el operador conecte; no cambia de modelo automáticamente.'
exec sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm -it code-tools npm exec --yes --package @opencode/cli@2.0.21 -- opencode --standalone /repo
