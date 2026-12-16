# Correo Argentino WooCommerce 3.0.8 — revisión del manual

Lectura del 2026-12-08 del PDF aportado por el usuario como oficial: `manual-usuario-plugin-para-woocommerce-v3.0.8.pdf`, 5.320.858 bytes, SHA-256 `c11a93b63caa37e20909a3e9022de457b1d99549e5eec51dc4c8ef0bb56607fb`. Copia, texto extraído y tres renders inspeccionados en `.local/correo-manual/`, excluidos de Git. Tiene 27 páginas físicas: portada sin numeración y páginas impresas1–26. Las referencias siguientes usan **numeración impresa** (página física = impresa +1).

Es un manual de configuración del plugin y de sus operaciones, no un contrato HTTP completo de la API: no especifica aquí esquemas de endpoints, autenticación por request, errores o idempotencia suficientes para implementar un cliente propio. Se adopta la integración del plugin oficial sobre WooCommerce.

| Tema | Especificación observada | Implicación para KROMA |
| --- | --- | --- |
| Versiones, p2 | PHP8.2+, Woo8.7+, WordPress6.5.2+, MySQL8/MariaDB y servidorLinux | El entorno observado supera mínimos; aún debe probarse compatibilidad efectiva del plugin, checkout clásico/bloques y versiones instaladas. |
| Paquete, p3 | Peso kg; largo/ancho/alto cm; exceso de límites puede excluir el método | Medir embalaje real; no usar fixtures0,25kg30×25×3 como medida comercial ni inventar consolidación multiunidad. |
| Instalación, p4–6 | Directorio WordPress y descarga manual: `correo-argentino-for-woocommerce` | Corrige la indicación previa de que sólo se obtenía ZIP desde MiCorreo. [Ficha indicada](https://es-ar.wordpress.org/plugins/correo-argentino-for-woocommerce/). La versión de manual no acredita la versión publicada hoy. |
| MiCorreo, p7–9 | Usuario/contraseña, selección de cotizadorSí/No, datos comerciales | Ruta candidata para KROMA; datos privados en WordPress. No requiere elegir API2.0 por defecto. |
| Sucursal cabecera, p25–26 | Necesaria tanto para cotizar como importar; configurar origen/método de entrega y guardar sucursal | Origen1846 confirmado no sustituye domicilio y sucursal. Sigue faltando altaMiCorreo y configuración. |
| API2.0, p12 | Agreement y APIkey, datos comerciales | Alternativa con acceso correspondiente; no inventar credenciales ni sustituir modalidad ante error. |
| Zonas y checkout, p16–20 | MétodoCorreo en zonasWoo, tipo/método por instancia; retiro permite provincia/sucursal | Prueba domicilio/sucursal, cambio de destino, método activo y exceso de límites antes de integrar UIheadless. |
| Envío gratuito, p20–21 | Umbral global o por método; vendedor asume costo | Mantener desactivado hasta política comercial expresa; no confundir sin cobertura con gratis. |
| Defaults, p22 | Peso y dimensiones predeterminados para productos sin datos; recomienda valores individuales y sólo productos homogéneos | Defaults son opción documentada, no autorización para ocultar datos faltantes. Preferir valores por producto validados. |
| Recargo/descuento, p22 | Porcentaje sobre costo de envío y condición de importe mínimo en pantalla | Mantener neutro; probar por separado si negocio autoriza ajuste. |
| Automatizaciones, p23 | Cambio de estado al importar, envío automático aMiCorreo por estado, prefijo de pedido | Mantener desactivadas en preparación. Importar no equivale a cobrar; evitar alterar estado de pago o generar expediciones por pruebas. |
| API2.0, p13–16 | EstadoCompletado puede generar preimposición; seguimiento/rótulo/cancelación | Una prueba de tarifa no debe cambiar pedidos aCompletado ni preimponer/cancelar envíos reales. |
| Desinstalación, p24–25 | Borrado completo opcional elimina datos/configuración | Conservar desactivado; no limpiar instalación existente como prueba. |

## Delta frente al manual anterior

La referencia anterior v3.0.3rc ya describía MiCorreo/API2.0, sucursal, kg/cm y zonas. La versión aportada añade o documenta explícitamente instalación desde WordPress, ajustes de gratuidad, valores predeterminados, recargo/descuento y panel de automatizaciones. No atribuir una fecha de incorporación al código sólo por esta comparación documental.

## Prueba prevista

1. Identificar paquete oficial, versión, requisitos y compatibilidad sin activar conexión remota.
2. Con cuenta autorizada: MiCorreo + cotizadorSí + origen1846 completo + sucursal cabecera; verificar autenticación sin registrar secretos.
3. Medir un paquete y configurar cada producto; validar uno/múltiples artículos y excedidos con el mecanismo del plugin.
4. Comparar tarifas de domicilio y sucursal contra el panelCorreo usando el mismo paquete/destino; revisar cambio de CP, falta de cobertura, errores y campos obligatorios.
5. Confirmar persistencia del método/sucursal/importe en checkout y pedido de prueba, sin pago ni preimposición real; separar después el sandbox de MercadoPago.

Resultado actual: lectura y planificación verificadas; instalación, autenticación y cotización real del pluginCorreo pendientes de paquete/acceso, cuenta y medidas definitivas. La tarifa sintética de12pruebas previas sigue siendo sólo prueba del motorWooCommerce.
