#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
umask 077
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST="$DEPLOY_ROOT/.local/backups/$STAMP"
mkdir -p "$DEPLOY_ROOT/.local/backups"
mkdir "$DEST"
RUNNING=$(sh "$DEPLOY_ROOT/bin/compose.sh" ps --services --status running)
WAS_WORDPRESS=0
WAS_STOREFRONT=0
printf '%s\n' "$RUNNING" | grep -qx wordpress && WAS_WORDPRESS=1 || true
printf '%s\n' "$RUNNING" | grep -qx storefront && WAS_STOREFRONT=1 || true
restore_services() {
    if [ "$WAS_WORDPRESS" -eq 1 ]; then sh "$DEPLOY_ROOT/bin/compose.sh" start wordpress; fi
    if [ "$WAS_STOREFRONT" -eq 1 ]; then sh "$DEPLOY_ROOT/bin/compose.sh" start storefront; fi
}
trap restore_services EXIT
trap 'exit 1' HUP INT TERM
printf '%s\n' 'Backup: se detienen temporalmente WordPress/storefront para conservar coherencia entre base y medios.'
sh "$DEPLOY_ROOT/bin/compose.sh" stop --timeout 30 storefront wordpress
sh "$DEPLOY_ROOT/bin/compose.sh" exec -T db mariadb-dump --defaults-extra-file=/run/secrets/kroma-backup.cnf --single-transaction --quick --routines --triggers kroma > "$DEST/database.sql"
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps --entrypoint tar wpcli -C /var/www/html/wp-content -czf - . > "$DEST/wp-content.tar.gz"
(cd "$DEST" && sha256sum database.sql wp-content.tar.gz > SHA256SUMS)
git -C "$DEPLOY_ROOT/.." rev-parse HEAD > "$DEST/source-revision"
printf '%s\n' 'Backup completo; contiene datos sensibles y permanece privado en deploy/.local/backups/.'
