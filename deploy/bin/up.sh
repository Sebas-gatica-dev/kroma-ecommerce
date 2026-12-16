#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
REPO_ROOT=$(CDPATH= cd -- "$DEPLOY_ROOT/.." && pwd)
MODE=${1:-private}
case "$MODE" in private|public) ;; *) printf '%s\n' 'Uso: sh deploy/bin/up.sh [private|public]' >&2; exit 2 ;; esac
if ! git -C "$REPO_ROOT" rev-parse --verify HEAD >/dev/null 2>&1; then
    printf '%s\n' 'Se requiere una revisión Git confirmada antes de activar servicios.' >&2
    exit 1
fi
if [ -n "$(git -C "$REPO_ROOT" status --porcelain --untracked-files=normal)" ]; then
    printf '%s\n' 'El checkout tiene cambios. Validar y confirmar la revisión antes de desplegar.' >&2
    exit 1
fi
KROMA_RELEASE=$(git -C "$REPO_ROOT" rev-parse --short=12 HEAD)
export KROMA_RELEASE
sh "$DEPLOY_ROOT/bin/compose.sh" config --quiet
if [ "$MODE" = public ]; then
    sh "$DEPLOY_ROOT/bin/python.sh" validate.py --public
fi
sh "$DEPLOY_ROOT/bin/compose.sh" up -d --wait --wait-timeout 180 db wordpress
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps wpcli wp --allow-root eval-file /opt/kroma/deploy/bootstrap.php --skip-wordpress
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps wpcli wp --allow-root eval-file /opt/kroma/deploy/woocommerce.php
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps wpcli wp --allow-root eval-file /opt/kroma/deploy/initialize-shop.php
sh "$DEPLOY_ROOT/bin/compose.sh" up -d --build --wait --wait-timeout 240 storefront
if [ "$MODE" = public ]; then
    sh "$DEPLOY_ROOT/bin/compose.sh" --profile public run --rm --no-deps proxy caddy validate --config /etc/caddy/Caddyfile
    sh "$DEPLOY_ROOT/bin/compose.sh" --profile public up -d proxy
fi
umask 077
git -C "$REPO_ROOT" rev-parse HEAD > "$DEPLOY_ROOT/.local/deployed-revision"
printf '%s\n' 'Servicios iniciados. Ejecutar verify.sh y comprobar la ruta pública antes de declarar despliegue verificado.'
