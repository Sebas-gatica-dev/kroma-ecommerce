# KROMA: instrucciones de trabajo

El proyecto usa SDD. Antes de implementar, lee la petición vigente, la unidad correspondiente en `specs/`, y `.agents/skills/sdd-work-unit/SKILL.md`. Reutiliza una unidad que cubra el alcance. Si hace falta otra, copia sus cinco plantillas de `.agents/skills/sdd-work-unit/assets/specs/000-work-unit`. Usa `docs/sdd-workflow.md` para la operación en Codex y OpenCode.

## Contexto y límites

- Stack acordado: WordPress con Gutenberg para contenido editorial, WooCommerce para catálogo, pedidos y administración, Next.js para storefront. Mercado Pago debe comprobarse en integración real; las cuotas no se dan por resueltas con una interfaz de ejemplo.
- Argentina y ARS son supuestos iniciales documentados en las specs, sujetos a confirmación de negocio. Las cuotas de una compra y los cobros recurrentes son capacidades distintas.
- Esta entrega prepara configuración, metodología y especificaciones. Implementar y desplegar la tienda requiere ejecutar las unidades de producto y obtener sus pruebas; no declarar una tienda operativa por tener esas specs.
- No exponer `.env`, tokens de Figma, claves de WooCommerce ni credenciales de Mercado Pago en salida, capturas, fixtures o archivos versionables. Usar los lanzadores y configuración documentados en `README.md`.

## Roles y coordinación

Coordinator mantiene el alcance y asigna tareas; Planner define RF, contratos y T; Implementer cambia y prueba; Reviewer contrasta evidencia y criterios. Delega trabajo independiente cuando aporte valor. En un harness sin subagentes, ejecuta los mismos roles secuencialmente y registra esa limitación.

Cada encargo incluye unidad, RF/T, dependencias resueltas, archivos de escritura exclusivos, entregable, pruebas esperadas y permisos ya concedidos. No delegar tareas dependientes en paralelo ni asignar el mismo archivo a dos agentes. Los subagentes informan hallazgos y bloqueos al Coordinator. Todos heredan el modelo y proveedor de la sesión: no fijar otro en agentes, comandos o delegaciones, ni cambiarlo ante un fallo.

Mantén `spec.md`, `plan.md`, `tasks.md`, `testing.md` y `review.md` alineados. Distingue Pendiente, En curso, Verificada y Bloqueada. Solo marca una tarea Verificada cuando su criterio tiene evidencia observada. El cierre distingue validación local, simulación, sandbox y producción; una prueba pendiente impide declarar esa capacidad verificada.

## Figma como fuente de diseño

Archivo: `IaA4pNzxbyPdoO9Yz9c1IF`, página inicial `0:1`, [KROMA](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1). Lee `.agents/skills/kroma-figma/SKILL.md` al interpretar o implementar cambios visuales.

Antes de implementar, descubre frames y obtiene contexto estructurado del nodo concreto, assets, estilos/tokens y una captura. No infieras pantallas inexistentes desde el nombre del archivo o una página vacía. Registra node ID, fecha de lectura y versión/lastModified cuando estén disponibles. Revisa diferencias frente a la última evidencia; subir un diseño no autoriza publicarlo ni escribir en Figma.

## Verificación y errores

Usa los comandos reales del `README.md` y las pruebas definidas por la unidad. No inventes resultados ni conviertas ausencia de infraestructura en éxito. Corrige hallazgos y repite solo las pruebas afectadas. Para pagos comprueba importes del servidor, estados, duplicados y reconciliación; el retorno del navegador no acredita el cobro.

Clasifica los errores antes de reintentar. No repetir un 401/403 idéntico sin corregir autenticación. Tras timeout de una escritura remota, inspecciona el estado antes de repetirla. No sustituir host, cuenta, proveedor, modelo o estrategia con efectos distintos sin la autorización aplicable. Conserva las decisiones del usuario y continúa el trabajo independiente.
