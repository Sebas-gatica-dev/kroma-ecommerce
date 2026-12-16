# Plan

## Estrategia

Realizar primero una prueba de concepto del recorrido Next.js → carrito WooCommerce → checkout del plugin oficial → notificación → estado de pedido. Ese recorrido es un criterio de arquitectura: si el traspaso de carrito o el medio requerido no funciona, documentar la evidencia y revisar el contrato antes de construir una alternativa.

| Requisito | Contrato o cambio | Comprobación prevista |
| --- | --- | --- |
| RF-01 | Traspaso de IDs y cantidades a sesión de carrito WooCommerce | POC con dos productos y cambio de stock/precio; no se confía en total ni precio enviados por cliente. |
| RF-02, RF-03, RF-04 | Plugin oficial y modalidad de checkout compatible | Matriz por medio de pago, tarjeta, cuotas, importe y moneda usando credenciales/tarjetas de prueba oficiales. |
| RF-05, RF-06, RF-07 | Estado de pedido gobernado por WooCommerce y confirmación de Mercado Pago | Casos aprobado, rechazado, pendiente, cancelado, retorno manipulado y eventos duplicados/fuera de orden. |
| RF-08 | Identidad estable del intento y recuperación antes de reintento | Simular pérdida de respuesta e inspeccionar pedido/transacción antes de repetir. |
| RF-09 | Frontera de captura y secretos en proveedor/servidor | Inspección de requests, bundles y logs; no registrar datos de tarjetas. |
| RF-10 | Checklist de aceptación técnica y comercial con evidencia | Sandbox completo y prueba real pequeña expresamente autorizada al llegar a producción. |
| RF-11 | Investigación con costos fijos y variables separados | Contrastar documentación oficial y panel de la cuenta, sin comprar extensiones en esta unidad. |

## Contrato de carrito y pedido

### Decisión POC local · 2026-11-30

RF-01/parte de RF-08/RF-09: confirmación alojada con sesión nativa WooCommerce, navegación GET con IDs/cantidades seguida de POST explícito para **reemplazar** líneas. GET no cambia productos; POST requiere origen canónico y token aleatorio de sesión, vuelve a validar disponibilidad y usa precios del servidor. [Contrato, comando y límites](../../docs/checkout-handoff.md). No se crea pedido en el traspaso y no se recibe información de tarjetas. El código rechaza ejecución fuera de `local` hasta completar seguridad concurrente e integración de pagos. La repetición secuencial puede comprobarse aquí; duplicados de pedidos y notificaciones pertenecen a T-04/T-05 y siguen pendientes. T-01 conserva pendiente la cuenta sandbox; esta POC independiente no requiere credenciales del proveedor.

- Next.js puede conservar intención de compra (`product_id`, cantidad), pero el carrito y total de checkout se materializan en WooCommerce. Cualquier variante futura debe incluir su identidad validada y contrato adicional.
- El traspaso debe establecer una sesión WooCommerce válida en su dominio, validar cantidades y producto público/comprable, limitar tamaño del carrito y evitar que se envíe un total autoritativo desde cliente.
- Evaluar el mecanismo soportado por WooCommerce/plugin. Si requiere un endpoint propio, aceptar un contrato mínimo con protección frente a CSRF/abuso, reglas de origen y sin redirección abierta. No crear una API pública de escritura con claves de administrador.
- Elegir entre reemplazar y combinar carrito explícitamente en la POC; conservar consentimiento y claridad para un comprador con carrito previo.
- Los IDs de pedido, referencia de pago e identidad del intento permiten conciliación. Un timeout no prueba ausencia de pedido o cobro.
- Delegar al plugin oficial la notificación y sincronización siempre que satisfaga los requisitos. No duplicar un webhook propio que compita por actualizar estados.

## Dependencias y decisiones

- Depende del catálogo e inventario de `002-catalog-admin`; puede investigarse y preparar sandbox en paralelo, pero la aceptación requiere productos y checkout integrados.
- No sustituir automáticamente la modalidad de checkout, la cuenta, el proveedor o el modelo por un fallo. Coordinator evalúa el efecto con evidencia y mantiene el alcance autorizado.
- Un pago pendiente no se trata como aprobado y la vuelta del navegador no sustituye la verificación servidor.
- La estimación de costos de [investigación](../../docs/research/commerce-payments-ar.md) no equivale a cotización contractual de Mercado Pago.
- La [lectura inicial de Figma](../../docs/research/figma-baseline.md) contiene textos de cuotas con débito y seis cuotas sin interés. Se tratan como contenido de muestra: validar y corregir esos mensajes frente a las condiciones comerciales reales antes de publicarlos. La fidelidad visual no autoriza una promesa financiera sin respaldo.

## Entornos y operación

1. Desarrollo: lógica de carrito y fallos con fixtures; sin pagos reales.
2. Sandbox/staging: usuarios/credenciales/tarjetas oficiales de prueba, HTTPS y notificaciones accesibles por el mecanismo admitido. No mezclar comprador/vendedor de prueba de forma incompatible.
3. Producción: cuenta habilitada y condiciones verificadas, prueba mínima autorizada y conciliación de pedido/transacción. La autorización se obtiene al existir un resultado concreto para revisar, antes de cobrar.

Registrar versiones del plugin, WooCommerce y WordPress, modalidad, país/moneda y casos observados. En un `401`/`403` no repetir la misma autenticación; en un timeout con posible efecto revisar el proveedor/pedido. Redactar identificadores sensibles y conservar solo evidencia necesaria.

## Contrato RF-12 y preparación · 2026-12-07

- Cálculo alojado local `?kroma-shipping=1` posterior a consentimiento de reemplazo de cesta. POST mismo origen, token15min y campos provincia/ciudad/CP validados; país AR fijo. Usa cliente/carrito WooCommerce, sin total recibido del navegador.
- Fixture de Flat Rate en zona postal1000–1999 con etiqueta SDD-TEST y registro de IDs propio; tarifa de prueba123,45ARS. No es integración carrier. Origen1846 provisto; domicilio/cuenta/paquetes pendientes.
- Preparar Mercado Pago mediante instalación oficial fijada8.11.0 desde WordPress.org; conservar inactivo hasta disponer de cuentas de prueba y HTTPS/notificaciones. `payment-preflight.php` informa versiones/unidades/estado sin leer ni imprimir claves.
- Referencias: [traspaso y envío](../../docs/checkout-handoff.md), [Correo Argentino](../../docs/correo-argentino-onboarding.md), [preparación sandbox](../../docs/payment-sandbox-readiness.md).

## Integración oficial Correo3.0.8
Priorizar plugin oficial correo-argentino-for-woocommerce sobre cliente API propio: el PDF es manual funcional, no contrato HTTP completo. MiCorreo candidato con cotizadorSí (p8), sucursal cabecera obligatoria (p25–26), kg/cm (p3), zonas (p16–20). Mantener neutros/desactivados gratuidad, ajustes y automatizaciones hasta aprobación comercial; no cambiar pedidos aCompletado para probar tarifas (p13). [Contrato y delta](../../docs/research/correo-argentino-3.0.8.md).
