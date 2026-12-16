# Evidencia de pruebas

**Estado** POC local de sesión/carrito probada; matriz de pagos pendiente. No se ha procesado ningún pago como parte de esta especificación.

## POC local observada · 2026-11-30

RF-01, parte de RF-08/RF-09 / T-02: `node wordpress/tests/checkout-handoff.mjs` terminó con **20/20 comprobaciones** contra WordPress/WooCommerce real en `http://localhost:8080`, usando una sesión HTTP aislada. Resultado redactado: `wordpress/.local/checkout-handoff-result.json`.

- GET muestra consentimiento explícito y token de sesión, sin agregar líneas.
- POST válido mantiene dos productos con cantidades 2+1 en la Store API de la misma sesión. El total de líneas coincide con los precios recuperados del servidor, sin importar un precio del cliente.
- Token falso y origen ajeno devuelven 403. Repetición secuencial válida conserva tres unidades, sin sumarlas nuevamente.
- Nueve selecciones rechazadas: vacío, borrador, agotado, cantidad negativa/fraccionaria/mayor que diez, campo extra `price`, IDs duplicados y más de veinte líneas. El carrito anterior queda intacto.
- PHP lint de `kroma-checkout.php`: sin errores. Se inspeccionó que el traspaso no llama a creación de pedidos ni captura datos de tarjeta.

Pendiente: cambio de stock/precio entre GET y POST probado dinámicamente, rollback ante fallo de plugin al agregar, concurrencia y pérdida real de respuesta; integración del enlace Next.js y apertura visual del checkout se registra por separado en 002. Las verificaciones de cuotas/pagos/notificaciones de la tabla siguiente continúan pendientes. No extrapolar este resultado a sandbox o producción.

Evidencia del agente de catálogo en navegador: detalle Next.js del producto 35 → enlace de desarrollo → GET en origen canónico `localhost:8080`, página «Confirmar carrito», aviso de reemplazo y Gorillaz × 1 con precio actual 25.000 ARS. Producto agotado no presenta enlace. Captura `.local/qa/3000/checkout-confirmation.png`. No se envió POST ni pedido desde este recorrido visual; no acredita todavía la apertura del checkout con Mercado Pago.

| Requisito | Escenario y comando o paso | Entorno | Resultado | Evidencia a obtener |
| --- | --- | --- | --- | --- |
| RF-01 | Transferir dos productos desde Next.js; alterar cantidad/precio enviados; cambiar stock antes de pagar | Staging integrado | Pendiente | Carrito y total recalculados por WooCommerce; entradas inválidas rechazadas. |
| RF-02 | Abrir checkout del plugin oficial con cuenta argentina de prueba | Sandbox Mercado Pago | Pendiente | Versiones, modalidad y medios realmente ofrecidos. |
| RF-03 | Pagar con crédito elegible en una cuota y múltiples cuotas; probar tarjeta no elegible | Sandbox; luego producción autorizada | Pendiente | Cuotas/importe/total mostrados y resultado; declarar lo que sandbox no pueda reproducir. |
| RF-04 | Probar débito y tarjeta Mercado Pago según casos oficiales; verificar saldo si está habilitado | Sandbox; disponibilidad real al habilitar cuenta | Pendiente | Matriz por producto de tarjeta y método; ausencia de promesas de cuotas para débito/prepaga. |
| RF-05 | Aprobar pago y recibir notificación válida | Sandbox + WooCommerce | Pendiente | Un pedido y una referencia, transición y stock correctos. |
| RF-06 | Rechazo, pendiente, cancelación, cierre del navegador y URL de retorno manipulada | Sandbox + navegador | Pendiente | Mensajes y estado coherentes; manipular URL no marca pagado. |
| RF-07 | Reproducir evento duplicado, fuera de orden e inválido con el mecanismo soportado | Staging | Pendiente | Sin doble cargo/pedido/descuento de stock; evento inválido no altera estado. |
| RF-08 | Interrumpir respuesta al crear pedido/checkout y reconciliar antes de repetir | Staging | Pendiente | Identidad del intento conservada y ninguna creación duplicada. |
| RF-09 | Inspeccionar bundle, requests y logs en recorridos positivos y negativos | Desarrollo + staging | Pendiente | Ausencia de claves privadas/PAN/CVV en superficie propia. |
| RF-10 | Verificar HTTPS, cuenta real, medios/cuotas y notificaciones con prueba mínima autorizada | Producción | Pendiente | Pedido y pago conciliados; monto, autorización y resultado registrados sin datos de tarjeta. |
| RF-11 | Revisar costos core, hosting, extensiones y comisiones con fuentes | Investigación + panel vendedor cuando exista | Pendiente | Fecha, enlaces y cotización aplicable; recurrentes separados de cuotas. |

## Repetición

Registrar por caso: fecha, versión, entorno, modalidad, moneda, importe de prueba, método, número de cuotas ofrecidas/elegidas, ID de pedido y referencia de transacción redactada, estado inicial/final y notificación recibida. Usar exclusivamente tarjetas y cuentas de prueba oficiales en sandbox. No copiar números completos de tarjeta ni secretos a evidencias.

Ejecutar la POC de carrito antes de la matriz de pagos. Si el proveedor no ofrece un medio/cuotas en sandbox, registrar la limitación y el caso pendiente de validar con la cuenta comercial; no sustituirlo por una simulación exitosa. Un pago real requiere autorización en el momento de ejecución y una política de prueba acordada.

## Envío local y preparación · 2026-12-07

`node wordpress/tests/shipping-preflight.mjs`: **12/12 comprobaciones HTTP aprobadas** contra WooCommerce local real. Reporte privado `wordpress/.local/shipping-preflight-result.json`. Prueba selección/confirmación sin pedido, formulario con token y aviso sintético, origen ajeno403, tokenfalso403, CPinválido400, destino1000calculado, labelSDD-TEST y StoreAPI price12345 unidades menores ARS, destino9000sinmétodos y conservación de producto. PHP lint de plugin y seed: sin errores; JS syntax: correcto.

La tarifa es Flat Rate sintética configurada por fixture: no equivale a cotización Correo Argentino. Tests usan sesión aislada y datos ficticios; no se guardan datos de comprador real ni se crean pedidos/pagos. Fixtures marcados recibieron categorías17/18 y medidas aproximadas0,25kg30×25×3cm; siete publicados marcados, UI19 intacto. El origen1846 fue confirmado por usuario.

Instalación oficial Mercado Pago8.11.0 completada sin activar y sin vincular cuenta. HTTPS local no disponible; sandbox y notificaciones pendientes. El preflight se guarda en `wordpress/.local/payment-preflight.json`. No confundir plugin instalado con medios habilitados o pago probado.

## Revisión manual3.0.8 · 2026-12-08
RF-13/T-11: PDFlocal27páginas físicas, hashSHA256 y extracción Poppler conservados en .local/correo-manual. Inspección visual de páginas impresas8,22,23 (archivos page-9.png,page-23.png,page-24.png): selección cotizadorMiCorreo, defaults peso/dimensiones y recargo/descuento, automatizaciones/prefijo. Resultado documental aprobado. No se ejecutó instalación, autenticación ni cotizaciónCorreo. T-12/T-13 pendientes; pruebas sintéticas12/12 anteriores no cambian de alcance. [Detalle](../../docs/research/correo-argentino-3.0.8.md).
