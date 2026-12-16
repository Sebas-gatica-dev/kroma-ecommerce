# Especificación: storefront desde Figma

**Unidad** `004-figma-storefront`  
**Fecha** 2026-11-29  
**Estado** Delta de cinco frames implementado y verificado localmente con diferencias registradas; recorrido comercial completo pendiente

**Referencia definitiva aprobada — 2026-11-30:** el usuario confirmó el frame adjunto de 2880×6634 como fuente visual final. Su copia privada y huella están registradas en `config/design-reference.json`; el viewport base de comparación es 1440×3317. Esta aprobación prevalece sobre capturas visuales anteriores. Se conserva el contexto estructurado para implementar; no se atribuye a esta imagen una versión de API no comprobada. Los productos y precios comerciales continúan viniendo de WooCommerce.
**Pedido** Desarrollar la tienda Next.js siguiendo el trabajo que se incorpora al archivo Figma KROMA.  
**Alcance** Flujo incremental de lectura, selección de nodos y traducción al storefront; la conexión inicial se verifica en `001-project-foundation`. Esta unidad no autoriza modificar el diseño en Figma ni publica automáticamente cambios del diseño.

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-01 | Dado el archivo y nodo inicial, cuando se inicia un incremento | Se obtiene su estructura real y se identifican pantallas/nodos existentes por sus IDs, sin inventar pantallas a partir del nombre del archivo. |
| RF-02 | Dados los nodos elegidos, cuando se prepara implementación | Se registra URL, archivo, node IDs, fecha de lectura y versión/revisión cuando esté disponible, más contexto estructurado y captura visual de cada composición necesaria. |
| RF-03 | Dado un diseño con assets y tokens, cuando se traduce a componentes | Se reutilizan assets autorizados, tipografías, valores y componentes del proyecto; se conserva un mapa de origen y no se incorpora una captura completa como sustituto de interfaz. |
| RF-04 | Dado el storefront implementado, cuando se compara en el viewport de referencia | Estructura, imágenes, tipografía, colores, espaciado y contenido corresponden a los nodos elegidos; las desviaciones quedan identificadas y justificadas con evidencia. |
| RF-05 | Dado un cambio posterior en Figma, cuando se solicita un nuevo incremento | Se comparan origen y versión anterior, se delimita el cambio y se actualiza la unidad SDD antes de editar; un diseño nuevo no sobrescribe automáticamente trabajo ni lógica comercial. |
| RF-06 | Dado un nodo ausente, acceso denegado o contexto insuficiente, cuando se prepara una pantalla | Se detiene la implementación afectada y se registra la dependencia; el resto independiente puede continuar sin simular datos ni el diseño faltante. |
| RF-07 | Dada una pantalla con controles interactivos, cuando se integra con catálogo/carrito | Controles tienen semántica, foco y nombres accesibles y consumen los contratos comerciales; el diseño visual no decide precio, stock, elegibilidad de cuotas ni estado del pedido. |
| RF-08 | Dado diseño responsive incompleto, cuando se define adaptación | Las variantes existentes se implementan fielmente y las reglas inferidas se documentan como tales; comportamiento móvil/materialmente ambiguo se acuerda antes de darlo por aceptado. |
| RF-09 | Dado un incremento terminado, cuando Reviewer lo evalúa | Hay captura del navegador y comparación con la referencia en viewports registrados, más pruebas funcionales relevantes; la revisión registra qué nodos y qué comportamiento quedan cubiertos. |

## Restricciones y decisiones del usuario

- Origen: [KROMA](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1); archivo `IaA4pNzxbyPdoO9Yz9c1IF`, nodo inicial `0:1`.
- `0:1` es el punto de entrada proporcionado; debe consultarse su tipo real. No se presupone que sea un frame de pantalla implementable.
- El código objetivo utiliza Next.js y los contratos de WordPress/WooCommerce de las otras unidades.
- La fuente de diseño evoluciona; no se pide un monitor automático ni un proceso que aplique cambios sin revisión.
- Skills y MCP apoyan la interpretación; no sustituyen la lectura real del nodo ni la comprobación visual en navegador.

## Suposiciones y cuestiones abiertas

- La lectura del 2026-12-07 confirma una página y cinco frames. No se identificaron variantes móviles ni medidas comerciales suficientes para inferir talles; Code Connect y variables no se consideran verificados por la sola lectura estructural.
- Antes de implementar, acordar cuál pantalla es el primer incremento y si textos/imágenes son contenido real o placeholders de diseño.
- Faltan reglas de responsive y estados de carga/error/vacío si no aparecen en Figma. Los estados necesarios por los contratos comerciales se especifican y revisan por separado.
- Capturas/exports dependen de herramientas y permisos disponibles. Si el MCP por API key no proporciona una capacidad, registrar esa limitación y acordar una vía compatible; no afirmar equivalencia con otro servidor.

Incremento local 2026-11-30 (RF-04): completar ocho productos de prueba publicados para reproducir dos filas de cuatro en escritorio, conservando productos existentes y borradores.

## Incremento vigente — 2026-12-07

Se reutiliza esta unidad: el pedido sigue siendo traducir el archivo KROMA a Next.js. La nueva lectura real amplía la baseline del 29/11 (solo `3:2`) a cinco composiciones en la única página `0:1`; no se atribuye al archivo una versión o lastModified que las herramientas no devolvieron. Referencias privadas: `figma-refs/private/2026-12-07/inventory.json`, `file-structure.txt`, `sha256.json` y seis PNG (cinco frames y una panorámica). El archivo sigue siendo `IaA4pNzxbyPdoO9Yz9c1IF` y todos los frames miden 1440×3317.

| Nodo | Alcance observado | Diferencia frente a la baseline |
| --- | --- | --- |
| `3:2` | Portada, beneficios, ocho destacados y contacto | Refrescar la referencia aprobada sin sustituir el catálogo real. |
| `94:8` | Catálogo, doce espacios 4×3, selector Destacados y paginación | Pantalla de listado específica que no existía en la baseline. |
| `106:8` | Detalle con galería, talle, cantidad, guía y mensajes de entrega/pago | Amplía el detalle funcional existente con una composición propia. |
| `141:2` | Detalle con panel «MI CARRITO», líneas, subtotal, envío y acción de compra | Añade estado abierto del carrito; no es otra ficha de producto. |
| `143:91` | Contacto/email, búsqueda por código postal, resumen y pasos Envío/Pago/Revisión | Diseño parcial de envío; no hay pantallas completas de pago ni revisión que puedan inferirse. |

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-10 | Dado el catálogo `94:8`, cuando se lista o busca | La composición usa las tarjetas reales y admite orden/selección solo con comportamiento implementado; los doce espacios del diseño no obligan a duplicar los ocho productos locales ni fabricar stock. |
| RF-11 | Dado un producto real y el nodo `106:8`, cuando se abre el detalle | Galería, descripción, precio, stock y cantidad corresponden a WooCommerce. Talles/variantes solo se ofrecen si existen en el contrato; la guía no inventa medidas ni disponibilidad. |
| RF-12 | Dado el estado `141:2`, cuando se abre o edita el carrito | El panel permite cerrar, aumentar/disminuir y eliminar intención de compra por IDs/cantidades; el subtotal visible se distingue del total final calculado por WooCommerce. Teclado, Escape y foco funcionan. |
| RF-13 | Dado el diseño parcial `143:91`, cuando se prepara envío/checkout | La parte visual disponible se implementa sin afirmar cotización, pedido o pago. Cualquier preview se identifica como desarrollo; el checkout comercial sigue el contrato y la aceptación de 003. |

Los RF-01 a RF-09 continúan aplicando a cada nuevo frame. RF-05 cuenta ahora con un cambio de alcance real observado; su cierre exige también implementación y comparación, no solo descubrirlo. Las suposiciones históricas «estructura desconocida» quedan resueltas por este inventario; responsive móvil, medidas de talles y ofertas comerciales siguen sin evidencia del diseñador.

Relectura 2026-12-12 (AT-24): la raíz por MCP confirma el mismo inventario de cinco frames; el detalle por nodo está bloqueado por 429 hasta ≈2026-12-13, por lo que a esta fecha no puede afirmarse ni negarse un delta dentro de los nodos. RF-05 se mantiene abierto para esa comparación; no se inventa un cambio remoto para cerrarlo.


