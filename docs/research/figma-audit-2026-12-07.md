# Auditoría Figma KROMA — 2026-12-07

Lectura del archivo [KROMA](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1), sesión oficial 5a6a6fec-7459-4aa0-bdcb-e810217d2b77. Metadata oficial confirma una sola página: Page 1, nodo 0:1. Todos los frames de primer nivel fueron exportados; no se escribió en Figma.

| Nodo | Contenido observado | Tamaño original | Captura privada |
| --- | --- | --- | --- |
| 3:2 | Inicio: hero, beneficios, ocho productos, contacto mayorista y footer | 1440×3317 | frame-3-2.png |
| 94:8 | Catálogo: orden destacado, doce tarjetas en cuatro columnas, flecha de continuación | 1440×3317 | frame-94-8.png |
| 106:8 | Detalle: galería, talla, cantidad, agregar, envío, producción, medios y guía de talles | 1440×3317 | frame-106-8.png |
| 141:2 | Detalle con panel lateral de carrito: cantidades, eliminar, subtotal, envío e iniciar compra | 1440×3317 | frame-141-2.png |
| 143:91 | Checkout: contacto/email, búsqueda de envío por código postal, resumen y pasos envío/pago/revisión | 1440×3317 | frame-143-91.png |
| 0:1 | Panorámica de toda la página y sus cinco frames | 7732×3538 | page-0-1.png, exportada a 4096×1875 |

Los nombres originales de los cinco frames son E-commerce; los nombres semánticos de la tabla son clasificación de esta auditoría. La evidencia está en `figma-refs/private/2026-12-07/`: PNG no vacíos, inventario, metadata XML de página, estructura completa del MCP y hashes SHA-256. Se conserva referencia permanente por file key y node ID; no se publican URLs temporales de descarga.

La panorámica fue inspeccionada visualmente. El archivo actual cubre más pantallas que la portada original aprobada; se deben implementar los frames de catálogo, detalle, carrito y checkout con el contrato comercial existente. No se observó una página independiente de quiénes somos ni variantes móviles de primer nivel. La adaptación móvil debe documentarse como decisión de implementación.

El diseño contiene precios y promesas de cuotas, descuentos, plazos y medios de pago de muestra. Su presencia no verifica condiciones comerciales ni autoriza cambiar totales o estados de WooCommerce. La captura de checkout no demuestra un pago ni reemplaza validación sandbox.

Version y lastModified no fueron expuestos por las respuestas usadas: se registran como no disponibles en el inventario. La lectura se identifica por fecha, sesión y hashes, sin inventar una revisión remota.
