# Especificación: réplica Linux/VPS

**Unidad** `005-portable-deployment`  
**Fecha** 2026-11-29  
**Estado** Paquete preparado y validación local completada; activación remota pendiente de destino autorizado
**Pedido** Replicar KROMA, su administración y el ciclo manual SDD/Figma en la VPS, conservando datos y una revisión Git identificable.  
**Alcance autorizado** Preparación local, reconocimiento del destino confirmado y despliegue de la aplicación nueva en el alcance definido por el usuario y la skill vigente. El paquete no decide cuentas, rutas ni dominios desconocidos, ni modifica otras aplicaciones.

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-01 | Dado un checkout limpio de una revisión Git, cuando se prepara el paquete | WordPress, MariaDB, storefront y herramientas Node tienen imágenes/configuración versionadas; no se requiere PHP/Node global para operar los contenedores. |
| RF-02 | Dado un servidor nuevo, cuando se genera configuración | Se crean secretos propios fuera de Git, privados y sin imprimirlos; no se copian contraseñas de Windows ni fixtures SDD-TEST. Una configuración existente se conserva. |
| RF-03 | Dada una instalación existente con datos, cuando se planifica una actualización | Se reconoce y respalda el estado afectado; no se borran volúmenes ni se cambia otro servicio. La recuperación se comprueba aisladamente antes de declararla operativa. |
| RF-04 | Dado el destino confirmado, cuando se activa la revisión acordada | Se registra commit, versiones, salud de aplicación y consulta de catálogo desde la ruta real de acceso; una validación local no equivale a réplica remota. |
| RF-05 | Dado el mismo repositorio en Linux, cuando se ejecuta el ciclo manual | Las herramientas Node permiten extracción/importación, planificación y un prompt atómico a la vez; los secretos y límites de Figma se conservan sin cambios de proveedor/modelo automáticos. |
| RF-06 | Dadas diferencias de entorno, cuando se informa el resultado | Se registran las versiones observadas local/VPS, conectividad y pruebas por entorno; no se promete equivalencia por copiar archivos. |
| RF-07 | Dada una sesión SSH autorizada, cuando se reconoce o cambia el servidor | Se conserva verificación de host y credencial protegida; la ruta/app/revisión son corroboradas y no se escanean hosts o directorios ajenos. |
| RF-08 | Dado que no hay dominio público confirmado, cuando se replica el proyecto | La aplicación se sirve en loopback con túnel; no ocupa el proxy 80/443 existente. TLS/pagos públicos quedan pendientes hasta su configuración y prueba específicas. |

## Decisiones y límites

- La identidad de la VPS y sus secretos pertenecen a la configuración privada del operador; no se guardan en esta unidad.
- La revisión de código se toma del repositorio remoto autorizado. Las operaciones reales deben seguir `.agents/skills/sgdev-vps-connection/SKILL.md`, adaptación sanitizada de la fuente vigente del usuario.
- La aplicación remota nueva empieza con catálogo vacío y cuentas técnicas propias. Replicar capacidad no significa publicar productos de prueba ni activar pagos.
- Staging privado: WordPress 18180 y storefront 13000, ambos en loopback. Un conflicto de puertos se informa antes de elegir otro.
- El perfil Caddy público es opcional y permanece sin activar mientras no haya dominios/impacto concretos.

## Pendientes externos y operativos

Registrar la ruta/revisión remota efectiva, resultado del bootstrap, pruebas de acceso por túnel y ciclo manual. Confirmar dominio/TLS y condiciones de Mercado Pago en sus unidades antes de producción. La restauración de un respaldo con datos reales requiere su ejercicio aislado; no se acredita aquí por tener un script.
