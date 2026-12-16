# Evidencia de pruebas

Fecha: 2026-11-29. Entorno de preparación: Windows con Docker Desktop, contenedores Linux aislados para las comprobaciones siguientes. El Coordinator incorpora aquí los resultados remotos observados; este registro inicial no acredita aún una activación en la VPS.

| Requisito | Escenario y comando | Entorno | Resultado | Evidencia |
| --- | --- | --- | --- | --- |
| RF-01 | `docker compose --env-file <config privada de prueba> -f deploy/compose.yaml config --quiet` | Local | Verificada | Exit 0 sin volcar valores. No crea servicios ni usa el proyecto `kroma` existente. |
| RF-01 | `sh -n deploy/bin/*.sh` dentro de imagen Bash Linux | Local/contendor | Verificada | Sintaxis válida de los wrappers creados. No prueba bootstrap real. |
| RF-02 | `python -m unittest discover -s deploy/tests -p 'test_*.py'` | Python Linux aislado | Verificada | 4/4: secretos nuevos por servidor, permisos 0600, negativa de sobrescritura, rechazo de producción HTTP/localhost/origen igual y URLs inválidas. Sin valores de secretos en salida. |
| RF-01, RF-06 | Versiones de las imágenes con comandos `node --version`, `caddy version` | Local/Linux | Verificada | Node 24.22.3, Caddy 2.11.9; digests fijados en Dockerfile/Compose. Windows usa Node 24.18.0, diferencia explícita. |
| RF-08 | `caddy validate --config /etc/caddy/Caddyfile` con dominios de prueba `.example.test` | Contenedor local | Verificada en configuración | Exit 0; no se activó escucha pública ni se probó DNS/certificado real. |
| RF-01 | Build real de `deploy/Dockerfile.storefront` | Local/Linux | Verificada | Docker Desktop construyó `kroma-storefront:local-test`; Next.js compiló, generó páginas y produjo salida standalone sin secretos. |
| RF-03 | Backup coherente y restauración aislada | VPS/datos reales | Pendiente | Script/instrucciones preparados; no hay respaldo ni restauración real acreditados aquí. |
| RF-04, RF-07, RF-08 | Checkout, bootstrap, salud y túnel en destino confirmado | VPS real | Pendiente de integración | Coordinator registra identidad de destino/revisión sin secretos, versiones y resultado observado. |
| RF-05 | Instalar dependencias en `code-tools` y ejecutar ciclo manual compartido | VPS/Linux | Pendiente | La presencia del servicio no prueba acceso Figma, autorización de proveedor ni ejecución del ciclo. |

## Repetición local

Las pruebas de configuración usan directorios temporales con credenciales sintéticas, distintos del estado real de `deploy/.env`. Para validar Compose, generar una configuración de prueba en `.local/` y pasarla mediante `--env-file`; no imprimir el resultado expandido.

El primer intento de leer la versión Caddy omitió su ejecutable y devolvió `exec: version not found`; se corrigió el comando a `caddy version`, sin servicio persistente ni efectos desconocidos. La consulta `opencode-ai@2.0.21` devolvió 404; la documentación oficial y el shim local identificaron el paquete correcto `@opencode/cli@2.0.21`, verificado por metadata npm. No se instaló otro proveedor/modelo.

No se ejecutó SSH ni se copiaron credenciales desde este bloque de empaquetado. Los resultados remotos deben obtenerse mediante la conexión autorizada y agregarse con su alcance real.
