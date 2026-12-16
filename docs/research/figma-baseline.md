# Lectura inicial de KROMA

Fecha: 2026-11-29. Fuente real: archivo `IaA4pNzxbyPdoO9Yz9c1IF`, página `0:1`, frame **E-commerce** `3:2`, 1440 × 3317. Se consultaron datos estructurados por MCP y REST y se inspeccionó la captura PNG exportada del frame. La versión reportada fue `2427298036888534503`; se conserva en los manifiestos locales y puede cambiar en nuevas lecturas.

## Hechos visibles de esta lectura

- Encabezado con logo Kroma y navegación Inicio, Remeras y Accesorios.
- Bloque visual azul y fila de mensajes de envíos, pagos y producción a pedido.
- Sección «Lo más elegido» con ocho tarjetas en dos filas de cuatro. Hay rectángulos grises en los espacios de imagen; no se identifican allí fotos definitivas de productos.
- Las tarjetas repiten datos de muestra: Gorillaz, Baby Teen, precio de $25.000 y texto de financiación en seis cuotas sin interés.
- El texto de pagos menciona efectivo, transferencia y «cuotas con débito y crédito». Ese texto visual no demuestra capacidades de una pasarela.

No se inspeccionó un frame móvil ni una pantalla de checkout en esta lectura. El logo, los recursos disponibles y sus licencias se recuperarán por nodo al implementar; no se reconstruyen desde la captura.

## Decisiones para la implementación posterior

El precio y la financiación visibles son datos de muestra del diseño. El precio final vendrá de WooCommerce; las cuotas y la etiqueta «sin interés» deberán tener respaldo en la configuración y oferta vigente de Mercado Pago. El débito tiene un criterio separado y no se anuncia como crédito en cuotas por copiar el texto de Figma. Resolver el mensaje comercial con el vendedor al ejecutar `003-payments-ar` y `004-figma-storefront`.

Las imágenes definitivas se cargarán en la administración de WooCommerce. Hasta contar con esos assets, registrar el estado de diseño incompleto y acordar el tratamiento visual; no atribuir fotos inventadas al diseñador. Definir responsive y estados que no estén especificados, registrando las decisiones en la unidad correspondiente.

Dos lecturas estructurales del frame detectaron diferencias en posiciones y estilos/texto. Esto comprueba la detección de cambios del snapshot; no demuestra una iteración implementada ni fidelidad visual de la tienda. Se mantiene pendiente la prueba completa de `004`.

Los archivos JSON y PNG de evidencia están en `figma-refs/private/3-2/`, excluidos de Git. Para refrescarlos: `npm run figma:sync -- --node 3:2 --image`. La comparación de hashes no sustituye una revisión semántica del cambio ni una comparación renderizada.
