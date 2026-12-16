# Prueba local de traspaso de carrito

La POC vive en `wordpress/wp-content/mu-plugins/kroma-checkout.php`. Solo responde con `WP_ENVIRONMENT_TYPE=local`; no habilita pagos ni debe considerarse checkout listo para producción.

Desde Next.js, navegar en la misma pestaña al origen canónico de WordPress:

```js
const selection = [{ product_id: 13, quantity: 1 }]; // Usar IDs reales del catálogo.
const url = new URL('http://localhost:8080/');
url.searchParams.set('kroma-checkout', '1');
url.searchParams.set('items', JSON.stringify(selection));
```

El GET valida entre 1 y 20 productos simples, públicos y comprables, con cantidades enteras 1–10 y stock suficiente. Rechaza IDs repetidos y campos extra como precio. No modifica las líneas del carrito. La página alojada muestra nombre, cantidad y precio actual de WooCommerce; solicita consentimiento explícito para reemplazar las líneas anteriores. Conserva cliente y cupones, sujetos a recálculo nativo.

El POST acepta el token aleatorio de 32 bytes ligado a la sesión WooCommerce y exige `Origin` igual al origen canónico de WordPress. El token vence a los 15 minutos. Revalida disponibilidad antes de agregar; WooCommerce recupera los precios, calcula los totales y persiste su carrito. No se crea pedido ni cargo. La respuesta proporciona un enlace fijo obtenido de `wc_get_checkout_url()`, nunca un destino enviado por el cliente. No contiene claves administrativas ni datos de tarjeta.

La repetición **secuencial** del mismo POST devuelve el recibo sin sumar cantidades. Tras perder una respuesta puede reenviarse ese POST mientras la confirmación siga vigente, pues únicamente reconstruye cesta y nunca crea pedido/cobro. Un token único por sesión implica que abrir otra selección invalida la pestaña anterior. No hay control de concurrencia entre pestañas/requests ni garantías de idempotencia de pedidos: ambas capacidades siguen pendientes antes de habilitar producción. Si el carrito cambia después del recibo, repetir la confirmación antigua no restaura la selección anterior. Volver a iniciar la selección para confirmarla nuevamente.

Prueba reproducible (entorno local y muestras del frame activas):

```powershell
node wordpress/tests/checkout-handoff.mjs
```

La suite usa una sesión de comprador aislada; no modifica productos ni crea pedidos. El resultado redactado queda en `wordpress/.local/checkout-handoff-result.json`. Mercado Pago, impuestos/envíos comerciales, pagos y notificaciones requieren las tareas restantes de `003-payments-ar`.

Referencias oficiales consultadas 2026-11-30: [WC_Cart](https://woocommerce.github.io/code-reference/classes/WC-Cart.html), [WC_Session_Handler](https://woocommerce.github.io/code-reference/classes/WC-Session-Handler.html), [Store API](https://developer.woocommerce.com/docs/apis/store-api/) y [Cart tokens](https://developer.woocommerce.com/docs/apis/store-api/cart-tokens/). La Store API sirve para comprobar la cesta; el traspaso alojado usa sesión nativa para conservarla al abrir el checkout del plugin. No se presume que un cart token headless se convierta automáticamente en la sesión del navegador.

## Envío preliminar local · 2026-12-07

Después de confirmar el carrito, el recibo enlaza `http://localhost:8080/?kroma-shipping=1`. GET genera token ligado a sesión y muestra formulario de país AR, provincia, ciudad y CP. POST exige origen canónico y token vigente, valida destino y usa `WC_Customer`, `calculate_shipping()` y `calculate_totals()`; no acepta costo enviado por cliente. No hay endpoint público de cotización sin sesión ni redirección elegida por cliente. La página es exclusiva del entorno local; no crea pedidos ni pagos.

Preparación y pruebas:

```powershell
.\wordpress\bin\wp.ps1 eval-file /opt/kroma/bin/seed-commerce-fixtures.php
.\wordpress\bin\wp.ps1 eval-file /opt/kroma/bin/seed-shipping.php
node wordpress/tests/shipping-preflight.mjs
.\wordpress\bin\wp.ps1 eval-file /opt/kroma/bin/payment-preflight.php
```

La zona `SDD-TEST envío local` cubre CP 1000–1999 y usa Flat Rate nativo ARS 123,45 sin impuesto como **tarifa sintética**. Se registra en `wordpress/.local/shipping-fixture.json`; no modifica otras zonas. Ausencia de cobertura informa falta de métodos, nunca envío gratis. El cálculo técnico es real WooCommerce; el importe no proviene de un transportista. El CP de origen 1846 fue informado por el usuario; ciudad/domicilio y cuenta de Correo Argentino siguen por completar. [Alta Correo Argentino](correo-argentino-onboarding.md).

Los productos marcados SDD-TEST reciben clasificación Remeras/Accesorios sin quitar categorías previas y medidas aproximadas de prueba: peso 0,25 kg y 30×25×3 cm. Son los campos nativos del panel Producto → Envío, editables por el administrador. Esos datos son un paquete de ejemplo por unidad, **no un algoritmo de embalaje o consolidación de varias unidades** ni medidas comerciales verificadas. El producto UI manual y los borradores se conservan. Para producción deben validarse peso embalado, dimensiones, cantidad por bulto y límites del operador.

Fuentes técnicas: [Store API Cart](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/cart/), [Flat Rate](https://woocommerce.com/document/flat-rate-shipping/), [zonas de envío](https://woocommerce.com/document/setting-up-shipping-zones/). La configuración real de Correo Argentino no está completada y no se declara cotización live por tener una cuenta/importador MiCorreo.
