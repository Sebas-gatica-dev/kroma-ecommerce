# Acceso KROMA

## Dos accesos separados

- **Clientes (storefront Next.js)**: icono → `/mi-cuenta`; sin sesión → `/ingresar`, todo dentro del frontend.
- **Administración (WordPress nativo)**: `/wp-admin`, autenticado por `wp-login.php`, fuera del storefront. Es el **único** acceso administrativo.
- `/my-account` de WooCommerce es una vista de cuenta del cliente dentro del backend, no el panel de administración; no es destino del icono.

## Acceso administrativo nativo

`/wp-admin` es el único acceso administrativo y se autentica con WordPress (`wp-login.php`). No se construye un panel administrativo en Next.js: el storefront de clientes solo apunta a `/mi-cuenta` y no publica ningún enlace a `/wp-admin` ni a `wp-login.php`.

Roles de prueba definidos en WordPress. Credenciales en `wordpress/.local/credentials.json`, claves `users.admin`, `users.shopManager`, `users.editor` y `users.customer`; no copiarlas a chats, fixtures ni salidas.

## Matriz de roles

| Usuario | Rol WordPress | Capacidades esperadas | Sin / revocado |
| --- | --- | --- | --- |
| `sdd-admin` | `administrator` | Operación completa: `manage_options`, `install_plugins`, `activate_plugins`, `edit_users`, `edit_themes` | — |
| `sdd-shop-manager` | `shop_manager` | Productos y tienda: `edit_products`, `publish_products`, `upload_files`, `manage_woocommerce` | `manage_options`, `install_plugins`, `activate_plugins`, `edit_users`, `edit_themes`; además `create_customers`/`edit_users` revocados dinámicamente por mu-plugin |
| `sdd-editor` | `editor` | Contenido editorial y medios (páginas) | `edit_products` |
| `sdd-customer` | `customer` | Solo compra | Cualquier capacidad editorial o administrativa |

WooCommerce concede a `shop_manager` capacidades efectivas de gestión de usuarios de forma dinámica; el mu-plugin KROMA (`kroma-media/catalog-rules.php`) las revoca en `user_has_cap` (`edit_users`, `create_users`, `create_customers`, `delete_users`, `promote_users`, `remove_users`, `list_users`) sin tocar la definición persistida del rol. El contrato y su comprobación empírica viven en la unidad de catálogo (002, D-07).

## Sesión de cliente

La sesión de cliente del BFF usa la cuenta `customer` real de WordPress: cookie `kroma_customer` (HttpOnly / SameSite=Strict) + transient SHA256 en WordPress. La función `customer()`/`session()` del mu-plugin `kroma-auth.php` ya rechaza `edit_posts` y `manage_woocommerce`, por lo que ningún rol administrativo/editorial puede iniciar sesión de cliente y una sesión BFF no puede ser administradora aunque se intentara elevar.

La cookie `kroma_customer` **jamás** otorga capacidades administrativas, no abre `/wp-admin` y no comparte cookies con `/wp-admin` (que usa su propia cookie de autenticación de WordPress). El formulario de ingreso de clientes excluye administrator/shop_manager/editor (responden 401). Cerrar sesión revoca el token. No se guarda contraseña en `localStorage` ni se crean pedidos.

## Entorno y límites

Solo desarrollo local: WordPress `localhost:8080` y Next `localhost:3010`. Cookie HttpOnly/SameSite=Strict, token de 8 h o invalidado por revocación/cambio de contraseña. Producción deshabilitada hasta HTTPS, rate distribuido, transporte BFF y revisión de despliegue. Sin registro/reset/historial ni sincronización con la sesión del checkout. [Arquitectura](architecture.md), [unidad 006](../specs/006-customer-access/spec.md).
