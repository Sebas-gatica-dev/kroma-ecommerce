# SDD para KROMA

La metodología compartida vive en `AGENTS.md` y `.agents/skills/sdd-work-unit/`. Parte del módulo local solicitado `sgdev-sdd-library/skills/sdd-work-unit`, incluyendo sus cinco plantillas. La adaptación conserva los roles y la política de modelo heredado, y permite solicitar una decisión en el harness disponible cuando sea necesaria. No depende de una herramienta de delegación específica.

## Unidad de trabajo

Una unidad es `specs/NNN-nombre/` con cinco archivos. `spec.md` expresa resultados observables RF-xx; `plan.md` fija decisiones, contratos y comprobaciones; `tasks.md` asigna T-xx, dependencias y zonas de escritura; `testing.md` relaciona RF con escenario, entorno, resultado y evidencia; `review.md` recoge hallazgos, correcciones comprobadas y veredicto.

Reutiliza una unidad que cubra el alcance. Para una nueva, copia `.agents/skills/sdd-work-unit/assets/specs/000-work-unit` y sustituye sus marcadores por información concreta antes de implementar. Los estados de tarea son Pendiente, En curso, Verificada y Bloqueada. Una condición de aceptación futura se registra como prueba pendiente hasta ejecutarla.

## Ejecución y delegación

| Rol | Responsabilidad | Escritura habitual |
| --- | --- | --- |
| Coordinator | Alcance, decisiones, dependencias e integración | Índice/estado de unidad y tareas tras reunir evidencia |
| Planner | RF, contratos y descomposición | `spec.md`, `plan.md`, `tasks.md` de la unidad asignada |
| Implementer | Cambios y pruebas por tarea | Solo archivos del producto asignados; entrega evidencia al Coordinator |
| Reviewer | Contraste independiente y hallazgos | `testing.md`, `review.md` de la unidad asignada |

La asignación explícita prevalece sobre la zona habitual. Cada encargo incluye pedido vigente, unidad, RF/T, dependencias resueltas, archivos exclusivos, resultado esperado, evidencia y permisos concedidos. Los agentes no comparten archivos de escritura; si dos tareas los necesitan, se ejecutan en secuencia o se redistribuyen antes de empezar. Un cambio de contrato vuelve al Coordinator antes de afectar a otros bloques.

Ejemplo de encargo:

```text
Unidad: specs/NNN-unidad
Tarea y requisitos: T-xx; RF-xx
Dependencias: T-yy verificada; contrato en plan.md
Zona exclusiva: rutas concretas asignadas
Entregable: comportamiento y prueba observables
Evidencia: comandos/pasos, entorno y resultado sin secretos
Permisos: solo el alcance autorizado en la petición vigente
Devuelve: archivos cambiados, evidencia, desviaciones y bloqueos
```

El Coordinator reúne resultados y el Reviewer contrasta criterios. Si encuentra un fallo, implementación lo corrige y se repiten las pruebas afectadas. El cierre identifica qué se probó localmente, en simulación, en sandbox y en producción. Tener una spec o un mock no demuestra funcionamiento real.

## Codex

Inicia `codex` desde la raíz. `AGENTS.md` establece la metodología; la skill se descubre en `.agents/skills/sdd-work-unit`. Pide, por ejemplo:

```text
Usa $sdd-work-unit para continuar specs/NNN-unidad.
Coordina planificación, implementación y revisión con los agentes SDD.
```

Los perfiles del proyecto están en `.codex/agents/sdd_coordinator.toml`, `sdd_planner.toml`, `sdd_implementer.toml` y `sdd_reviewer.toml`. La conversación principal puede desempeñar Coordinator y delegar en los otros perfiles. No se configura un modelo en los perfiles: conserva la selección efectiva de la sesión. La configuración MCP y el límite de concurrencia pertenecen a `.codex/config.toml` y a los permisos efectivos del usuario.

Se verificó la CLI local `codex-cli 0.171.0-alpha.13.2`. El esquema actual de perfiles usa `name`, `description` y `developer_instructions`; hereda permisos y MCP del padre. [Documentación oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents). La lectura de reglas de proyecto se documenta en [AGENTS.md de Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md).

## OpenCode

Inicia `opencode` desde la raíz con la configuración del proyecto. Usa:

```text
/sdd continuar specs/NNN-unidad
/figma analizar cambios del frame indicado y preparar la unidad
/sdd-review specs/NNN-unidad
```

`/sdd` y `/figma` seleccionan `sdd-coordinator`. `/sdd-review` ejecuta `sdd-reviewer` en una sesión hija. Los cuatro perfiles están en `.opencode/agents/`; sus nombres son `sdd-coordinator`, `sdd-planner`, `sdd-implementer` y `sdd-reviewer`. Ningún comando o perfil fija `model`.

Se verificó OpenCode `v2.0.21`. Descubre agentes Markdown en `.opencode/agents`, comandos en `.opencode/commands` y skills compartidas en `.agents/skills`. Consulta las fuentes oficiales de [agentes](https://opencode.ai/docs/agents/), [comandos](https://opencode.ai/docs/commands/) y [skills](https://opencode.ai/docs/skills/). No se copió el esquema V1 de permisos a esta configuración V2.

## Figma y cambios del diseño

Usa `.agents/skills/kroma-figma/SKILL.md` para KROMA. El MCP configurado es Framelink, con el token local cargado por el lanzador; las skills oficiales de Figma pueden exigir el MCP oficial OAuth y no amplían por sí solas las herramientas de Framelink. Primero inspecciona las herramientas disponibles y usa estructura de nodos más captura/exportación del frame concreto.

`npm run mcp:check` comprueba el protocolo y acceso configurados; `npm run figma:sync` obtiene evidencia del diseño. Cada trabajo visual registra nodo, fecha y versión/lastModified disponible, compara cambios y define RF/T. Ninguno de estos pasos acredita fidelidad de una implementación: debe compararse también la página renderizada con el frame. La lectura se hace al iniciar el trabajo; no hay vigilancia automática del archivo.

## Comprobaciones y bloqueos

Ejecuta `npm run check` para las validaciones locales de configuración y specs. Ejecuta `npm run mcp:check` cuando cambie la conexión; consulta el `README.md` para preparar el token y las limitaciones. Las unidades de producto definen además sus pruebas WordPress, Next.js y Mercado Pago.

Un fallo externo deja pendiente la capacidad dependiente; conserva los resultados comprobados y continúa tareas independientes. No repetir un 401/403 idéntico, cambiar automáticamente de modelo/proveedor ni repetir una escritura remota tras timeout sin inspeccionar sus efectos. Si una decisión nueva requiere autorización y el harness no puede obtenerla, devuelve el bloqueo al Coordinator y detén esa acción.
