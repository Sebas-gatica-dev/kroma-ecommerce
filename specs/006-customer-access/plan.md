# Plan

Next.js BFF → WordPress wp_authenticate para customer sin capacidades editoriales/administrativas. No clave global de administrador ni JWT propio. Token opaco32bytes, hashSHA256 en transient8h; invalidación al cerrar, cambiar contraseña o perder rol. Perfil reducido a nombre. Token sólo cookieHttpOnly/SameSiteStrict y encabezado servidor a servidor, nunca JSON del navegador.

POST exige origen exacto, cuerpo4KiB y tokenCSRF de mismo origen; destino fijo /mi-cuenta. WP sólo registra endpoints en local; Next sólo development y destino loopback configurado. HTTP/secure:false limitados a desarrollo; no trasladar a producción.

Rate local por peer real20intentos/15min: contador transient noatómico, IPBFF compartida y sin confiar forwarded. No acredita protección distribuida. Pérdida de transient invalida sesión. CSRF único por navegador puede invalidar formulario de otra pestaña: recargar. Checkout conserva sesión independiente, sinSSO. Fallo servidor muestra recuperación.

Fuentes: [wp_authenticate](https://developer.wordpress.org/reference/functions/wp_authenticate/), [REST](https://developer.wordpress.org/reference/functions/register_rest_route/), [transients](https://developer.wordpress.org/reference/functions/set_transient/). [Arquitectura](../../docs/architecture.md).

Incremento Google: biblioteca oficial google-auth-library; PKCE S256/state/nonce con almacén temporal del proceso y cookie de enlace Lax. Claims se aceptan sólo después de verificar JWT y audiencia; puente HMAC al servidor WordPress con timestamp ±120s, nonce único vía add_option y limpieza cron. Usuario creado con login determinista derivado de iss/sub, contraseña aleatoria y rol customer; colisión por email requiere método original, sin auto-link. Se conserva guard de desarrollo. [Configuración, contrato y límites](../../docs/google-access.md).

Contrato checkout: `currentCustomerToken()` (server-only) devuelve bearer local o null; WordPress `Kroma\Auth\session($request)` autentica y devuelve usuario. `currentCustomer()` devuelve id/name sólo al servidor. Checkout crea pedido con ese usuario validado o invitado0; no agrega un customer_id al contrato del navegador. No se requiere sincronizar cookies administrativas.

## Incremento Acceso de administración — 2026-12-12

Decisión: administración es WordPress nativo `/wp-admin` con `wp-login.php`; no se construye panel administrativo en Next.js. Matriz de roles de prueba: `sdd-admin`=administrator (operación; conserva manage_options/install_plugins/activate_plugins/edit_users/edit_themes), `sdd-shop-manager`=shop_manager (productos: edit_products/publish_products/upload_files/manage_woocommerce; sin manage_options/install_plugins/activate_plugins/edit_users/edit_themes, y con create_customers/edit_users revocados dinámicamente por mu-plugin), `sdd-editor`=editor (páginas y medios editoriales; sin edit_products), `sdd-customer`=customer (solo compra).

Separación de sesiones: la cookie `kroma_customer` + transient SHA256 es una sesión de cliente; no comparte cookies con `/wp-admin`. `customer()`/`session()` ya rechazan `edit_posts`/`manage_woocommerce`, por lo que una sesión BFF no puede ser administradora aunque se intentara elevar.

Contrato de verificación:
- Formulario de clientes: `node apps/storefront/tests/customer-access-live.mjs` ya comprueba `sdd-admin` → 401 en `/api/auth/login`; se añade el rechazo 401 también para `sdd-shop-manager` y `sdd-editor`.
- Sesión de cliente nunca administradora: el bearer de `kroma_customer` contra `/wp-json/kroma-auth/v1/session` devuelve un usuario con rol `customer` y sin `edit_posts`/`manage_woocommerce`; `GET /wp-admin/` portando sólo la cookie `kroma_customer` (sin cookies de WordPress) redirige a `wp-login.php` (302) y nunca renderiza el administrador.
- Matriz de roles: `.\wordpress\bin\wp.ps1 cap list administrator`, `cap list shop_manager`, `cap list editor` confirman las capacidades esperadas; el comando no altera la definición persistida del rol.
- Independencia: login nativo de `sdd-admin` en `/wp-login.php` con `redirect_to=/wp-admin/` responde 302 y entra; la sesión no crea ni lee la cookie `kroma_customer`, y una sesión de cliente activa no habilita ni bloquea `/wp-admin`.

Límites del incremento: la verificación en vivo exige Docker (WordPress `localhost:8080` + Next `localhost:3010`); con Docker detenido queda Pendiente. La parte documental y las comprobaciones estáticas (grep sin enlace administrativo, typecheck) no dependen de Docker. Las capacidades de la matriz ya se comprobaron en la unidad de catálogo (002, D-07); aquí se registran y se contrastan contra la sesión de cliente.

## Verificación viva y cierre — 2026-12-12

Con Docker activo se ejecutaron los contratos de arriba en sandbox local (WordPress `localhost:8080`, Next dev `localhost:3010`; resultados y límites en `testing.md`/`review.md`): T-10/T-11 verificadas; la respuesta de `/session` se mantiene reducida a `{id,name}` y el rol se verifica en servidor (criterio de T-10 reformulado, F-04).

Decisiones de este cierre:

- **Google (T-05):** el puente firmado se probó directo contra WordPress con identidades sintéticas firmadas por el propio harness (run2/run3/run4, 11/11). El callback BFF `/api/auth/google/callback` y el intercambio PKCE real no se ejecutaron: corresponden a T-06 con credenciales del operador. El almacén `OAuthAttempts` sigue en memoria del proceso: no apto para multi-réplica ni producción (T-04).
- **Pulido (T-12):** se reutiliza el patrón `figma-action` ya presente en el storefront para el CTA de ingreso (decisión reversible: quitar la clase `customer-cta` restaura el botón plano) y la lista `customer-links` para los enlaces secundarios; no se altera la lógica de CSRF, origen, login ni logout, y no se inventa un lenguaje visual nuevo ni una pantalla de ingreso atribuida a Figma.
- **Figma:** la relectura por nodo del 2026-12-12 quedó bloqueada por 429 (plan Starter, `Retry-After` ≈ 23,7 h). Protocolo al reanudar: leer primero el inventario raíz, luego un nodo por llamada secuencial, comparar hashes contra `figma-refs/private/2026-12-07/sha256.json` y sólo entonces declarar delta (ver 004 / AT-24).
