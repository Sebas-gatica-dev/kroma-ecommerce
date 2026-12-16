# Arquitectura KROMA

## Servicios separados

| Componente | Responsabilidad | Desarrollo local |
| --- | --- | --- |
| Next.js | Páginas públicas, búsqueda, filtros, interfaz de cuenta y carrito | http://localhost:3010 |
| WordPress + WooCommerce | Contenido Gutenberg, catálogo, usuarios, stock, pedidos y cálculo comercial | http://localhost:8080 |
| MariaDB | Datos persistentes de WordPress/WooCommerce | Red privada de Compose; sin puerto público |

El storefront consulta el catálogo desde su servidor a la Store API pública de WooCommerce. El navegador conserva intención de carrito (IDs y cantidades); WooCommerce valida precios, stock y total al preparar la compra. Las pantallas de diseño de checkout no sustituyen ese cálculo ni acreditan pagos.

## Accesos

- Cliente: el icono de cuenta conduce a `/mi-cuenta` en Next.js; `/ingresar` es la ruta de ingreso de la aplicación. Su contrato y estado se documentan en `docs/customer-access.md` y `specs/006-customer-access/`.
- Administración: `/wp-admin/` en WordPress para el operador autorizado. No se publica un enlace administrativo en el icono de cliente.
- `/my-account/` es una página de cuenta de clientes de WooCommerce, diferente del panel de administración. Que viva en WordPress no la convierte en una pantalla exclusiva de administradores. Antes del incremento006, el icono del storefront apuntaba directamente allí.
- Checkout del storefront: `/checkout` en Next.js, con compra como invitado y acceso opcional. El BFF del servidor consulta un puente estrecho autenticado de WooCommerce para calcular y preparar la compra; el navegador no decide importes ni identidad del cliente. El flujo nuevo reemplaza la navegación pública a la confirmación alojada en WordPress; los helpers anteriores se conservan como evidencia de la POC.
- Identidad: la sesión de cliente validada en servidor puede asociarse a la sesión de checkout y al pedido de WooCommerce. Esto no entrega cookies administrativas al navegador ni implica SSO con todas las pantallas nativas de WordPress.
- Google: OAuth/OIDC verifica identidad en servidor y crea/reconoce clientes por identidad de proveedor, sin vinculación automática de una cuenta existente por coincidencia de email. La prueba con Google real requiere configurar su cliente OAuth. Véase `docs/google-access.md`.
- Alcance actual: preparación y pruebas locales. La creación de pedidos de prueba usa una habilitación explícita y no realiza cobros; Mercado Pago, Google real y producción conservan sus pruebas pendientes. Véase `docs/headless-checkout.md` y las unidades003/006 para evidencia y límites.

## Integraciones externas

Mercado Pago se integra mediante el plugin oficial en WooCommerce; permanece pendiente de cuentas sandbox y pruebas de cobro/notificación. Correo Argentino requiere MiCorreo, sucursal cabecera, origen1846 completo y peso/dimensiones comerciales. Los fixtures de envío sólo acreditan el motor local de cálculo, no una tarifa del operador.

En producción se pueden presentar estos servicios mediante dominios o rutas bajo un proxy, manteniendo la separación interna. Esta descripción no declara un despliegue ni configuración DNS nuevos.
