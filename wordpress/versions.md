# Versiones observadas del entorno local

Fecha de comprobación: **2026-11-29**. Entorno: Docker Desktop en Windows, proyecto Compose `kroma`. Estas son versiones efectivamente instaladas, no versiones previstas. Next.js no forma parte de T-02.

| Componente | Fuente | Valor observado | Comando o evidencia |
| --- | --- | --- | --- |
| WordPress | Imagen oficial `wordpress:php8.3-apache` | **7.1.5** | `wordpress/bin/wp.ps1 core version` |
| WooCommerce | Plugin oficial `woocommerce`, instalación fijada a la estable consultada | **11.3.1**, activo | `wordpress/bin/wp.ps1 plugin list '--fields=name,version,status'` y salida de instalación/activación |
| PHP | Imagen oficial web y WP-CLI, línea 8.3 | **8.3.37** | `wordpress/bin/wp.ps1 eval 'echo PHP_VERSION;'` |
| MariaDB | Imagen oficial `mariadb:11.4`, línea LTS | **11.4.14-MariaDB-ubu2404** | `wordpress/bin/wp.ps1 eval 'global $wpdb; echo $wpdb->get_var("SELECT VERSION()");'` |
| WP-CLI | Imagen oficial `wordpress:cli-php8.3` | **2.12.0** | `wordpress/bin/wp.ps1 cli version` |
| Docker Engine | Docker Desktop | **29.6.1** | `docker info --format '{{.ServerVersion}}'` |
| Docker Compose | Plugin local | **v5.3.0** | `docker compose version` |
| Node.js | Host Windows | **v24.18.0** | `node --version` |
| Next.js | T-03 pendiente | **No instalado** | No existe aplicación storefront en esta entrega |

Los comandos PowerShell con listas separadas por comas requieren comillas alrededor del argumento completo, como en `--fields`.

## Imágenes fijadas por digest

Se consultaron las líneas oficiales con `docker pull` antes de instalar; los tres pulls informaron imagen actualizada y los siguientes digests. `compose.yaml` conserva tanto la línea legible como el digest para repetir esta instalación sin depender de un tag mutable.

| Servicio | Imagen y digest |
| --- | --- |
| `wordpress` | `wordpress:php8.3-apache@sha256:5514072bf6fadd563e98959724880fbc0afb99455a8644e878d373aabf7706d5` |
| `wpcli` | `wordpress:cli-php8.3@sha256:fc50189ac8d3256891d0d964f8d80cf62189eb6262f53c7fd8bfc40debd71029` |
| `db` | `mariadb:11.4@sha256:3142de550b6cd60c30636e2b260eb2f923fe10a5675e88dc86a8ea09eacda8c5` |

Comprobación: `docker image inspect wordpress:php8.3-apache wordpress:cli-php8.3 mariadb:11.4` seleccionando solamente `RepoTags` y `RepoDigests`; no volcar configuración de contenedores ni variables de entorno.

## Procedencia y decisiones

Se consultaron antes de instalar las APIs oficiales de [versiones de WordPress](https://api.wordpress.org/core/version-check/1.7/) y [datos del plugin WooCommerce](https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request%5Bslug%5D=woocommerce). La oferta estable fue WordPress 7.1.5 y WooCommerce 11.3.1; los valores coinciden con la instalación observada. El [directorio oficial del plugin](https://wordpress.org/plugins/woocommerce/) es la fuente de distribución. Las imágenes son de [WordPress Official Image](https://hub.docker.com/_/wordpress) y [MariaDB Official Image](https://hub.docker.com/_/mariadb).

Los tags disponibles cumplieron el contrato D-05; no se cambió proveedor ni se instaló PHP en Windows. El contenedor CLI usa explícitamente la misma línea PHP 8.3 del web. El cache de WP-CLI se ubicó en `/tmp/wp-cli-cache` porque la identidad `33:33` no puede escribir en `/.wp-cli/cache`; la corrección no cambia las credenciales ni la identidad del proceso.

El rol persistido `shop_manager` incluye `edit_products`, `publish_products`, `upload_files` y `manage_woocommerce`, y no incluye `manage_options`, `install_plugins`, `activate_plugins`, `edit_users` ni `edit_themes`. WooCommerce concede además permisos efectivos de clientes mediante filtros. El mu-plugin KROMA restringe esos permisos dinámicos, incluyendo `edit_users` y `create_customers`, para cumplir D-07; las pruebas comprueban el permiso efectivo y los rechazos HTTP. No se modificó la definición persistida del rol para aparentar el resultado.

El segundo `up.ps1` terminó correctamente: WordPress ya instalado, WooCommerce ya activo y fixtures recuperados por su registro/SKU. No se ejecutaron migraciones de otro proyecto ni se borraron volúmenes. La aceptación funcional HTTP y los rechazos se registran por separado en `wordpress/.local/verify-*.md` y en la unidad SDD.

El proceso PHP del contenedor web confirmó PHP 8.3.37 y valores efectivos `upload_max_filesize=10M`, `post_max_size=12M`, `memory_limit=256M`. Invocar `wp.ps1 core version` por su ruta absoluta desde el directorio TEMP también devolvió 7.1.5, sin depender del directorio de trabajo del caller.

## Preparación comercial local · 2026-12-07
Mercado Pago payments for WooCommerce 8.11.0 instalado desde WordPress.org mediante wp plugin install woocommerce-mercadopago --version=8.11.0; permanece inactivo y sin cuenta vinculada. Preflight observado: WordPress7.1.5, WooCommerce11.3.1, PHP8.3.37, ARS, kg/cm, origen1846, HTTP local. No acredita compatibilidad ni pagos de sandbox. Fuente: https://wordpress.org/plugins/woocommerce-mercadopago/
