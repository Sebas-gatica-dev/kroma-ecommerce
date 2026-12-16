---
name: sdd-work-unit
description: Ejecuta una unidad de desarrollo guiado por especificación con coordinación, planificación, implementación, pruebas y revisión trazables. Úsala cuando se solicite SDD o un flujo por roles con evidencia y entrega verificable.
---

# Unidad de trabajo SDD

Lee las reglas del proyecto y la petición. Reutiliza una unidad ya iniciada si cubre el mismo alcance. Para una unidad nueva, copia [el esqueleto](assets/specs/000-work-unit) como `specs/NNN-nombre` y adapta sus cinco Markdown al tamaño de la entrega.

## Roles y responsabilidades

1. **Coordinator** mantiene la petición, el alcance autorizado y el estado de integración. Encarga a Planner la unidad inicial. Aclara una condición cuando pueda cambiar materialmente la entrega y el contexto no permita inferirla. Registra las suposiciones reversibles y sigue con el trabajo independiente.

2. **Planner** registra resultados verificables en `spec.md` con IDs `RF-01`, fija decisiones y contratos en `plan.md` y divide el alcance en tareas `T-01` en `tasks.md`. Cada tarea identifica requisitos, dependencias, zona de escritura y criterio de cierre.

3. **Implementer** toma una o más tareas coherentes, realiza los cambios y ejecuta sus pruebas. Comunica archivos, comandos, resultados y desviaciones. Actualiza el contrato con Coordinator cuando afecta a otros bloques.

4. **Reviewer** contrasta los resultados y pruebas con cada criterio. En `testing.md` enlaza el requisito con la prueba, el entorno y el resultado. En `review.md` registra los hallazgos, su corrección y el veredicto. Distingue una simulación de una prueba contra infraestructura real.

## Errores, reintentos y confirmaciones

- Clasifica el error antes de actuar. Reintenta solo fallos transitorios conocidos cuando la operación sea idempotente y se sepa que no produjo efectos. Limita los intentos y usa backoff; informa los intentos y el resultado.
- No repitas un `401`/`403` idéntico: requiere corregir o confirmar autenticación/autorización. No cambies credenciales, proveedor ni modelo por cuenta propia.
- Si un comando remoto o una escritura pudo haberse ejecutado antes de un timeout/desconexión, trata el resultado como **desconocido**. Inspecciona el estado primero; no vuelvas a ejecutarlo hasta descartar efectos previos o recibir autorización explícita.
- No cambies automáticamente a otro host, cuenta, entorno, proveedor o estrategia que pueda alterar datos o permisos. Si ese cambio requiere autorización nueva, explica opciones y consecuencias y usa la confirmación disponible en el harness: `question` en OpenCode o la interacción con el usuario en Codex. Conserva la autorización ya concedida. Si no puedes obtener una decisión necesaria, detén solo la acción dependiente y registra el bloqueo; no simules una respuesta. Los subagentes devuelven la decisión pendiente al Coordinator.
- Registra el tipo de error, si el resultado es conocido, la idempotencia, intentos, decisión y evidencia, sin incluir secretos.
- No afirmes mejoras de velocidad o resiliencia sin una comparación reproducible en condiciones descritas.

## Flujo de Trabajo

1. **Coordinator** inicia la unidad y establece el contexto
2. **Planner** define especificaciones, plan y tareas con criterios de verificación
3. **Implementer** ejecuta tareas y pruebas; comunica fallos y bloqueos sin ocultarlos
4. **Reviewer** valida resultados y verifica estrategias de resiliencia
5. **Coordinator** ensambla cambios y cierra la unidad con evidencia completa

## Al Delegar

Incluye petición y decisiones vigentes, rutas, tarea, dependencias, entregable y evidencia. Ordena las tareas que comparten dependencias. Ejecuta en paralelo las que pueden avanzar sin esperar resultados ni editar los mismos archivos. En un entorno de un solo agente, desempeña los cuatro roles en el mismo turno y revisa nuevamente los criterios antes de cerrar. Para trabajos grandes, divide por entregable y ejecuta primero pruebas focalizadas, luego las integradas en los entornos pedidos. Usa las herramientas del proyecto.

## Cierre de Unidad

El coordinador ensambla los cambios, devuelve los hallazgos a implementación y repite las pruebas afectadas. Cierra la unidad contrastando cada resultado con la spec y marcando lo verificado, fallido o pendiente según la evidencia. Continúa las operaciones que el usuario ya autorizó. Si hay un bloqueo externo real, conserva el trabajo comprobado y registra qué falta. Exporta la unidad a un registro cuando se solicite, sin copiar credenciales.

## Multi-Entorno

Si el encargo incluye una instalación local y una VPS, aplica la misma revisión y migraciones en ambos entornos. Conserva datos y configuración propios de cada instalación. Registra por entorno la revisión probada, las diferencias de conectividad o de modelo y el resultado contra servicios reales. En un reporte de calidad, reproduce la conversación o entrada original y comprueba la salida en ambos entornos con el cambio.

## Modelo de ejecución

Todos los roles usan el proveedor y modelo efectivos de la sesión que inicia la unidad. Las definiciones de agente no fijan `model` y Coordinator no pasa un modelo alternativo al delegar. Los roles pueden tener instrucciones y permisos distintos, no un motor distinto. Un error, indisponibilidad o falta de créditos se informa como bloqueo; no se cambia a otro modelo automáticamente.

## Adaptación del proyecto

Esta copia parte de `sgdev-sdd-library/skills/sdd-work-unit`; sus cinco plantillas se conservan en `assets/specs/000-work-unit`. Consulta `AGENTS.md` y `docs/sdd-workflow.md` desde la raíz del proyecto para los adaptadores Codex/OpenCode, la asignación de archivos y la evidencia de Figma. Los nombres de herramientas dependen del harness; la metodología no depende de una API de delegación particular.

## Al delegar y cerrar

Incluye petición, unidad, rutas, requisitos, tareas, dependencias, entregables, evidencia y permisos concedidos. Ejecuta en paralelo solo tareas independientes que no escriban los mismos archivos. Coordinator revisa nuevamente los criterios y reúne las pruebas antes del cierre. Si una acción necesita autorización nueva y no hay un mecanismo de confirmación disponible en el harness, no simules la decisión: detén esa acción y registra el bloqueo.

## Multi-entorno

Si el encargo incluye una instalación local y una VPS, registra por entorno la configuración probada, diferencias y resultados reales. No ejecutes comandos remotos de nuevo tras un timeout/desconexión si pudieron producir efectos; inspecciona el estado o pide autorización explícita primero. No copies credenciales o prompts privados a los artefactos.
