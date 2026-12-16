---
description: Contrasta una unidad SDD con los cambios y la evidencia disponible.
agent: sdd-reviewer
subagent: true
---

Revisa la unidad SDD indicada por: $ARGUMENTS

Lee AGENTS.md y la skill sdd-work-unit. Contrasta spec, plan y tareas con cambios y pruebas reales. Ejecuta comprobaciones pertinentes dentro de la autorización vigente. Actualiza solo testing.md y review.md de esa unidad; informa hallazgos al Coordinator y no corrijas producción. Distingue pruebas locales, mocks, sandbox y producción; cada criterio sin evidencia queda pendiente o bloqueado con motivo.
