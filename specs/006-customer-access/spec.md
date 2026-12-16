# Acceso de clientes

Unidad006 ·2026-12-08. Pedido: icono y ruta de ingreso en Next.js separados de administración WordPress.

| RF | Resultado observable |
| --- | --- |
| RF-01 | Icono /mi-cuenta; anónimo redirige a /ingresar en el mismo frontend. |
| RF-02 | Cliente WooCommerce válido inicia sesión real y ve nombre; contraseña incorrecta o rol administrativo no inicia sesión de cliente. |
| RF-03 | Cookie HttpOnly/SameSiteStrict, token aleatorio hasheado con caducidad WordPress y verificación origen/CSRF en mutaciones. |
| RF-04 | Logout revoca token/cookie y protege cuenta; retorno externo o administrativo rechazado. |
| RF-05 | Autenticación bloqueada fuera de desarrollo/local hasta revisar HTTPS/endurecimiento. |

Alcance local: login/logout y estado autenticado. No incluye registro, recuperación, pedidos, SSOcheckout ni administración. /my-account de WooCommerce es cuenta de cliente; /wp-admin es administración. No existe frame de ingreso en inventario Figma2026-12-07; se infiere composición accesible con convenciones existentes, sin atribuirla al diseñador.

## Incremento Google y cuenta opcional — 2026-12-08

El pedido vigente amplía el alcance anterior: acceso Google opcional y uso de la identidad de cliente en el checkout Next. Registro mediante identidad Google nueva sí está incluido; recuperación de contraseña y vinculación de cuentas existentes permanecen fuera de este incremento.

| RF | Resultado observable |
| --- | --- |
| RF-06 | Visitante puede comprar como invitado sin iniciar sesión ni crear cuenta. |
| RF-07 | Google usa código/PKCE, state y nonce únicos con caducidad y validación firma/audiencia/emisor/expiración/email verificado. Sin configuración no aparenta habilitado. |
| RF-08 | Identidad Google se registra por emisor/subject como customer; no vincula automáticamente por email ni admite roles administrativos. |
| RF-09 | Puente firmado y protegido de replay produce la misma sesión opaca; checkout obtiene identidad sólo del servidor, nunca de un ID enviado por navegador. |
| RF-10 | Se distingue prueba de políticas/puente local de acceso real OAuth; el acceso Google real requiere credenciales y consentimiento del proyecto. |

## Incremento Acceso de administración — 2026-12-12

La petición vigente amplía el alcance anterior (que excluía administración) para incluir el acceso administrativo. Administración sigue siendo WordPress nativo `/wp-admin`; no se construye panel administrativo en Next.js. Los roles y su separación respecto de la sesión de cliente quedan definidos y verificables aquí. Traza RF → tarea: RF-11 → T-08, T-09; RF-12 → T-10, T-11.

| RF | Resultado observable |
| --- | --- |
| RF-11 | Acceso administrativo exclusivamente por WordPress nativo `/wp-admin` con autenticación de WordPress (`wp-login.php`). Roles de prueba definidos: `sdd-admin` (administrator, operación), `sdd-shop-manager` (shop_manager, productos), `sdd-editor` (editor) y `sdd-customer` (customer). El icono y el storefront de clientes no publican ningún enlace a `/wp-admin` ni a `wp-login.php`. |
| RF-12 | Separación de roles verificada: una sesión de cliente del BFF (cookie `kroma_customer` + transient) jamás concede capacidades administrativas (`edit_posts`/`manage_woocommerce`) ni abre `/wp-admin`; un intento de ingreso con rol administrator/shop_manager/editor en el formulario de clientes responde 401; el login administrativo en `/wp-admin` es independiente de la sesión de cliente. |

Estado de verificación al 2026-12-12 (Coordinator): RF-11 y RF-12 verificadas en sandbox local (T-08 a T-11). RF-07 a RF-09 verificadas sólo en su alcance local de política + puente (T-05): el OAuth real con Google queda en T-06 (RF-10) y la identidad de checkout sólo desde el servidor en T-07; por tanto RF-09 no se declara cerrada en su totalidad. El pulido visual de `/ingresar` y `/mi-cuenta` (T-12) se traza a RF-01/RF-02; sigue sin existir frame de ingreso en el inventario de Figma, por lo que no se atribuye al diseñador ni se declara fidelidad 1:1. Autenticación en producción/HTTPS y rate distribuido: T-04, Pendiente.
