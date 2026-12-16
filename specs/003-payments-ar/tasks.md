# Tareas

| ID | Responsable | Requisitos | Depende de | Zona de escritura propuesta | Criterio para cerrar | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Planner | RF-01, RF-02, RF-03, RF-04, RF-11 | 001 y contrato de 002 | Esta unidad y contrato comercial/documental | País, moneda, modalidad candidata, cuenta sandbox y medios esperados identificados. | Pendiente |
| T-02 | Implementer / checkout | RF-01, RF-08, RF-09 | T-01, catálogo 002 | Frontera Next.js/WooCommerce y plugin mínimo de traspaso si es necesario | POC crea una sesión/cesta válida y recupera timeouts sin duplicar pedidos ni aceptar importes del cliente. | En curso |
| T-03 | Implementer / WooCommerce | RF-02, RF-03, RF-04, RF-09 | T-01 | Configuración de prueba WooCommerce/Mercado Pago; manifiestos sin secretos | Plugin oficial operativo en sandbox y medios/cuotas elegibles comprobados. | Pendiente |
| T-04 | Implementer / integración | RF-05, RF-06, RF-07, RF-08 | T-02, T-03 | Integración de estado y páginas de retorno/consulta asignadas | Estados y notificaciones procesados con identidad estable; retorno no autoritativo y duplicados inocuos. | Pendiente |
| T-05 | Reviewer | RF-01 a RF-09, RF-11 | T-02, T-03, T-04 | `testing.md`, `review.md` y artefactos de prueba redactados | Matriz sandbox ejecutada con evidencia y limitaciones; investigación contrastada. | Pendiente |
| T-06 | Coordinator + operador autorizado | RF-10 | T-05 y habilitación comercial | Configuración del entorno destino y evidencia de esta unidad | Prueba real autorizada y conciliada, condiciones y rollback documentados. | Pendiente |

T-02 y T-03 pueden avanzar en paralelo con contrato estable y zonas distintas. No usar el estado Verificada de sandbox para cerrar T-06. Una credencial o habilitación faltante se registra como dependencia concreta, sin compras ni cambio automático de cuenta.

Incremento T-02 del 2026-11-30: Implementer/Reviewer completaron la página de confirmación y 20 comprobaciones HTTP reales locales; evidencia en testing.md. La POC aislada puede ejecutarse sin cuenta sandbox (dependencia necesaria para pagos, no para esta cesta). T-02 no se cierra hasta completar su recorrido integrado y los casos pendientes descritos en testing.md. T-01 continúa pendiente por identificación de cuenta argentina sandbox y condiciones del vendedor; T-03 a T-06 no se declaran verificadas.

## Incremento preliminar · 2026-12-07

| ID | Responsable | RF | Dependencias | Zona exclusiva | Criterio | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-07 | Implementer/Reviewer WordPress | RF-01,RF-09,RF-12 | Cesta local T-02 | kroma-shipping.php, seed-shipping.php, shipping-preflight.mjs | Sesión real calcula tarifa nativa sintética; rechaza token/origen/destino inválidos; sin cobertura distinto de gratis | Verificada localmente |
| T-08 | Implementer WordPress | RF-12 | Productos de prueba002 | seed-commerce-fixtures.php | Categorías y medidas aproximadas registradas sólo fixtures, kg/cm; no borra productos ni toca UI manual | Verificada localmente |
| T-09 | Implementer/operador | RF-02 aRF-04,RF-09 | Cuenta sandbox/HTTPS | Configuración privada plugin oficial | Plugin preparado y preflight; medios/cuotas sólo se verifican ejecutando matriz sandbox | En curso |
| T-10 | Operador/Implementer | RF-12 | CuentaCorreo/origencompleto/paquetereal | Configuración carrier | Cotización transportista real y comparación checkout con varios destinos/bultos | Pendiente |

T-02 continúa En curso: no cerrar concurrencia, cambio dinámico precio/stock, rollback o pérdida de respuesta con las pruebas de envío. Las cuotas y las notificaciones no fueron ejecutadas en este incremento.

## Manual oficial3.0.8 · 2026-12-08
T-11 — Implementer/Reviewer, RF-13: revisión documental del manual, delta y evidencias privadas. Zona docs/research/correo-argentino-3.0.8.md y esta unidad. Dependencia: PDFaportado. Cierre: texto, hash y páginas relevantes inspeccionadas. **Verificada documentalmente**.
T-12 — Implementer, RF-12/RF-13, dependeT-11+cuenta+paquete: identificar/instalar paquete oficial verificado y comprobar compatibilidad; configurar MiCorreo/cotizador/origen1846/sucursal sin automatizaciones. Zona configuración privada/pluginCorreo. **Pendiente**.
T-13 — Reviewer, RF-12/RF-13, dependeT-12: comparar tarifa domicilio/sucursal con panelCorreo; cambiar CP, múltiples artículos, excedidos, sin cobertura y falloAPI; verificar método/sucursal/importe checkout. Zona pruebas carrier y testing/review. **Pendiente**. No preimponer ni pagar etiquetas.
