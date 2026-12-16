# Revisión

**Reviewer** Revisión local por incremento; planificación del 2026-12-07 actualizada  
**Veredicto** Primer incremento verificado localmente; actualización de cinco frames En curso (2026-12-07)

Contrastar [spec.md](spec.md) con [testing.md](testing.md) y el manifiesto de nodos de cada incremento.

| Hallazgo | Requisito y ubicación | Reproducción e impacto | Corrección y comprobación |
| --- | --- | --- | --- |
| H-01 | RF-01 a RF-04 | No se registra todavía una selección de pantallas ni un render Next.js de esta unidad. | Leer estructura real, delimitar nodos y completar evidencia de implementación/comparación. |
| H-02 | RF-05 | El flujo de actualización requiere un cambio remoto posterior real. | Mantener pendiente hasta una iteración efectiva; no simular continuidad del diseño. |
| H-03 | RF-07, RF-09 | La fidelidad visual por sí sola no acredita catálogo y compra operativos. | Verificar las integraciones de 002/003 y el recorrido funcional con evidencia separada. |

## Cierre histórico inicial

- Pendiente de implementación visual y funcional.
- La unidad de fundación solo configura el acceso y el proceso; no cierra estos requisitos de storefront.
- Acordar primer incremento y reglas responsive faltantes a partir del archivo real, conservando trazabilidad de decisiones.

## Revisión del incremento T-07 — 2026-11-30
Aprobado localmente para cantidad y distribución: ocho tarjetas reales, dos filas de cuatro. Se añadieron cinco muestras sin sustituir los tres productos publicados existentes. El generador limita ejecución a entorno local y registra sus IDs; seed base conserva esos registros. La captura acredita distribución; los medios y textos de prueba no representan catálogo comercial ni pagos verificados.

## Revisión vigente — incremento 2026-12-07

El cierre inicial «pendiente de implementación» es histórico: hay portada implementada y ocho productos comprobados el30/11. Esta revisión mantiene esa evidencia y abre el delta real de cinco frames sin extender su aprobación a pantallas no probadas.

| Hallazgo | Estado y acción |
| --- | --- |
| H-01 histórico: sin selección de pantallas | Resuelto para inventario: única página0:1 y cinco IDs reales; comparar sus renders sigue pendiente. |
| H-02 histórico: cambio posterior sin ejecutar | Delta real observado el7/12; T-06 En curso hasta implementación y comparación por nodo. |
| H-03: UI no acredita compra/pagos | Vigente: separar preview de envío, intención local de carrito, confirmación WooCommerce y cobro. |
| H-04: textos del diseño anuncian cuotas/medidas/envíos | No copiarlos como disponibilidad comercial sin datos de003/WooCommerce; registrar cada diferencia deliberada. |
| H-05: estado documental contradictorio | Los registros históricos se conservan por fecha; el incremento vigente y su matriz son la fuente de estado actual. |

Veredicto del incremento7/12: **En curso**. No hay cierre de fidelidad de los nuevos frames sin resultados del Implementer y revisión de capturas. La ausencia de versión/lastModified es una limitación de procedencia explícita, no un fallo de implementación. No se infieren pantallas Pago/Revisión del encabezado de pasos del checkout parcial.


## Veredicto local final — 2026-12-07

T-06 verificada para el delta leído/implementado/comparado: cinco frames y panorámica archivados, nuevos listado/detalle/panel/preview implementados y pruebas locales aprobadas. No es una declaración de fidelidad geométrica1:1: el modal de carrito usa el viewport, datos/imágenes comerciales son dinámicos y el checkout parcial lleva avisos de preview. La adaptación390px es inferida porque no hay frame móvil.

AT-08 yAT-10 aAT-14 quedan verificadas en su alcance local. AT-16 queda En curso: controles del carrito, quote y rechazos comprobados, pero no se repitió la confirmación de carrito WooCommerce como recorrido nuevo ni se verificaron pagos. Se conservan los pendientes003/005 yAT-17 aAT-22; su ausencia de credenciales/configuración no se convierte en éxito.

H-03/H-04 siguen como límites comerciales deliberados. El resultado TS/build/16tests, HTTP y navegador está en testing.md; `npm run check` final PASS comunicado por Coordinator. Se detectó y descartó una prueba inicial contra Artist-Bio3000; toda evidencia nueva de KROMA corresponde al servidor aislado3010. No se modificó esa otra aplicación.

AT-09 cerrada tras comprobar texto nuevo y render de portada1440/390 en3010; AT-15 cerrada como comparación local con diferencias explícitas de interacción y datos. La matriz final de testing.md sustituye los estados intermedios de esta iteración. AT-16 sigue En curso por el recorrido nuevo hacia confirmaciónWoo; pagos/producción no probados.

## AT-23: revisión funcional — 2026-12-07
Resueltos: footer apuntaba a portada filtrada y header al listado; parser de página ignoraba filtros inválidos/duplicados; nueva búsqueda perdía categoría y orden; ordenar indicaba Destacados aunque consultaba fecha. Ahora enlaces coherentes, única ruta de catálogo, redirect local controlado307 para bookmarks antiguos, parser compartido UI/API y etiqueta Más recientes. El buscador preserva categoría/orden/tamaño y reinicia página; la paginación preserva todos los criterios. La portada conserva máximo8. Parámetros inválidos muestran estado visible con restablecer (UI200; API400). Ocho grupos reales de navegador y18pruebas PASS. Sin claims de cobros o producción. Contrato de categorías por slug confirmado en documentación oficial: https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/ .

## AT-24: relectura bloqueada — 2026-12-12

Veredicto: **Bloqueada (429)**. La lectura raíz por MCP confirma que el inventario no cambió (misma página y mismos cinco frames, sin pantalla de ingreso); el detalle por nodo no pudo re-leerse por rate limit del plan Starter (`Retry-After` ≈ 23,7 h), así que no se afirma ni se descarta un delta de contenido dentro de los frames. Las comparaciones previas (AT-09 a AT-15) siguen vigentes en su alcance local sobre la evidencia del 2026-12-07, cuyos hashes se re-verificaron 6/6 el 2026-12-12. No se inventa un cambio remoto para cerrar RF-05: la relectura se reprograma para después del reset, de a un nodo por vez. Límite comercial intacto (H-03/H-04): ninguna promesa de cuotas, talles o envíos del diseño se da por verificada sin datos de WooCommerce.
