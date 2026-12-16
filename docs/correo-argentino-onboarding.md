# Alta inicial de envíos KROMA

Decisión del usuario (2026-12-07): Correo Argentino; origen postal **1846**. Dirección completa, pesos y dimensiones definitivos aún no informados. No usar medidas de fixtures como datos comerciales.

Para comenzar, se recomienda registrar MiCorreo. PAQ.AR es el servicio de paquetería al que se accede desde MiCorreo; no se plantea como una segunda cuenta obligatoria. [Información oficial](https://www.correoargentino.com.ar/MiCorreo/public/preguntas-frecuentes).

El manual distingue PAQ.AR API MiCorreo y PAQ.AR API 2.0. MiCorreo requiere alta y sucursal cabecera; API 2.0 solicita Agreement y API key. Empezar por MiCorreo y confirmar con Correo qué modalidad habilita cotización para la cuenta concreta. Importar envíos o imprimir etiquetas no acredita cotización en vivo. [Manual oficial WooCommerce](https://www.correoargentino.com.ar/MiCorreo/public/files/manual-usuario-plugin-para-woocommerce-v5.pdf).

1. Crear la cuenta del titular de KROMA en MiCorreo y completar domicilio/origen1846 y sucursal cabecera.
2. Instalar el plugin oficial correo-argentino-for-woocommerce desde el directorio WordPress o ZIP oficial: manual3.0.8 p4–6. Obtener el acceso correspondiente; no comprar un plugin de terceros para suplir una cuenta faltante.
3. Confirmar peso en kg y largo/ancho/alto en cm del producto embalado. Medir al menos un paquete real; documentar cómo se consolidan varias unidades y cuánto agrega el embalaje.
4. Configurar y probar zonas, domicilio/sucursal, límites y ausencia de cobertura. Una respuesta sin tarifas no debe mostrarse como envío gratis.
5. Comparar el costo devuelto por WooCommerce con el de Correo para el mismo origen, destino y paquete. No generar ni pagar etiquetas para probar una cotización.

Credenciales únicamente en el administrador privado de WordPress o almacén autorizado, nunca en el chat, capturas, código cliente o Git. La integración real queda pendiente de cuenta y acceso de Correo; las tarifas técnicas SDD-TEST no son precios de PAQ.AR.

Referencia vigente: manual3.0.8 aportado por el usuario, revisado2026-12-08. [Análisis por páginas](research/correo-argentino-3.0.8.md). MiCorreo permite seleccionar cotizadorSí/No(p8); sucursal cabecera necesaria(p25–26). Mantener desactivada importación/cambio de estado automático durante preparación. No usar defaults de paquete para ocultar medidas faltantes.
