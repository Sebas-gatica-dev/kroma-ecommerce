# Costos e integración comercial — 2026-12-07

Para el alcance actual de KROMA no hace falta contratar una suscripción de WooCommerce: el núcleo es gratuito, sin abono mensual. La infraestructura, dominio, operación y extensiones opcionales se presupuestan por separado. La VPS existente no convierte esos costos operativos en cero. [Fuente oficial](https://woocommerce.com/pricing/).

WooCommerce Subscriptions corresponde a cobros recurrentes por productos o servicios; no se necesita para financiar una compra en cuotas. La ficha consultada ofrece licencia anual a USD 279; no se propone comprarla para este proyecto. La compatibilidad de recurrencia con una pasarela requeriría evaluación independiente si cambia el alcance. [Extensión oficial](https://woocommerce.com/products/woocommerce-subscriptions/).

El plugin oficial de Mercado Pago para WooCommerce se distribuye desde WordPress.org y permite integrar checkout y tarjetas; su instalación no prueba una cuenta vinculada ni un pago. Su ficha advierte que Mercado Envíos está desactivado: no usar el plugin de pagos como cotizador de transporte. [Plugin oficial](https://wordpress.org/plugins/woocommerce-mercadopago/).

La página comercial argentina consultada publica tasas orientativas: acreditación inmediata 6,29%; 10 días 4,39%; 18 días 3,39%; 35 días 1,49%, todas más IVA. La misma página indica que el costo depende de provincia y plazo: verificar panel del vendedor al contratar. Estos valores no incluyen una promesa de cuotas sin interés ni sustituyen el costo adicional de financiación aplicable. [Mercado Pago](https://www.mercadopago.com.ar/herramientas-para-vender/check-out).

## Preparación de pruebas

Seguir la guía oficial de WooCommerce/Mercado Pago para la modalidad elegida: separar vendedor/comprador de prueba, vincular la cuenta de prueba en el plugin y registrar versión, moneda, modalidad e identificadores redactados. Para Checkout Pro, la guía utiliza la cuenta del vendedor de prueba; no interpretar la etiqueta del modo como autorización para conectar al vendedor real. Nunca copiar credenciales, PAN o CVV a fixtures o logs. [Probar pagos](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/integration-test), [configurar integración](https://www.mercadopago.com.ar/developers/es/docs/woocommerce/integration-configuration/plugin-configuration).

Pendientes de negocio: código postal de origen, operador, pesos/dimensiones y condiciones reales de envío; cuenta vendedora y vendedor de prueba. Mientras falten, una tarifa local de prueba sólo acredita el cálculo técnico de WooCommerce, no una cotización de Correo Argentino.

Actualización del usuario: operador inicial confirmado, Correo Argentino. Se autorizó preparar peso y dimensiones aproximadas del paquete. Usar kg y cm y distinguir medidas de producto de embalaje final; validar con un paquete real antes de ofrecer una tarifa comercial. Código postal de origen y cuenta MiCorreo/Paq.ar todavía pendientes. El manual oficial de integración WooCommerce solicita datos de peso y dimensiones para operar correctamente: [manual Correo Argentino](https://www.correoargentino.com.ar/MiCorreo/public/files/manual-usuario-plugin-para-woocommerce-v5.pdf).

Matriz previa al lanzamiento: aprobado/rechazado/pendiente/cancelado; importe y moneda del servidor; retorno manipulado; notificación duplicada/fuera de orden; reintento con respuesta perdida; stock; envío y cambio de dirección; crédito/débito y elegibilidad de cuotas. Ningún caso se marca aprobado por existir esta lista.

Confirmaciones posteriores del usuario: origen **1846**, sólo cuenta real de Mercado Pago y todavía sin cuenta MiCorreo. El entorno local conserva1846 y el plugin Mercado Pago8.11.0 instalado inactivo. Faltan vendedor/comprador de prueba, cuenta de Correo, domicilio completo y medidas comerciales. No vincular la cuenta real para completar pruebas sandbox. Véase [alta de Correo](../correo-argentino-onboarding.md) y [preparación sandbox](../payment-sandbox-readiness.md).
