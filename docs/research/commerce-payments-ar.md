# KROMA — comercio, pagos y costos para Argentina

Fecha de consulta: **2026-11-29**, zona America/Buenos_Aires. Alcance: investigación y decisiones para las specs; **no acredita una tienda instalada ni pagos probados**. País Argentina y moneda ARS son supuestos de planificación que deberán confirmarse antes de conectar al vendedor real. Los precios publicados pueden cambiar.

## Resultado para la propuesta

WooCommerce core es gratuito y no exige suscripción mensual. Para vender productos en cuotas con Mercado Pago no hace falta comprar WooCommerce Subscriptions. Esa extensión sirve para cobros periódicos de productos o servicios y tiene un precio público de **USD 279 por un año**; USD 23,25/mes es su equivalente contable, no una oferta de facturación mensual. La compatibilidad de renovaciones automáticas depende de la pasarela elegida y debe verificarse por separado. Fuentes: [precios de WooCommerce](https://woocommerce.com/pricing/) y [WooCommerce Subscriptions](https://woocommerce.com/products/woocommerce-subscriptions/).

Decisión propuesta para el MVP: **Next.js para el escaparate; WordPress con Gutenberg para contenido; WooCommerce para catálogo, administración, pedidos y checkout; plugin oficial de Mercado Pago para cobrar**. El checkout se sirve desde WordPress/WooCommerce. El paso del carrito de Next.js a la sesión de WooCommerce requiere una prueba técnica propia antes de desarrollar toda la tienda.

## Capacidades y límites verificados

| Necesidad | Evidencia oficial y condición de aceptación |
| --- | --- |
| Crédito y débito | El plugin dispone de Checkout Pro y de Checkout API para tarjetas. Pro permite pagar en el entorno de Mercado Pago; API incorpora la experiencia de tarjetas en la tienda. [Configuración de medios](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/introduction), [tarjetas](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/checkout-api/cards). |
| Cuotas con tarjeta de crédito | En Pro puede configurarse un máximo de 1 a 24 cuotas. Es un máximo configurable, no una garantía de cuotas disponibles para toda tarjeta, monto, banco o comprador. Validar la oferta efectiva para el vendedor. [Checkout Pro para WooCommerce](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/checkout-pro). |
| Mercado Pago y tarjetas guardadas | Pro ofrece dinero en cuenta y medios guardados. Se debe comprobar el flujo con una cuenta de comprador elegible. La frase «tarjetas de Mercado Pago» se trata como tarjetas emitidas por ese proveedor: su aceptación concreta y financiación requieren verificación; no se promete el mismo plan de cuotas que con todas las demás tarjetas. [Plugin oficial](https://wordpress.org/plugins/woocommerce-mercadopago/). |
| Cuotas sin tarjeta / Mercado Crédito | Es financiación de Mercado Pago, separada del pago con débito. La documentación describe hasta 12 pagos y que el vendedor recibe el importe total. Depende del límite y elegibilidad del comprador; incluirla solo cuando esté habilitada para la cuenta. [Financiación sin tarjeta](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/mercado-credito). |
| Cuotas sin interés | Definir cantidad y costo con el vendedor en su cuenta; la oferta pública de cuotas no demuestra que todas sean sin interés. No mostrar «sin interés» ni un costo financiero inventado en Next.js. La configuración de tarifas remite a la cuenta de Mercado Pago. [Tarjetas: tarifas y financiación](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/payments-configuration/checkout-api/cards). |
| Devoluciones | La documentación contempla devoluciones parciales y totales desde el pedido y sincronización con Mercado Pago. Se requiere evidencia de estados y monto, también si se origina fuera de WooCommerce. [Reembolsos](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/manage-orders/refunds). |

**Cuotas no son suscripciones recurrentes:** una compra financiada sigue siendo una venta con su pedido. La repetición mensual de cargos es otro requisito, hoy fuera del MVP salvo solicitud posterior.

## Administración y Gutenberg

WooCommerce permite editar nombre, descripción, descripción breve, precio, imagen principal, galería, categorías y estado de publicación desde Productos en el administrador. La biblioteca multimedia permite cargar una imagen nueva o reutilizar una existente. Esto cubre el requisito de alta y mantenimiento de productos con precio, descripción e imágenes sin construir un administrador paralelo. Fuentes: [editor de productos](https://woocommerce.com/document/managing-products/product-editor-settings/) e [imágenes y galerías](https://woocommerce.com/document/adding-product-images-and-galleries/).

Gutenberg se reserva para páginas y contenido editorial. El modelo de producto y sus precios permanecen en WooCommerce. Que WordPress use bloques no implica que cualquier bloque se renderice automáticamente en Next.js: definir bloques admitidos, su representación, previsualización y actualización de caché. [Manual del editor de bloques](https://developer.wordpress.org/block-editor/).

Aceptación propuesta: un administrador crea un borrador con precio ARS, descripción, imagen y galería; lo publica; el escaparate muestra esos datos después de invalidar la caché. Un cambio de precio debe recalcularse en el servidor al comprar. Un visitante no puede modificar productos ni ver borradores. Exigir texto alternativo y validación de tipos/tamaños de archivo; las imágenes no sustituyen los campos de precio y descripción.

## Contrato de integración Next.js → WooCommerce

La Store API ofrece productos, carrito y checkout para clientes; no es la REST API administrativa. Su checkout exige Nonce o Cart Token y los datos de pago dependen de cada pasarela. Una integración de pasarela con bloques también registra recursos y comportamiento propios. Estas fuentes **no demuestran** que instalar el plugin de Mercado Pago vuelva funcional un checkout React independiente. [Store API](https://developer.woocommerce.com/docs/apis/store-api/), [Checkout API](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/checkout) y [contrato de métodos de pago](https://developer.woocommerce.com/docs/block-development/extensible-blocks/cart-and-checkout-blocks/checkout-payment-methods/payment-method-integration/).

Diseño propuesto:

1. Next.js obtiene el catálogo público; las claves administrativas de WooCommerce quedan exclusivamente en servidor si fueran necesarias.
2. El traspaso lleva identificadores, variaciones y cantidades, nunca un total autorizado por el navegador. WooCommerce valida publicación, stock, precio, impuestos y envío.
3. WooCommerce establece su sesión y muestra su checkout, donde funciona el plugin oficial. Se debe probar dominio, cookies, caducidad, retorno y cambios de stock. No asumir que un Cart Token equivale a una cookie de sesión del checkout web.
4. El plugin/proveedor confirma el pago y actualiza el pedido. La URL de retorno al escaparate muestra un estado consultado en servidor; no constituye prueba de pago.

Puerta técnica: demostrar carrito con dos ítems y cantidades correctas, un pedido único, retorno móvil y sincronización tras pago. Hasta entonces el traspaso está **pendiente**. Un checkout íntegro en Next.js exige otra unidad SDD con contrato de Mercado Pago específico, no una sustitución silenciosa de esta arquitectura.

## Cotización orientativa

| Concepto | Importe publicado o estado |
| --- | --- |
| Licencia WooCommerce core | USD 0; sin mensualidad obligatoria. |
| Plugin oficial Mercado Pago | Descarga pública del directorio WordPress; no se identificó una suscripción de licencia obligatoria. El procesamiento de pagos tiene comisiones. |
| WooCommerce Subscriptions, opcional | USD 279/año; excluir del MVP de ventas en cuotas. |
| Hosting WordPress/WooCommerce | WooCommerce publica una referencia general de USD 25–350/mes para muchas tiendas. No es una cotización de proveedor ni un presupuesto cerrado para KROMA. |
| Hosting Next.js, dominio, correo, copias, mantenimiento | Pendiente de proveedor, tráfico y operación; no incluidos en el rango anterior como servicios contratados. |
| Procesamiento y financiación | Variable por ventas, provincia, plazo de acreditación, medio y condiciones del vendedor. |

Las referencias de plataforma/hosting son de [WooCommerce Pricing](https://woocommerce.com/pricing/); el precio anual opcional es de [Subscriptions](https://woocommerce.com/products/woocommerce-subscriptions/); la procedencia del plugin es el [directorio oficial](https://wordpress.org/plugins/woocommerce-mercadopago/).

La página pública argentina de Mercado Pago muestra estas referencias de procesamiento: **6,29% + IVA al instante; 4,39% + IVA a 10 días; 3,39% + IVA a 18 días; 1,49% + IVA a 35 días**. También aclara que los costos varían según provincia y plazo. Son referencias públicas consultadas en esta fecha, **no tarifas vinculantes para KROMA ni costos totales de cuotas sin interés**. El enlace de detalle `/ayuda/33399` devolvió HTTP 403; no se reintentó ni se atribuyeron sus condiciones. Fuente accesible: [Checkout Mercado Pago Argentina](https://www.mercadopago.com.ar/herramientas-para-vender/check-out).

Fórmula para la cotización definitiva: costo fijo mensual = infraestructura + dominio/12 + licencias/12 + operación; costo variable = comisión de procesamiento + impuestos/retenciones aplicables + financiación/promociones, según la cotización real de la cuenta. No convertir a ARS sin cotizar fecha y tipo de cambio. Faltan provincia, condición fiscal, volumen, ticket medio, plazo de acreditación, cuotas deseadas y quién absorbe financiación.

## Evidencia requerida antes de habilitar ventas

| Prueba propuesta | Entorno y evidencia exigida | Estado de esta investigación |
| --- | --- | --- |
| Alta/edición/publicación de producto y galería | WordPress de prueba; producto ID, captura admin y vista pública; ocultar datos personales | Pendiente |
| Compra con crédito en cuotas y débito | Cuentas/tarjetas de prueba oficiales; pedido, payment ID, medio, cuotas, monto, estado; sin PAN/CVV | Pendiente |
| Saldo de Mercado Pago y tarjeta emitida por Mercado Pago | Probar disponibilidad de cada medio con cuenta/tarjeta elegible; documentar limitaciones de prueba | Pendiente |
| Aprobado, rechazado, pendiente y retorno cancelado | Pedido y vista pública coherentes; ninguna URL de retorno marca pagado | Pendiente |
| Notificación repetida o fuera de orden | Un pedido, un descuento de stock; estado reconciliado con proveedor | Pendiente |
| Devolución total y parcial | Pedido y proveedor sincronizados; importes coinciden | Pendiente |
| Producción | Cuenta vendedora argentina correcta, HTTPS, condiciones comerciales reales, notificaciones accesibles y prueba controlada autorizada | Pendiente |

La guía actual de pruebas distingue flujos: Checkout Pro usa cuentas de prueba separadas para comprador/vendedor y señala «Modo de ventas (producción)» mientras está vinculado el **vendedor de prueba**; Checkout API señala «Modo de prueba». Seguir la guía vigente para la versión instalada y registrar cuenta/entorno por identificadores redactados; no trasladar esa instrucción a un vendedor real. [Probar pagos](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/integration-test). La salida real exige HTTPS y pruebas completadas. [Salir a producción](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/goto-production).

Registrar versiones efectivamente probadas de WordPress, WooCommerce, PHP y plugin; las páginas de requisitos pueden quedar desactualizadas. No se han instalado plugins de comercio, vinculado vendedores, contratado servicios ni ejecutado transacciones en esta investigación.
