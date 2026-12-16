# Plan

## Estrategia

Trabajar por pantallas o componentes delimitados en el archivo real. Planner lee la estructura del punto de entrada, propone el siguiente incremento verificable y registra su procedencia. Implementer obtiene contexto suficiente de los nodos elegidos antes de escribir código; Reviewer compara el render real y los criterios funcionales.

| Requisito | Contrato o cambio | Comprobación prevista |
| --- | --- | --- |
| RF-01 | Inventario inicial de nodos reales dentro del alcance | Lectura autenticada y registro de IDs/nombres/tipos devueltos. |
| RF-02 | Manifiesto de cada incremento con origen, revisión y capturas | Revisar que los IDs consultados existen y corresponden al material utilizado. |
| RF-03 | Mapa de tokens/assets/componentes a representación del proyecto | Inspección de componentes y recursos exportados, con atribución de origen cuando corresponda. |
| RF-04, RF-09 | Comparación de capturas Figma/navegador en el mismo viewport | Evidencia visual y lista de desviaciones; comprobaciones funcionales relevantes. |
| RF-05 | Registro de cambios de origen y unidad SDD ajustada | Ejercicio con cambio real posterior, limitando archivos al delta acordado. |
| RF-06 | Tratamiento de errores y contexto insuficiente | Reproducir error de nodo/acceso en entorno de prueba sin repetir `401`/`403` idénticos. |
| RF-07 | Componentes accesibles e integración con APIs comerciales | Teclado, etiquetas, foco y recorrido catálogo/carrito/checkout. |
| RF-08 | Variantes y reglas responsive documentadas | Comparar viewports diseñados y probar el intervalo entre ellos sin desborde. |

## Contrato de evidencia de diseño

Cada incremento registra en su unidad o artefacto de diseño: `fileKey`, URL y `nodeId` de cada raíz, nombre devuelto, fecha/hora de lectura, revisión/version si la herramienta la expone, herramienta/transporte y referencias a capturas/assets. No inventar un ID de versión ni usar la fecha local como si probara una revisión remota.

La estructura describe jerarquía/posiciones; el contexto de diseño establece propiedades y recursos; la captura es la referencia visual. Si una respuesta es incompleta o truncada, pedir los hijos relevantes por IDs reales antes de implementar. Si solo hay metadatos, no darlos por contexto suficiente de estilos.

Revisar componentes, tokens y assets existentes antes de crear otros. El código generado por herramientas es evidencia/prototipo y se adapta a los contratos Next.js del proyecto. La captura del diseño nunca se convierte en la pantalla final.

## Dependencias y decisiones

- Depende de conexión y skill de `001-project-foundation`. La selección de nodos depende de la lectura real; no se fijan pantallas ficticias en esta spec.
- La lectura de fundación descubrió el frame `3:2`, E-commerce, 1440 × 3317. [Baseline real y brechas](../../docs/research/figma-baseline.md): fotos definitivas, responsive, textos comerciales y oferta de cuotas requieren evidencia/decisiones al implementar. Refrescar el nodo antes de usarlo; esta lectura no cierra una iteración de producto.
- La interfaz visual de catálogo depende del contrato de `002-catalog-admin` y las acciones de compra del de `003-payments-ar`; pueden usarse fixtures marcados durante desarrollo, nunca presentarlos como integración real.
- Si existe Code Connect compatible, utilizar sus mapeos en los nodos conectados. No declararlo instalado o disponible por la sola presencia de un MCP distinto.
- No modificar canvas, bibliotecas o variables remotas sin una petición de escritura que lo autorice.

## Entornos y operación

- Guardar evidencia visual y manifiestos en una zona acordada, sin URLs efímeras como única referencia reproducible. No guardar tokens ni enlaces de acceso privado con secretos.
- Registrar viewport, escala y contenido de datos usados en la captura del navegador. Distinguir variación de datos de una desviación de layout.
- Probar Next.js en navegador real y ejecutar las comprobaciones definidas por el repositorio durante implementación.
- Un error de autenticación se informa sin cambiar cuenta, proveedor o herramienta que altere permisos. Las tareas que no dependan del nodo fallido pueden seguir.

Incremento de muestras: seed-frame.php completa hasta ocho productos visibles exclusivamente en WordPress local; reutiliza el medio sintético registrado y conserva los productos anteriores. Registra IDs para limpieza. Next.js desarrollo consulta sin caché; producción conserva revalidación de 300 segundos.

## Plan del incremento 2026-12-07

1. Archivo de referencia: registrar página única y cinco frames, estructura, captura por frame y panorámica con hashes. La fecha de captura acredita la lectura, no una revisión remota.
2. Contexto: antes de editar cada pantalla, obtener `get_design_context` de su ID real más captura; si es sparse consultar hijos visibles en lote. Descargar los assets según el transporte oficial y mapear callsite/slot/tamaño; reutilizar coincidencias exactas existentes.
3. Implementación: primero listado, luego detalle, después intención de carrito compartida y finalmente preview de envío. La composición de portada se revisa aparte para no introducir deltas accidentales en la referencia aprobada.
4. Validación: tests de lógica y tipos; captura y comparación 1440px por pantalla y 390px para adaptación inferida, sin overflow. El recorrido real termina en confirmación WooCommerce local; no se da por cobrado un pedido.

### Contratos adicionales

- Catálogo y detalle leen `Product` normalizado de 002. No copiar precios, nombres de muestra o la promesa «6 cuotas sin interés» de Figma a la lógica comercial.
- Carrito Next conserva intención de compra (ID/cantidad). Su transporte a WordPress conserva las restricciones del POC local; la nueva UI no amplía automáticamente ese permiso a producción.
- Galería admite medios reales existentes. Una guía de talles sin contenido oficial puede indicar información pendiente; un talle dibujado no acredita una variante comprable.
- Cálculo de envío requiere zonas/métodos reales de WooCommerce. En ausencia de integración verificada, el control no devuelve costos inventados ni recopila contacto para una compra simulada.
- El nodo `143:91` contiene una composición incompleta: crear la vista disponible no autoriza diseñar pasos Pago/Revisión inexistentes ni implementar captura de tarjetas.
- Desktop usa medidas del frame. Móvil se adapta a una columna/drawer accesible como decisión reversible y queda documentado como inferencia, no como frame Figma existente.
- No se escribe en Figma, no se publica ni despliega por este pedido de actualización local. Los cambios remotos de 005 conservan su revisión y evidencia propias.

### Encargos para Qwen

Resolver una fila AT por turno. Paquete: unidad/RF, nodo y fragmento estructurado, PNG local, máximo tres archivos y una prueba de cierre. No pasar el contexto íntegro de cinco frames a cada encargo. Antes de comenzar la siguiente AT, Reviewer registra evidencia real o mantiene Pendiente; si se necesitan más archivos, Coordinator divide la tarea. Se conserva el modelo/proveedor de la sesión. La planificación de abajo no afirma mejoras medidas del modelo.

### Resultado de la estrategia — 2026-12-07

El delta se implementó localmente conservando catálogo real y ocho productos, con preview separada de doce tarjetas de referencia. El carrito conserva únicamente ID/cantidad y recotiza desde la API pública normalizada; precio enviado por cliente es rechazado. Las rutas y assets están mapeados en `config/figma-targets.json` y `config/figma-assets.json`. El nuevo recorrido hasta confirmaciónWoo requiere completarAT-16, sin trasladar automáticamente el guard local del POC a producción.

### Relectura 2026-12-12 (AT-24, bloqueada por 429)

Protocolo tras el bloqueo por rate limit: respetar el `Retry-After` (≈23,7 h desde el 2026-12-12) sin reintentos ni cambio de cuenta; al reanudar, leer primero el inventario raíz (`get_figma_data` de `0:1`, depth 2) y después cada nodo de a uno en secuencia (`figma:sync -- --node <id> --image`), comparando el hash estructural y los PNG contra `figma-refs/private/2026-12-07/sha256.json`. Sólo un hash distinto habilita declarar delta y abrir RF/T en esta unidad; si el inventario raíz ya difiere, se detiene y se registra el hallazgo antes de tocar implementación.
