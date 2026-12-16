# Revisión

**Reviewer** Agente independiente de revisión; integración final por Coordinator  
**Fecha** 2026-11-29  
**Veredicto** Aprobada para la fundación local y la entrega de especificaciones, con limitación de dependencia documentada.

Se contrastó [spec.md](spec.md) con [testing.md](testing.md), configuración efectiva, scripts y [revisión independiente](../../docs/review-foundation.md). La aprobación no comprende funcionalidad comercial de las unidades futuras.

| Hallazgo | Requisito y ubicación | Reproducción e impacto | Corrección y comprobación |
| --- | --- | --- | --- |
| H-01 · Resuelto | RF-06; `scripts/sync-figma.mjs` | HTTP 200 HTML se podía guardar como PNG y declararse correcto. | Verificación MIME, firma e IHDR; casos inválidos y PNG válido repetidos por Reviewer en entorno aislado. |
| H-02 · Resuelto | RF-06, RF-09; `scripts/sync-figma.mjs` | Un fallo de imagen dejaba snapshot estructural nuevo sin referencia actualizada. | Manifiesto guardado antes de exportación, estados pending/complete/failed y error explícito. Primer fallo y 502 posterior repetidos correctamente. |
| H-03 · Resuelto | RF-04, RF-05; `opencode.json` | OpenCode informó Connection closed con negociación automática, aunque el lanzador SDK leía el archivo. | Cwd y tiempos explícitos, protocolo legacy compatible; diagnóstico nativo final `figma connected`. |
| L-01 · Limitación conocida | RF-06, RF-09; dependencia Framelink/Zod 3 | Audit reporta dos entradas high por una misma asesoría de agotamiento de memoria. | SDK y AJV corregidos; Zod no migrado ciegamente de versión mayor. Riesgo descrito en documentación, configuración solo stdio local y reevaluación upstream pendiente. No se declara corregido. |

## Cierre por requisito

- RF-01: skill solicitada incorporada con plantillas y adaptación portable registrada.
- RF-02 y RF-03: cuatro roles configurados sin modelo fijado; delegación real con zonas separadas en esta entrega. Descubrimiento OpenCode y configuración Codex comprobados.
- RF-04 y RF-05: importación selectiva, exclusión Git, validación de configuración, arranque MCP, lectura real KROMA y conexión nativa OpenCode comprobados.
- RF-06: skills instaladas con procedencia; límites de Framelink y OAuth oficial explícitos; snapshot y captura reales, sin afirmar fidelidad de una implementación inexistente.
- RF-07 y RF-08: unidades de catálogo/admin, pagos y Figma completas; investigación de costos oficial con fecha y condiciones.
- RF-09: evidencia integrada, dos fallos corregidos con pruebas repetidas, y límites comunicados.

T-01 a T-07 quedan verificadas para esta unidad. No hay pendientes de implementación dentro de su alcance local. Las pruebas de catálogo, pagos, cuotas, conciliación y tienda visual corresponden a 002–004 y permanecen pendientes. El siguiente trabajo debe empezar por sus decisiones de entorno y la POC del carrito/checkout, sin declarar capacidad de cobro antes de probarla.
