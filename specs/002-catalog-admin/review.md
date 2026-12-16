# Revisión

**Reviewer** Revisión independiente de contratos/código y Coordinator de integración  
**Fecha** 2026-11-29  
**Veredicto** T-01 a T-05 cuentan con evidencia local. T-06 sigue abierta para la revisión integrada y el criterio de checkout de la unidad 003; T-07 requiere validación en macOS.

Contrastados [spec.md](spec.md), [plan.md](plan.md), [testing.md](testing.md), implementación y [revisión independiente](../../docs/review-catalog-local.md). Se retomó el alcance T-01/T-02 autorizado en OpenCode; la cuota del proveedor de OpenCode no se trató como un motivo para modificar su configuración.

| Hallazgo | Requisito y ubicación | Reproducción e impacto | Corrección y comprobación |
| --- | --- | --- | --- |
| H-01 · Resuelto | RF-01, RF-02, RF-05, RF-06; backend | Existían planificación y compose inicial, sin aplicación verificada. | Entorno real, dos arranques, 15/15 y 9/9 focalizadas, cuatro rechazos de tamaño y alta visual en Edge. Versiones e imágenes fijadas registradas. |
| H-02 · Pendiente de tareas futuras | RF-09; checkout | No se ha comprobado el recálculo de compra ni un pedido con pagos reales. | T-03/T-05 cuentan con evidencia local; RF-09 checkout y pagos corresponden a la unidad 003. |
| H-03 · Resuelto | RF-04, RF-09; contrato Store API | Se confundían colección vacía/404 y campos raw con vista normalizada. | Contrato corregido y origen real comprobado: borrador por ID 404, colección por slug 200 [], stock mediante campos reales. |
| H-04 · Resuelto | RF-05; permisos efectivos | Inspeccionar solo el rol persistido no detectaba permisos dinámicos sobre usuarios/clientes. | Mu-plugin limita edit_users/create_customers; pruebas efectivas y HTTP 403 sin cambios, administrador preservado. |
| H-05 · Resuelto | RF-06; escrituras parciales | Validar solo tras el guardado de wp_posts podía conservar parcialmente título/estado. | Preflight del formulario y REST, validación anterior al datastore, snapshots del producto completo; formulario válido también comprobado. Edición masiva no implementada, bloqueada antes de escribir. |
| H-06 · Resuelto | RF-02, RF-06; tamaño de cargas | 11 MiB/13 MiB se rechazaban con códigos/motivos genéricos. | Preflight específico; cuatro casos REST/nativos responden 413 y mensajes 10/12 MiB correctos. |
| H-07 · Pendiente de evidencia | RF-10 | La guía usa PowerShell 7 multiplataforma, pero el script no se ha ejecutado en el Mac destinatario. | Mantener T-07 pendiente hasta observar el arranque en macOS y verificar las dos URLs; no registrar como prueba una validación en Windows. |

## Cierre

- T-01 y T-02 verificadas dentro del entorno local y alcance autorizado; sin hallazgos bloqueantes abiertos de este incremento.
- WordPress/WooCommerce administran productos simples con precio, descripción, imágenes y galería; se probaron rutas reales del operador y casos de rechazo sin cambios parciales.
- Los secretos y evidencias privadas quedan fuera de Git. La autenticación temporal de pruebas fue revocada y los fixtures efímeros eliminados.
- T-03, T-04 y T-05 cuentan con implementación local y evidencia focalizada; T-06 sigue pendiente para la revisión integrada final. RF-09 checkout no se declara completo hasta cerrar la unidad 003.
- T-07 tiene instrucciones Mac preparadas, pero la ejecución en el equipo destino sigue pendiente.
- Impuestos, envío, catálogo definitivo, TLS y operación comercial siguen abiertos. No se instaló Mercado Pago ni se cobró una transacción en este incremento.

## Revisión T-03 — 2026-11-30
T-03 verificada localmente mediante 11/11 pruebas, TypeScript, build y contrato de catálogo contra WooCommerce real (ocho productos). Se corrigió la discrepancia documental que la mantenía Pendiente. No hizo falta cambiar código: el adaptador ya estaba implementado. Advertencias img no bloqueantes conservadas para no alterar assets y composición aprobados. T-06 permanece abierta para checkout de unidad 003; este cierre no acredita pagos, cuotas ni producción.

Enlace local hacia POC003 revisado: payload solo identidad/cantidad, sin URL destino arbitraria ni precios. 14/14 pruebas y navegación real hasta confirmación WordPress; agotado sin enlace. La habilitación producción queda excluida por condición NODE_ENV y destino local. Esta prueba no verifica pago ni checkout completo.
