# Tareas

| ID | Responsable | Requisitos | Depende de | Zona de escritura | Criterio de cierre | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Planner/Implementer infraestructura | RF-01, RF-02, RF-03, RF-05, RF-08 | Contratos 002/004 y alcance VPS | `deploy/**`, `.dockerignore`, `docs/vps-deployment.md`, skill VPS sanitizada | Paquete revisable con estado/datos separados, instrucciones Linux y ningún secreto versionado. | Verificada |
| T-02 | Reviewer local | RF-01, RF-02, RF-06 | T-01 y storefront implementado | Esta unidad y evidencia privada de validación | Tests de configuración/sintaxis/Compose y build real pasan; versiones y límites documentados. | Verificada |
| T-03 | Coordinator/Implementer remoto | RF-02, RF-04, RF-07, RF-08 | T-02, destino/ruta/revisión/impacto concretos | Solo la aplicación y ruta remota autorizadas | Nueva instalación activa con datos propios; commit/health/catálogo/acceso por túnel observados; sin modificar otras apps. | Pendiente |
| T-04 | Implementer/Reviewer herramientas | RF-05, RF-06 | T-03 y evidencia Figma autorizada | Volúmenes privados de herramientas y evidencia de ciclo | Comandos Node/ciclo manual funcionan en la VPS; límites de autenticación/cuota explícitos. | Pendiente |
| T-05 | Reviewer/Coordinator | RF-03, RF-04, RF-06 | T-03, T-04 | `testing.md`, `review.md` | Resultado por entorno y pendientes reales registrados; respaldo/restauración no se declaran probados sin ejercicio. | Pendiente |

Estados: Pendiente, En curso, Verificada y Bloqueada. La preparación local no cierra T-03/T-04. El despliegue no se confunde con habilitación de pagos de la unidad 003.
