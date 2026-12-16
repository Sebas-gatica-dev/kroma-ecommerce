# Preparación de pruebas de pago KROMA

Revisión documental del 2026-12-07 para `003-payments-ar`, RF-01 a RF-11. Este documento es un procedimiento pendiente de ejecución sandbox; no acredita conexión a una cuenta, pagos ni producción. La POC local de carrito se verifica por separado en `testing.md` de esa unidad.

## Contrato y precondiciones

WooCommerce es la autoridad de precios, stock, impuestos, envío, total y pedido. Next.js transmite intención de compra mediante IDs y cantidades. El retorno del navegador no confirma un cobro; la actualización depende del plugin y la conciliación con Mercado Pago.

- Registrar commit, versiones efectivas de WordPress, WooCommerce y plugin oficial, modalidad, país y moneda antes de ejecutar la matriz.
- Empezar con checkout alojado WooCommerce y candidato Checkout Pro. Checkout API para tarjetas es una modalidad diferente: permite crédito/débito dentro de la tienda. Evaluar su compatibilidad en una prueba separada; no implementar captura de tarjetas en Next.js. [Tarjetas oficial](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/checkout-api/cards).
- Identificar vendedor de prueba y comprador de prueba distintos del país elegido. La guía específica del plugin debe prevalecer sobre recetas genéricas de otros SDK. Seguir su flujo de vinculación y verificar la identidad del vendedor de prueba, aunque la etiqueta del panel diga producción; nunca conectar una cuenta vendedora real para salvar un fallo sandbox. [Guía WooCommerce](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/integration-test).
- Ingresar credenciales únicamente en el administrador autorizado de WordPress/plugin o almacén privado previsto. No agregarlas a `.env` del storefront, argumentos de consola, capturas, fixtures ni conversaciones. Cerrar sesiones comprador/vendedor o usar perfiles separados para no mezclarlas.
- Preparar un destino HTTPS autorizado y una URL de notificaciones alcanzable por Mercado Pago para la prueba integrada. Localhost y una captura del checkout no acreditan entrega de notificaciones. La salida a producción exige SSL y pruebas completadas. [Requisitos oficiales](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/additional-content/goto-production?scope=prod).
- Usar exclusivamente los datos de prueba oficiales y escenarios de titular de la modalidad elegida. No guardar PAN/CVV, tampoco de prueba, en este repositorio. [Compras de prueba](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases).

## Matriz de aceptación

Todos los casos siguientes están **Pendientes de sandbox**. Guardar un reporte redactado con caso, fecha, entorno, referencia interna del pedido/pago, estado anterior/posterior, importes, moneda, stock antes/después y resultado. No capturar datos personales ni secretos. La repetición de eventos se prepara sólo sobre una operación de prueba y con el mecanismo soportado por el proveedor/plugin.

| Caso / RF | Acción | Criterio observable |
| --- | --- | --- |
| Importe / RF-01, RF-09 | Cambiar precio/stock en WooCommerce entre selección y confirmación; intentar enviar precio/total desde cliente | Se recalcula o rechaza; no se usa importe del navegador; total final incluye envío/impuestos del servidor. |
| Aprobado / RF-05 | Ejecutar escenario oficial de aprobación | Proveedor y pedido coinciden; referencia de transacción persistida y stock aplicado una sola vez. |
| Rechazado / RF-06 | Ejecutar escenario oficial de rechazo | Pedido no queda pagado; mensaje recuperable y stock coherente con política documentada. |
| Pendiente / RF-06 | Ejecutar escenario pendiente admitido | La UI informa pendiente; no presenta aprobación; posterior conciliación actualiza sin duplicar stock. |
| Cancelado/abandono / RF-06 | Cancelar o cerrar checkout y regresar | No se inventa aprobación; el pedido mantiene el estado confirmado por servidor. |
| Retorno manipulado / RF-06 | Alterar parámetros de éxito, referencia o estado de la URL | No cambia estado ni permite consultar pedidos ajenos; una página de éxito sola no acredita pago. |
| Duplicado/fuera de orden / RF-07 | Reentregar evento válido y luego uno anterior de la misma operación | Un pedido/cargo, sin segunda reducción de stock ni regresión indebida; evento no auténtico no acredita cobro. |
| Timeout / RF-08 | Perder respuesta al crear/iniciar el pedido y recuperar conexión | Se inspecciona intento/pedido/proveedor antes de repetir; identidad estable, sin cobro duplicado. |
| Crédito/cuotas / RF-02, RF-03 | Elegir tarjeta y cuotas realmente ofrecidas | Cuotas, importe por cuota y costo total coinciden con oferta del proveedor; no prometer seis cuotas sin evidencia. |
| Débito/tarjeta MP / RF-04 | Probar producto de tarjeta elegible | Se distingue crédito/débito/prepaga; marca Mercado Pago no garantiza cuotas. Registrar limitación si sandbox no permite demostrar ese medio. |
| Envío / RF-01 | Cambiar destino, cantidades y método | WooCommerce recotiza y el pago usa total actualizado; destino sin cobertura tiene error claro. Tarifa SDD local no se presenta como cotización del transportista. |
| Acceso / RF-09 | Consultar retorno/pedido con sesión o clave ajena; inspeccionar bundle/logs | Sin exposición de pedido ajeno, credenciales o datos de tarjeta; errores redactados. |

## Bloqueos y decisión comercial

Faltan confirmar cuenta vendedora argentina y cuentas de prueba disponibles, modalidad final y dominio HTTPS de pruebas/notificaciones. Para una cotización real de transporte faltan origen, operador, peso/dimensiones y contrato o tarifas aplicables. Cada dependencia bloquea sólo sus pruebas; las validaciones locales de IDs, stock, navegación y cálculo con tarifas sintéticas pueden continuar.

No se necesita suscripción de WooCommerce para el alcance actual: núcleo gratuito; la extensión Subscriptions atiende recurrencia, no cuotas de una compra. Investigación de costos y fuentes en [costos del proyecto](research/commerce-costs-2026-12-07.md). Hosting, operación y comisiones del proveedor siguen siendo costos separados. No contratar extensiones para suplir una dependencia de configuración o una prueba faltante.

Veredicto de esta revisión: **preparación documental completa; integración sandbox incompleta**. La eventual instalación del plugin y una tarifa local de ensayo no cierran RF-02 a RF-10. No se han ejecutado transacciones desde esta revisión ni autorizado cobros/reembolsos de producción.
