# Revisión

**Reviewer** Revisión local del incremento T-02, 2026-11-30  
**Veredicto** POC local de carrito aceptada parcialmente; aceptación de pagos sin ejecutar

Contrastar [spec.md](spec.md) y [testing.md](testing.md) con el flujo completo. La compatibilidad del plugin con checkout headless o traspaso de carrito no se presume.

| Hallazgo | Requisito y ubicación | Reproducción e impacto | Corrección y comprobación |
| --- | --- | --- | --- |
| H-01 | RF-01; frontera Next.js/WooCommerce | Aún no hay POC real de sesión/carrito. Una redirección al checkout podría perder la cesta. | Ejecutar T-02 y comprobar cesta, cantidades, precio/stock y sesión en el dominio destino. |
| H-02 | RF-02 a RF-04, RF-10 | Medios y cuotas dependen de cuenta/operación; documentación general no acredita disponibilidad del vendedor. | Completar matriz sandbox y verificación comercial/producción autorizada. |
| H-03 | RF-05 a RF-08 | Sin pruebas de notificación y conciliación no se acredita cobro seguro ni ausencia de duplicados. | Probar eventos, retorno manipulado y timeout con efectos desconocidos. |

## Cierre

- Incremento T-02: 20/20 comprobaciones HTTP reales y PHP lint aprobados. Se comprobó conservación de sesión nativa, cantidades, precios del servidor, consentimiento de reemplazo, rechazos y repetición secuencial. [Contrato](../../docs/checkout-handoff.md).
- H-01 queda parcialmente resuelto por la cesta alojada: aún falta evidencia completa del recorrido desde Next.js hasta checkout con el plugin de pagos y cambios de precio/stock entre confirmación y envío. T-02 permanece En curso.
- Límites explícitos: token único por sesión invalida la pestaña anterior; no hay bloqueo de concurrencia; repetir un recibo terminado no restaura una cesta editada posteriormente. Repeticiones secuenciales no equivalen a idempotencia de pedidos. Ruta restringida al entorno local.

- Pendiente: la capacidad crucial de pagos todavía es un requisito de producto.
- Aceptación sandbox y aceptación de producción tienen resultados separados.
- WooCommerce Subscriptions solo se evalúa si el usuario pide cobros recurrentes; no es una dependencia para pagar una compra en cuotas.

## Revisión de preparación · 2026-12-07

Aceptado RF-12 para cálculo técnico local con tarifa sintética:12/12HTTP y sintaxis aprobados. Rechazos no convierten falta de cobertura en envío gratis. WooCommerce conserva autoridad de métodos/importes; destino se valida en servidor y requiere sesión/token/origen. H-02/H-03 siguen abiertos: plugin instalado no habilita cuenta, tarjetas ni cuotas.

Límites: no hay cuenta Correo configurada, no hay credenciales sandbox Mercado Pago, no hay HTTPS/notificaciones públicas y no se probó embalaje multiunidad. Pesos/dimensiones son aproximaciones de fixtures por unidad, no datos comerciales. No se declara producción, cobros ni conciliación. T-02 permanece En curso con sus fallos/concurrencia pendientes; T-07/T-08 sólo verificadas localmente.

## Revisión de contrato Correo3.0.8 · 2026-12-08
Se acepta revisión documentalT-11. Se corrige instrucción antigua de instalación sóloZIP: el manualp4 indica directorioWordPress. MiCorreo incluye selección cotizadorSí/No(p8), y sucursal cabecera es requisito para cotizar/importar(p25). El PDFno justifica fabricar endpoints ni habilitar automatizacionesdeestado(p23). Implementación carrier permanece pendienteT-12/T-13; sin cuenta/medidas reales no hay cotización verificada. No se instalaron plugins ni se efectuaron llamadasAPI remotas en esta revisión.
