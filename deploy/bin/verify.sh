#!/usr/bin/env sh
set -eu
DEPLOY_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps wpcli wp --allow-root core is-installed
sh "$DEPLOY_ROOT/bin/compose.sh" --profile tools run --rm --no-deps wpcli wp --allow-root plugin get woocommerce --field=version
sh "$DEPLOY_ROOT/bin/compose.sh" exec -T storefront node -e "fetch('http://127.0.0.1:3000/api/health',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('health');return r.json()}).then(()=>console.log('Storefront health OK')).catch(()=>process.exit(1))"
sh "$DEPLOY_ROOT/bin/compose.sh" exec -T storefront node -e "fetch('http://wordpress/wp-json/wc/store/v1/products?per_page=1',{signal:AbortSignal.timeout(15000)}).then(async r=>{if(!r.ok||!Array.isArray(await r.json()))throw Error('catalog');console.log('WordPress catalog reachable from storefront')}).catch(()=>process.exit(1))"
printf '%s\n' 'Verificación interna completa. TLS, acceso público y operaciones comerciales se registran por separado.'
