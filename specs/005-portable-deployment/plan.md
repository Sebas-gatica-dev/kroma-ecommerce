# Plan

## Estrategia

Separar código, estado privado y datos de la VPS. `deploy/compose.yaml` usa volúmenes propios, loopback y un proyecto distinto de `kroma` local. El storefront se construye dentro de Linux con Next standalone; no se copia `.next` de Windows. Los datos WooCommerce y uploads remotos se conservan en volúmenes, y los mu-plugins proceden de la revisión de código.

| Requisito | Contrato o cambio | Comprobación |
| --- | --- | --- |
| RF-01 | Dockerfile multietapa, Compose e imágenes fijadas | Build real, salida standalone y validación Compose sin secretos. |
| RF-02 | `configure.py`, bootstrap WP y cuenta de catálogo nueva | Tests Linux de secretos/negativos y bootstrap remoto nuevo sin SDD-TEST. |
| RF-03 | `backup.sh`, hashes/revisión y recuperación aislada documentada | Snapshot real cuando existan datos; restauración pendiente hasta ejecutarla. |
| RF-04 | Checkout limpio, etiqueta de imagen y `.local/deployed-revision` | Commit remoto, contenedores saludables, `/api/health` y catálogo. |
| RF-05 | Perfil `code-tools`, wrappers y CLI manual compartida | `npm ci`, `figma-cycle --help` y ciclo importado en Linux. |
| RF-06 | Manifiesto por entorno | Comandos/versiones observados, sin asumir igualdad con Windows. |
| RF-07 | Skill SSH sanitizada | Host checking estricto, destino corroborado y registros sin credenciales. |
| RF-08 | Puertos loopback y proxy opcional | Inspección de bindings y acceso por túnel, sin cambios al proxy compartido. |

## Secuencia

1. Validar localmente código, composición, scripts, secretos e imagen de aplicación.
2. Confirmar destino/ruta/revisión y efectos según la autorización vigente; reconocer recursos y puertos mediante lectura acotada.
3. Crear checkout nuevo del repositorio autorizado y generar configuración propia del servidor, sin trasladar `.env` ni datos locales.
4. `up.sh private`: WordPress/MariaDB, bootstrap/Woo/páginas/catálogo vacío, build storefront y health. No se inicia Caddy.
5. Verificar por red interna y por túnel; registrar commit/versiones. Preparar herramientas Node y probar el ciclo manual con evidencia autorizada.
6. Antes de actualizaciones sobre datos existentes, respaldar y evaluar la compatibilidad de la migración. La reversión de código no restaura por sí misma la base.

## Contratos

- Proyecto Compose estable `kroma-vps`; puertos privados `13000` y `18180`. Los otros proyectos Docker no se detienen.
- `WOOCOMMERCE_URL=http://wordpress` es lectura interna del storefront; `WOOCOMMERCE_PUBLIC_URL` mantiene la URL de medios/cuenta/carrito que abre el navegador a través del túnel o dominio.
- Secretos generados con Python `secrets`, archivos 0600 y directorio privado. La configuración no se sobrescribe ni se imprime.
- `wpcli` corre como root dentro de su contenedor con `--allow-root` para leer el bootstrap host-owned 0600; no requiere sudo ni herramientas PHP globales.
- Páginas Woo y operador se crean solo para una instalación nueva. Staging conserva noindex y habilita páginas por túnel, sin medios de pago ni fixtures.
- Node Linux observado 24.22.3, host Windows 24.18.0: diferencia declarada, misma línea soportada y lockfiles. Caddy 2.11.9 solo para futuro perfil público.

## Operación y reversión

`down.sh` detiene los servicios propios conservando volúmenes. `backup.sh` detiene brevemente WordPress/storefront para coherencia DB/medios, conserva hashes y revisión y reactiva solo los que estaban ejecutándose. Los backups son privados y no están cifrados por el script; deben custodiarse según su sensibilidad. No hay restauración automática sobre datos activos.

Ante timeout remoto de una operación con efectos, inspeccionar estado/revisión antes de repetir. No cambiar credencial, host, proveedor ni modelo como recuperación implícita. Las instrucciones de [operación VPS](../../docs/vps-deployment.md) establecen comandos, límites y fuentes.
