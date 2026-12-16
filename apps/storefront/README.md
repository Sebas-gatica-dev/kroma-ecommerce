# Storefront KROMA

Next.js **16.4.6**, React **19.3.1**, TypeScript y CSS propio, sin Tailwind. Versiones consultadas en npm el 2026-11-29. La base backend es WordPress/WooCommerce de `../../wordpress/`.

ESLint queda en la línea 9 compatible con los peer dependencies declarados por los plugins del preset oficial de Next.js; npm avisa que esa línea ya no tiene soporte. No se fuerza ESLint 10 fuera de ese contrato. Es una herramienta de desarrollo y no se copia al runtime standalone; reevaluar junto con una actualización del preset. El audit observado de esta app no reportó vulnerabilidades.

Desde la raíz del repositorio:

```powershell
npm --prefix apps/storefront ci
npm --prefix apps/storefront run dev
```

Los mismos comandos funcionan desde macOS o Linux con Node.js 20.20 o superior. Asegúrate de que WordPress esté activo en `http://localhost:8080` antes de abrir el catálogo.

Abrir `http://localhost:3000`. `WOOCOMMERCE_URL` es una variable **solo de servidor**, con valor local predeterminado `http://localhost:8080`; en contenedores puede ser `http://wordpress`. No hace falta una clave administrativa para la Store API pública. Se puede copiar `.env.example` a `.env.local` sin versionarlo. `WOOCOMMERCE_TIMEOUT_MS` admite 100–30000 ms, predeterminado 10000 ms.

`WOOCOMMERCE_PUBLIC_URL` establece el origen que sí puede abrir el navegador: se usa en enlaces de cuenta/carrito y al reescribir imágenes de uploads provenientes de un origen interno/loopback de WordPress. No se reescriben CDN externas. Los paths opcionales `WOOCOMMERCE_ACCOUNT_PATH` y `WOOCOMMERCE_CART_PATH` tienen valores `/my-account/` y `/cart/`; las páginas deben existir en WooCommerce, no se simula su funcionalidad en Next.js.

## Contrato de catálogo

`src/lib/catalog/index.ts` es `server-only`:

- `getCatalog({ search?, category?, page?, perPage?, sort? })` devuelve `{ products, page, perPage, total, totalPages }`.
- `getProductBySlug(slug)` devuelve un producto normalizado o `null` cuando no es público/no existe.
- `category` acepta ID o slug real de WooCommerce; un slug desconocido produce catálogo vacío. No se sustituyen filtros desconocidos por todos los productos.
- `sort`: `latest`, `price-asc`, `price-desc`, `name`; máximo 24 productos por petición y página 1000.
- El precio se conserva como cadena de unidades menores y precisión declarada por WooCommerce; el formato de presentación es `es-AR`, con cálculo mediante BigInt. Nunca se usa para autorizar un pago.
- Las descripciones se sanean con allowlist, los productos protegidos se excluyen y no se copian SKU, cantidades exactas ni metadatos al contrato. Fecha/dimensiones ausentes son `null`.
- El fetch usa timeout, origen configurado fijo, sin redirects, cookies ni claves y revalidación de 300 s con demanda. No garantiza frescura con WordPress caído.

El navegador consulta `GET /api/catalog?q=...&category=remeras` o `GET /api/catalog/<slug>`. Un detalle ausente devuelve HTTP 404. Los errores de origen/timeout devuelven mensajes controlados con `recoverable`, sin respuestas internas. `GET /api/health` comprueba el proceso Next.js, no la disponibilidad de WordPress.

Las fichas `/productos/<slug>` muestran datos reales. No hay compra ni cobro habilitado hasta completar la unidad 003; no se convierte un botón de muestra en checkout.

## Verificar

```powershell
npm --prefix apps/storefront test
npm --prefix apps/storefront run test:integration
npm --prefix apps/storefront run typecheck
npm --prefix apps/storefront run lint
npm --prefix apps/storefront run build
```

Las pruebas unitarias simulan fallos de transporte y entradas hostiles. `test:integration` lee el backend local real y sus fixtures sin modificar datos. Las pruebas de navegador y fidelidad Figma se registran en las unidades SDD; un build correcto no acredita por sí solo apariencia o pagos.

El build genera salida `standalone`, utilizada por el empaquetado Linux. La implementación visual de homepage, header/footer y CSS se coordina separadamente con la extracción del diseño actual.

Fuentes: [instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation), [Store API de productos](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/).

## Prueba local de checkout
En next dev, con WOOCOMMERCE_PUBLIC_URL explícita apuntando al WordPress local, los productos simples comprables con stock ofrecen «Continuar a la prueba de checkout». El enlace transmite solo ID/cantidad y abre una confirmación en WooCommerce. No está habilitado en producción, con destino externo, sin configuración o para agotados. No realiza cobros ni crea pedidos; la autoridad comercial permanece en WooCommerce y la verificación de pagos sigue en unidad 003.

## Incremento Figma 2026-12-07

- `/productos`: listado separado del inicio, hasta 12 productos por página, orden y paginación consultados en WooCommerce. El catálogo real no se multiplica para llenar el diseño.
- `/productos/[slug]`: galería seleccionable, cantidad y agregado al carrito lateral. Los productos simples todavía no tienen variantes de talle.
- Carrito: `localStorage` guarda exclusivamente `{product_id, quantity}`. Al abrir/cambiar cantidades reconsulta el catálogo mediante `/api/cart/quote`; no acepta precios del navegador, descarta respuestas fuera de orden y bloquea continuar ante fallos. El subtotal de productos es informativo; stock por cantidad, impuestos y envío definitivos se validan en WooCommerce.
- En desarrollo con `WOOCOMMERCE_PUBLIC_URL` local, «Iniciar compra» conduce al POC alojado con confirmación explícita de reemplazo. En producción el POC permanece deshabilitado.
- `/design-preview/catalog`: 12 espacios independientes para comparar el frame94:8; solo desarrollo. `/design-preview/checkout`: referencia parcial de envío, sin pedidos, captura de pago ni tarifas inventadas.
- No se copian descuentos, plazos, cancelación24h ni cuotas del diseño como reglas comerciales sin configuración y pruebas. Guía de talles/variantes, logística y pago quedan en las unidades correspondientes.
- Adaptación móvil inferida: dos columnas de listado, galería y ficha apiladas, carrito modal a ancho de pantalla. El drawer desktop se fija al viewport en vez de reproducir el desplazamiento del frame141:2 sobre el canvas.

## Auditoría de navegación y filtros

Desde la raíz, con KROMA en 3010 y WordPress local activo:

```powershell
node scripts/check-catalog-flows.mjs http://127.0.0.1:3010
```

El catálogo usa `q` (o `search`, nunca ambos), `category`, `sort`, `page` y `perPage`. Cambiar búsqueda u orden reinicia la página y conserva los demás filtros. Los parámetros duplicados, desconocidos o inválidos muestran un error explícito; la API responde 400. Los enlaces filtrados antiguos de la portada redirigen a `/productos` conservando criterios válidos, sin aceptar destinos externos. La portada muestra hasta ocho productos.

La suite requiere los ocho fixtures y categorías locales `remeras`/`accesorios` del generador `wordpress/bin/seed-commerce-fixtures.php`; no modifica productos ni crea pedidos. WooCommerce busca también campos como SKU: no se presupone que buscar `SDD-TEST` solo encuentre los nombres visibles. Evidencia privada en `.local/qa/catalog-flows/`.
