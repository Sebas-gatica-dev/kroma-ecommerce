# Tareas

| ID | Responsable | Requisitos | Depende de | Zona de escritura | Criterio para cerrar | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Implementer / harness | RF-01, RF-02, RF-03 | — | `AGENTS.md`, `.agents/skills/sdd-work-unit/`, `.opencode/agents/`, `.opencode/commands/`, `.codex/agents/`, `docs/sdd-workflow.md` | Skill y roles portables presentes, sin modelo fijado y con mecanismo de delegación documentado. | Verificada |
| T-02 | Implementer / configuración | RF-04, RF-05 | — | `opencode.json`, `.codex/config.toml`, scripts/configuración local de Figma, `.gitignore` | Configuración validada y lectura real intentada; secreto ausente de archivos versionables y salidas. | Verificada |
| T-03 | Implementer / integración Figma | RF-06 | T-02 | Skills de Figma y documentación de conexión, excluida la zona de T-01 | Procedencia y capacidades de lo instalado verificadas y documentadas. | Verificada |
| T-04 | Planner | RF-07 | — | `specs/002-catalog-admin/`, `specs/003-payments-ar/`, `specs/004-figma-storefront/` | Tres unidades completas con cinco documentos, criterios observables y estado futuro explícito. | Verificada |
| T-05 | Implementer / investigación | RF-08 | — | `docs/research/commerce-payments-ar.md` | Fuentes oficiales con fecha, costos y límites de cuotas/recurrentes documentados. | Verificada |
| T-06 | Reviewer | RF-01 a RF-09 | T-01, T-02, T-03, T-04, T-05 | `specs/001-project-foundation/testing.md`, `review.md` | Evidencia integrada contrastada contra cada RF; hallazgos resueltos o pendientes explícitos. | Verificada |
| T-07 | Coordinator | RF-09 | T-06 | `specs/001-project-foundation/`, documentación principal de entrega | Estado final refleja lo efectivamente verificado y comunica limitaciones sin afirmar tienda operativa. | Verificada |

Estados: Pendiente, En curso, Verificada y Bloqueada. Solo Coordinator actualiza el contrato entre zonas. T-03 puede realizar investigación independiente antes de T-02, pero la comprobación de capacidades depende del servidor efectivo.
