# Revisión

**Reviewer** Revisión local de infraestructura; integración remota por Coordinator  
**Veredicto** Preparación local parcial; falta build de aplicación y evidencia remota.

Se contrasta [spec.md](spec.md), [plan.md](plan.md), [testing.md](testing.md) y la operación en [guía VPS](../../docs/vps-deployment.md).

| Hallazgo | Requisito | Impacto | Corrección / estado |
| --- | --- | --- | --- |
| H-01 · Resuelto en paquete | RF-02 | Copiar el seed Windows trasladaría usuarios, productos y credenciales sintéticos. | Bootstrap Linux separado, secretos nuevos y tienda vacía; no invoca seed local. Ejecución remota pendiente. |
| H-02 · Resuelto en configuración | RF-08 | WordPress 18080 podía coincidir con un servicio ya existente reconocido por Coordinator. | Base privada 18180/13000, sin puertos públicos ni Caddy activado. Confirmar bindings en la ejecución remota. |
| H-03 · Resuelto en paquete | RF-01, RF-02 | Usuario CLI 33 no podría leer un bootstrap host-owned 0600 en Linux. | Root interno del contenedor y `--allow-root`; no cambia permisos del host ni publica secretos. Bootstrap real pendiente. |
| H-04 · Resuelto localmente | RF-01 | Un Dockerfile escrito no demostraba que el build funcionara. | Build Linux real producido: `kroma-storefront:local-test`, Next.js standalone y páginas generadas. Activación en VPS aún pendiente. |
| H-05 · Pendiente de operación | RF-03 | Un script de backup no acredita recuperación. | Mantener la prueba de restauración aislada pendiente hasta disponer y comprobar un respaldo real. |

## Cierre

Las pruebas locales de configuración, aislamiento de secretos, sintaxis, Caddy y build Docker pasaron. No se declaran aún operativas la VPS, la conectividad de Figma allí, la autenticación del harness ni la recuperación de datos. El perfil público y los pagos tienen criterios separados. T-03 a T-05 permanecen pendientes hasta recibir destino, autorización y recuperación real.
