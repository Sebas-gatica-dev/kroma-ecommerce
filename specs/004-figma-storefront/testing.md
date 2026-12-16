# Evidencia de pruebas

## Aplicación del frame definitivo — 2026-11-30

Se ajustó la navegación a las coordenadas de la composición, las tarjetas a 287×385px y la reserva de dos filas del catálogo para mantener la posición de contacto/pie aun con menos productos reales. El botón Contactanos abre el correo indicado en el frame. Los productos siguen siendo dinámicos de WooCommerce; no se añadieron fichas ficticias al catálogo. La adaptación móvil mantiene filas automáticas.

El chequeo de navegador incorpora el contrato visual aprobado: encabezado 313px, hero 533px, pie en y=2974±1px y altura 343px, a un ancho de 1440px. Se comprueban también 390, 768 y 1024px sin desborde y las interacciones de búsqueda/detalle. La captura queda en `.local/qa/3000/design-preview-1440.png`.

## Corrección solicitada por comparación de imágenes — 2026-11-30

Se utilizó el frame adjunto de 2880×6634 (composición base 1440×3317). Se corrigieron el fondo blanco, tipografía, espaciado y botón inclinado del contacto; el footer se reorganizó en las posiciones del frame, con altura base 343px, correo y copyright. Se unificó la escala de la composición entre 769 y 1439px; antes las alturas permanecían fijas mientras las columnas se reducían.

TypeScript y lint sin errores. Ocho comprobaciones de navegador iniciales correctas y captura local inspeccionada: el footer de la referencia comienza en y=2974.66px, frente a y=2974px en la imagen suministrada. Evidencia privada `.local/qa/3000/design-preview-1440.png`. El catálogo de la portada conserva productos reales; `/design-preview` permite comparar las ocho tarjetas de muestra. No se acredita por esta corrección un despliegue VPS ni pagos.

**Registro histórico inicial:** la matriz siguiente refleja el plan previo a la implementación; consultar la matriz vigente del 2026-12-07 y los resultados fechados de cada incremento.

| Requisito | Escenario y comando o paso | Entorno | Resultado | Evidencia a obtener |
| --- | --- | --- | --- | --- |
| RF-01 | Leer nodo `0:1` del archivo KROMA y los hijos relevantes devueltos | Figma real, lectura | Pendiente | Tipo/nombre/IDs reales y alcance seleccionado. |
| RF-02 | Revisar manifiesto contra solicitudes y capturas del incremento | Proyecto + Figma | Pendiente | URLs/nodos, fecha, revisión disponible y artefactos reproducibles. |
| RF-03 | Revisar mapa de tokens/assets y componentes reutilizados | Proyecto local | Pendiente | Recursos correctos, sin captura de pantalla usada como interfaz. |
| RF-04 | Capturar navegador al viewport de referencia y compararlo con Figma | Navegador de desarrollo/staging | Pendiente | Capturas, viewport, datos de prueba y lista de desviaciones. |
| RF-05 | Comparar lectura posterior con origen anterior e implementar el delta pedido | Figma real + nueva iteración | Pendiente | Cambio real identificado y archivos afectados justificados. |
| RF-06 | Tratar nodo inexistente/contexto incompleto o denegación sin inventar diseño | Diagnóstico controlado | Pendiente | Error redactado, tarea afectada detenida y trabajo independiente identificado. |
| RF-07 | Recorrer teclado, foco, nombres y catálogo → carrito → checkout | Navegador + staging integrado | Pendiente | Comportamiento funcional y APIs reales, no solo mockups. |
| RF-08 | Probar viewports diseñados e intermedios, documentar inferencias | Navegador | Pendiente | Comparaciones responsive y ausencia de desborde no intencional. |
| RF-09 | Revisar evidencia integrada por nodo y funcionalidad | Proyecto + navegador | Pendiente | Veredicto por incremento con cobertura y pendientes visibles. |
| RF-01, RF-02 | Lectura estructurada y captura del frame `3:2` | Figma MCP real | Bloqueada por proveedor | El MCP respondió 429 con Retry-After de la cuenta Viewer/Collaborator; no hubo reintentos ni cambio de cuenta. Registro previo y baseline local permanecen disponibles. |
| RF-04, RF-08, RF-09 | Render 1440x3317, 768x1024 y 390x844; 7 comprobaciones de navegador | Edge headless + Next.js local real | Verificada localmente | Viewports sin desbordamiento horizontal; 1440x3317 coincide con altura/anchura del frame; header 313 px, hero 533 px, beneficios 220 px, catálogo 2037 px y footer 214 px. |

## Repetición

Consultar los nodos reales del manifiesto con la herramienta disponible. Capturar el mismo contenido y viewport en Figma/navegador; registrar diferencias deliberadas y problemas observados. Conservar contexto suficiente de los hijos si la respuesta inicial es escueta. No afirmar fidelidad visual con una compilación exitosa o con una captura de Figma sin render del producto.

Una lectura realizada durante la fundación acredita conexión en ese momento; no acredita que los diseños posteriores hayan sido consultados o implementados.

## Ocho productos locales — 2026-11-30
RF-04 / T-07: WooCommerce local completado con cinco productos nuevos (IDs 35–39), total ocho publicados; resultado en wordpress/.local/frame-products-result.json. Navegador Edge/Playwright contra portada real http://127.0.0.1:3000 a 1440×1100: ocho .product-card, filas [4,4]. Captura completa inspeccionada: .local/qa/3000/home-eight-products.png. PHP lint del generador: sin errores. Se conservan tres productos anteriores y borradores; medios sintéticos azules existentes. Esta evidencia corresponde al entorno local.

## Matriz vigente — lectura y delta 2026-12-07

La tabla histórica de «Plan futuro» se conserva como registro inicial y no representa el estado actual del incremento. Las capturas y pruebas del 30/11 acreditan portada y ocho muestras locales; no acreditan los nuevos nodos.

| RF / tarea | Prueba y entorno | Resultado a esta revisión | Evidencia |
| --- | --- | --- | --- |
| 01,02 / AT-08 | Lectura real de única página0:1 y cinco frames; PNG por frame + panorámica | Verificada lectura por agente de archivo; revisión de hashes pendiente | `figma-refs/private/2026-12-07/inventory.json`, `sha256.json`, `frame-3-2.png`, `frame-94-8.png`, `frame-106-8.png`, `frame-141-2.png`, `frame-143-91.png`, `page-0-1.png` |
| 05 / T-06 | Comparar baseline29/11 únicamente3:2 con cinco composiciones7/12 | Delta observado; implementación/comparación En curso | `docs/research/figma-baseline.md` frente a inventario nuevo |
| 10 / AT-10 | Catálogo real, orden, búsqueda y paginación; no multiplicar ocho productos | Pendiente | Captura1440px+prueba de controles a obtener |
| 11 / AT-11 | Detalle real, galería, cantidades, agotado/404 | Pendiente | Resultado y captura del agente Implementer a obtener |
| 12 / AT-12,13 | Carrito: agregar/editar/eliminar, vacío, Escape, teclado/foco | Pendiente | Tests y navegador a obtener |
| 13 / AT-14 | Preview envío en desarrollo; denegada fuera del modo admitido, sin tarifas ficticias | Pendiente | Prueba de ruta y captura a obtener |
| 03,04,08,09 / AT-15,16 | Comparación cinco frames,1440/390px, assets y recorrido local real | Pendiente | Reporte de diferencias y captura por pantalla a obtener |

No hay evidencia nueva de sandbox Mercado Pago, cuotas, cobros ni producción; conservan su estado en003 y005.


### AT-08 / AT-14: comprobaciones observadas por Planner-Implementer — 2026-12-07

- Archivo: seis hashes SHA-256 recalculados con `Get-FileHash` y comparados con `sha256.json`; 6/6 coinciden. Cinco PNG de frames1440×3317 y una panorámica4096×1875, inventario de única página0:1. AT-08 Verificada para alcance de archivo.
- Preview: `get_design_context` oficial143:91 con captura inicial, sesión de esta iteración y skill `figma-design-to-code`. La nueva ruta importa su CSS, reutiliza marca/búsqueda y el asset original de flecha izquierda. Se inspeccionó el render completo contra referencia.
- Navegador Edge/Playwright sobre `http://127.0.0.1:3010/design-preview/checkout`: título KROMA, header normal oculto, main y0/altura2974, footer y2974, email y419 y postal y576. Viewports1440×1000 y390×844 sin desborde horizontal. Buscar abre aviso nativo de cotización no disponible; Cerrar funciona. El formulario no envía datos ni crea pedidos. Capturas `.local/qa/3000/checkout-preview-1440.png` y `checkout-preview-390.png` (nombre histórico de carpeta; el servidor observado fue3010).
- Primer intento de navegador3000 devolvió Artist-Bio: descartado como evidencia de KROMA, sin modificar esa aplicación; se inició un servidor separado3010. No confundir disponibilidad de un puerto con identidad de la app.
- AT-14 verificada para preview local y adaptación; los avisos de muestra/desarrollo son diferencias deliberadas frente al frame. Los pasos Pago/Revisión se muestran solo como indicadores, sin navegación ni una pantalla inventada. La restricción de producción existe en el guard compartido `NODE_ENV`/`KROMA_DESIGN_PREVIEW`; no se acredita en esta comprobación un despliegue productivo.

### Resultados integrados comunicados por Coordinator — 2026-12-07

- TypeScript y build de producción aprobados;16/16 pruebas unitarias; ESLint0errores/34advertencias de imágenes. El primer TypeScript falló en `api/cart/quote` y fue corregido por el Implementer antes del resultado final; no se descarta el fallo sin repetición.
- Catálogo de referencia94:8: doce espacios en4×3 a1440px y dos columnas en390px, sin overflow; `/productos` conserva catálogo real (ocho productos) y `/design-preview/catalog` contiene las doce muestras explícitas de diseño.
- Detalle106:8: revisión de capturas1440/390px aprobada localmente por Reviewer; datos y precio provienen de WooCommerce. Carrito141:2: cotización cargada para producto real Gorillaz con precio25k; controles y panel observados. Los screenshots `review-drawer-settled-*` corresponden al estado cargado; no usar las capturas de carga como resultado final.
- Artefactos en `.local/qa/3000/`: `review-catalog-{1440,390}.png`, `review-detail-{1440,390}.png`, `review-drawer-settled-{1440,390}.png` y `checkout-preview-{1440,390}.png`. Las capturas nuevas fueron tomadas sobre KROMA3010; el nombre3000 es histórico.

### Diferencias deliberadas frente al diseño

El drawer funcional es un modal fijo al viewport (top0/altura disponible), mientras Figma muestra un panel en y400/altura1095 dentro de la composición3317px. La adaptación permite abrirlo desde cualquier scroll y operarlo en móvil; se conserva como diferencia explícita, no se declara coincidencia geométrica1:1 del panel. Imágenes/precios/textos del catálogo real difieren de los placeholders del frame. Los talles para un producto simple, descuentos, cotización de envío, guía con medidas y promesas financieras no se inventan; conservan datos/contratos de002/003. Checkout es únicamente preview restringida; sus avisos explican la condición de muestra.

La prueba nueva acredita UI y cotización pública local. El recorrido completo de confirmación comercial, recuperación concurrente e integración sandbox de pagos conserva pendientes propios; no se deduce del PASS de build ni del subtotal del drawer.

### Pruebas finales del Implementer — 2026-12-07

HTTP del nuevo quote: cantidad inválida400, precio forjado400, carrito vacío200, producto35/cantidad2 devuelto200 y agotado14 rechazado409. Navegador3010: detalle35→Agregar→drawer con cotización25k→cantidad2/subtotal50k→persistencia local con solo ID/cantidad→Escape cierra→reabrir→eliminar deja carrito vacío. Resultado PASS; esto acredita intención y recotización de catálogo, no creación de pedido ni cobro. Configuración de nodos/assets actualizada con hashes y sin URL efímera de Figma en runtime.

La galería del fixture35 tiene una imagen real y por eso una miniatura; la imagen repetida del diseño no se fabrica como segundo medio comercial. El producto simple mantiene talla única sin vender variaciones inexistentes.

### Matriz final del incremento7/12

| Tarea | Resultado observado | Estado |
| --- | --- | --- |
| AT-08 | Única página y cinco frames archivados, seis hashes6/6 | Verificada |
| AT-09 | Preview portada3010 capturada1440/390; texto nuevo «lo diseñamos juntas :)» presente, composición inspeccionada, sin overflow móvil | Verificada |
| AT-10 | Referencia12espacios4×3desktop/2columnasmóvil, catálogo real sin duplicar datos | Verificada localmente |
| AT-11 | Detalle y galería real, una miniatura donde existe un medio, cantidades y agotados respetados | Verificada localmente |
| AT-12,13 | Agregar, recotizar cantidad2,subtotal50k, persistirID/cantidad, Escape,reabrir,eliminarvacío; rechazos HTTP | Verificada localmente |
| AT-14 | Preview de envío1440/390, geometría y avisoBuscar comprobados, sin pedidos ni cobros | Verificada localmente |
| AT-15 | Capturas comparadas de cinco composiciones; diferencias de modal/datos/preview registradas | Verificada para comparación local, sin afirmación1:1 |
| AT-16 | TS,16tests,build yquoteUI aprobados; confirmaciónWoo desde nuevo carrito no repetida | En curso |

Portada: `.local/qa/3000/review-home-1440.png` inspeccionada visualmente y `review-home-390.png` sin overflow. `/design-preview` reproduce textos/precios de muestra para comparación; el catálogo comercial de `/` sigue con datos WooCommerce y no hereda como oferta verificada las cuotas impresas en la referencia.

## AT-23: navegación y filtros — 2026-12-07
KROMA 127.0.0.1:3010 y WooCommerce localhost:8080. Se encontró el servidor3010 detenido (ERR_CONNECTION_REFUSED, lectura sin efectos); se inició el servidor dev de KROMA sin tocar3000. TypeScript PASS; 18/18 pruebas unitarias PASS; ESLint0errores/38advertencias img. Comando: node scripts/check-catalog-flows.mjs http://127.0.0.1:3010 →8/8 grupos PASS: ocho productos; enlaces header/footer; bookmark filtrado antiguo307→catálogo; paginación conserva filtros; orden reinicia página; búsqueda conserva categoría/orden; vacío/restablecer; rechazo de parámetros duplicados/hostiles sin salida del origen; detalle404 y agotado sin compra. Reporte .local/qa/catalog-flows/result.json y captura agotado. Lecturas StoreAPI reales: remeras4, accesorios3, remeras+Gorillaz3; accesorios precio asc IDs14,35,38. Fixtures asignados por el helper WordPress separado, sin duplicar los ocho productos. La expectativa inicial de test asumía SDD-TEST limitado a nombres; WooCommerce también busca SKU y devuelve8. Se corrigió el test para comprobar página2 con total dinámico y se repitió completo con PASS. No cambió la semántica de búsqueda del servidor.

## AT-24: relectura de Figma — 2026-12-12 (bloqueada por 429)

Intentos del Coordinator el 2026-12-12 (archivo `IaA4pNzxbyPdoO9Yz9c1IF`), clasificados como rate limit del plan Starter (lecturas idempotentes, sin efectos; no se reintentaron tras el primer 429 de cada canal ni se cambió de cuenta):

- MCP `get_figma_data` de la página `0:1` (depth 2): **OK**. Inventario actual idéntico al del 2026-12-07: página «Page 1» `0:1` con los cinco frames `3:2`, `94:8`, `106:8`, `141:2` y `143:91` (1440×3317) y el mismo texto con enlace a un pack de iconos. Sin frames nuevos y sin frame de ingreso.
- REST `npm run figma:sync -- --node <id> --image` en secuencia: `3:2`, `94:8`, `141:2` y `143:91` → HTTP 429 (`Retry-After` 85.223 → 85.218 s). `106:8` no produjo salida ni archivo: resultado indeterminado, tratado como **no leído**. Ningún snapshot nuevo quedó escrito (`figma-refs/private/3-2/latest.json` sigue siendo del 2026-11-29).
- MCP `get_figma_data` del nodo `3:2` (depth 3): HTTP 429, `Retry after 85207 seconds`. Se detuvo toda llamada a Figma.

Evidencia local vigente: las seis capturas de `figma-refs/private/2026-12-07/` coinciden 6/6 con `sha256.json` (recalculado por el Coordinator el 2026-12-12). La comparación frame↔trabajo actual se apoya por tanto en esa evidencia más el inventario raíz de hoy:

| Frame | Contenido observado (captura 2026-12-07) | Implementación actual | Estado |
| --- | --- | --- | --- |
| `3:2` | Portada, logo, buscador, nav, franja azul, beneficios, «Lo más elegido» (8 tarjetas), contacto mayoristas, footer | `/` con `site-header`, `home-catalog`, `store-benefits` y `site-footer`; catálogo real de WooCommerce (8 productos), sin heredar cuotas del diseño | Verificada localmente (AT-09, AT-15) |
| `94:8` | Listado «REMERAS \| BABY TEE», selector Destacados, 12 espacios 4×3, chevron de paginación | `/productos` con búsqueda/orden/paginación reales; máximo 12 por página sin duplicar los 8 productos | Verificada localmente (AT-10) |
| `106:8` | Detalle: galería con miniaturas, «Gorillaz \| Baby Tee», cuotas, talle, cantidad, «Agregar al carrito», envío por CP, guía de talles y mensajes de producción/pago | `/productos/[slug]` con galería y datos reales de WooCommerce; variante solo si existe en el contrato | Verificada localmente (AT-11) |
| `141:2` | Detalle atenuado con panel «MI CARRITO»: línea, cantidad +/−, papelera, subtotal, CP de envío, total, «Iniciar compra» | Drawer de carrito (`cart-provider`) con intención ID/cantidad, recotización en servidor, Escape/foco | Verificada localmente (AT-12/AT-13) |
| `143:91` | Checkout paso 1 «1. ENVÍO»: contacto/email, CP con «Buscar», resumen «MI COMPRA»; pasos 2 y 3 sólo enunciados | Preview de desarrollo `/design-preview/checkout` + checkout real según contrato de 003; Pago/Revisión no diseñados ni inferidos | Verificada localmente como preview (AT-14) |

Sin frame en Figma: pantallas de ingreso/cuenta de cliente (006, inferidas y así documentadas) y variantes móviles (adaptación 390 px inferida). Delta dentro de los nodos: **no afirmable** hasta relectura posterior al reset del rate limit (≈2026-12-13).
