# Especificación: pagos en Argentina

**Unidad** `003-payments-ar`  
**Fecha** 2026-11-29  
**Estado** POC local de traspaso de carrito en implementación; validación con Mercado Pago pendiente  
**Pedido** Cobrar ventas de WooCommerce con Mercado Pago, tarjetas de crédito en cuotas y tarjetas de débito, incluidas tarjetas de Mercado Pago cuando sean elegibles.  
**Alcance** Definir el flujo de compra, integración y aceptación. El cobro real y la habilitación de una cuenta quedan para implementación y pruebas en el entorno autorizado.

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-01 | Dado un carrito originado en Next.js, cuando se inicia la compra | Se reconstruye y valida en WooCommerce con IDs y cantidades; WooCommerce calcula stock, precios, impuestos, envío y total antes de abrir el checkout. |
| RF-02 | Dado el plugin oficial Mercado Pago configurado con cuenta argentina de prueba, cuando se abre el checkout WooCommerce | Están disponibles los medios habilitados por esa cuenta y modalidad: crédito, débito y opciones Mercado Pago aplicables. Se muestran restricciones reales del proveedor. |
| RF-03 | Dada una tarjeta de crédito y operación elegibles, cuando se seleccionan cuotas | El checkout informa cantidad de cuotas, importe de cada una y total/costo aplicable informado por Mercado Pago; solo permite los planes ofrecidos para esa operación. |
| RF-04 | Dada una tarjeta emitida por Mercado Pago o una tarjeta de débito, cuando se intenta pagar | El proveedor determina elegibilidad; se verifica el medio soportado con casos de prueba. No se promete crédito/cuotas para una tarjeta de débito, prepaga o tarjeta no elegible. |
| RF-05 | Dado un pago aprobado confirmado por el proveedor, cuando WooCommerce procesa la notificación válida | El pedido cambia al estado que corresponda una sola vez, conserva la referencia de transacción y aplica stock según la política WooCommerce sin duplicación. |
| RF-06 | Dado pago rechazado, pendiente, cancelado o retorno abandonado, cuando el comprador vuelve o consulta el pedido | Ve un estado claro y coherente con WooCommerce; un parámetro de URL o una página de éxito no confirma por sí solo el pago. |
| RF-07 | Dada una notificación duplicada, fuera de orden o no auténtica, cuando llega al endpoint | No crea cargos/pedidos adicionales ni retrocede indebidamente un pago confirmado; el mecanismo oficial valida el evento o reconcilia con el proveedor según su contrato. |
| RF-08 | Dado un error o timeout al iniciar checkout/pedido, cuando se recupera la conexión | Se inspecciona el estado previo antes de repetir una creación con efectos; se conserva identidad del intento y se evita un cobro duplicado. |
| RF-09 | Dadas credenciales y datos de pago, cuando se ejecuta el flujo | Secretos permanecen en WordPress/servidor; PAN y CVV no se guardan en Next.js, logs o base propia. Se utiliza el flujo del proveedor para capturar los datos de tarjeta. |
| RF-10 | Dada la habilitación comercial, cuando se evalúa el lanzamiento | Existe evidencia sandbox de medios/estados/cuotas y una comprobación de producción autorizada con cuenta real, dominio HTTPS y condiciones comerciales verificadas; los límites sandbox se declaran. |
| RF-11 | Dada la consulta de costos, cuando se evalúa la solución | La investigación distingue plataforma/hosting/extensiones y comisión por transacción; cuotas de una compra y cobros recurrentes son conceptos separados. |

## Restricciones y decisiones del usuario

- Incremento 2026-11-30: implementar y probar confirmación de carrito alojada en WordPress (RF-01, parte de RF-08/RF-09). Esta POC no crea pedidos ni pagos y permanece limitada al entorno local. Contrato y límites en [traspaso local](../../docs/checkout-handoff.md).

- Cuotas y medios de pago son una capacidad crucial; no se acepta marcarla completa con botones ficticios o solo un carrito local.
- Usar WooCommerce como autoridad comercial y el plugin oficial de Mercado Pago como primera integración.
- Arquitectura inicial: catálogo Next.js y checkout alojado en WordPress/WooCommerce, con traspaso de carrito que debe probarse. No se asume compatibilidad de un checkout headless con el plugin.
- Las tarjetas de Mercado Pago se clasifican por su producto y red reales: crédito, débito o prepaga. Tener marca Mercado Pago no garantiza cuotas.
- No se implementan suscripciones recurrentes, cuotas propias, financiación propia ni almacenamiento de tarjetas en esta unidad.

## Suposiciones y cuestiones abiertas

- Cuenta vendedora argentina, ARS y productos físicos son supuestos de planificación. Confirmar titular, país, habilitación, tipo de catálogo, impuestos y envío antes de una venta real.
- Debe verificarse qué modalidad y versión del plugin admiten el diseño y los medios requeridos. Checkout Pro es candidato inicial por alojar el pago; no se declara decidido sin la prueba de integración.
- Cantidad máxima de cuotas, tarjetas, financiación, promociones, costos y plazo de acreditación dependen de la cuenta, del emisor y de la operación; comprobarlos en la cuenta vendedora.
- Definir política de reembolso/cancelación y tratamiento del stock en pagos pendientes antes de producción. No se autoriza un reembolso real en esta especificación.
- Fuente comercial y de compatibilidad: [investigación oficial del proyecto](../../docs/research/commerce-payments-ar.md). Revalidar costos al contratar; esta spec no fija una tarifa futura.

## Incremento solicitado · 2026-12-07

RF-12: dada una sesión con carrito confirmado y destino argentino válido, el cálculo de envío usa métodos nativos WooCommerce y devuelve opciones del servidor. Ausencia de cobertura se distingue de envío gratuito; precios del cliente no son autoritativos. La aceptación local usa una zona sintética explícita; el cierre comercial requiere Correo Argentino configurado y paquete real.

Decisiones confirmadas: Correo Argentino como operador inicial; CP origen 1846. Campos nativos WooCommerce para peso y dimensiones por producto, kg/cm. Los paquetes de fixtures son aproximados y no definen embalaje multiunidad. Faltan cuenta de Correo, origen completo y medidas reales. Existe cuenta Mercado Pago real, pero no cuenta de prueba: no usar la real para la matriz preliminar ni procesar cobros.

## Contrato Correo Argentino 3.0.8 · 2026-12-08
RF-13: dada la cuenta MiCorreo y un paquete medido, configurar el plugin oficial con cotizador, origen1846 y sucursal cabecera; métodos por zona, domicilio/sucursal y errores deben conservar autoridad WooCommerce. No declarar cotización real por el fixture sintético. Defaults, gratuidad, recargos e importación automática requieren decisión explícita y pruebas propias. Fuente y páginas: [análisis del manual](../../docs/research/correo-argentino-3.0.8.md).
