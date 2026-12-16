# KROMA en Linux/VPS

El paquete `deploy/` replica la aplicación y su flujo manual sin copiar las credenciales ni los productos de prueba de Windows. La activación real se registra en `specs/005-portable-deployment/`; construir una imagen o validar Compose localmente no acredita el servidor remoto.

## Antes de activar

Usar la skill sanitizada `.agents/skills/sgdev-vps-connection/SKILL.md`. El destino, la ruta absoluta, la revisión Git y los servicios afectados se concretan antes de modificar el servidor, conservando la autorización vigente del usuario. Reconocer primero la instalación existente, sus puertos, proxy, datos y revisión. No cambiar host checking ni usar otra cuenta ante un error.

La instalación privada acordada utiliza el proyecto Compose `kroma-vps`, WordPress en loopback `18180` y storefront en loopback `13000`. No ocupa 80/443 ni modifica proxies de otras aplicaciones. Si esos puertos están ocupados, detener la activación y acordar el ajuste; no reemplazar servicios ajenos.

Requiere Git, Docker Engine/Compose, shell POSIX y acceso a las imágenes oficiales. No requiere PHP ni Node instalados globalmente. `configure.sh` usa Python 3 disponible o una imagen Python fijada; las tareas Node corren en `code-tools`. El código debe estar en un checkout limpio de una revisión exacta de [este repositorio](https://github.com/Sebas-gatica-dev/kroma-ecommerce).

## Configuración nueva y arranque privado

Ejecutar dentro del checkout elegido del servidor. Sustituir el correo por el contacto técnico acordado; en staging puede usarse una dirección técnica de prueba explícita, ya que el bootstrap no envía correo.

```sh
sh deploy/bin/configure.sh \
  --store-url http://127.0.0.1:13000 \
  --wordpress-url http://127.0.0.1:18180 \
  --admin-email CONTACTO_TECNICO \
  --environment staging

sh deploy/bin/up.sh private
sh deploy/bin/verify.sh
```

`configure.sh` crea `deploy/.env`, `.local/bootstrap.json` y `.local/db-backup.cnf` con permisos privados. Genera secretos propios del servidor y se niega a reemplazar cualquier configuración existente. No usa el `.env` raíz de Figma ni `wordpress/.env` de Windows. Las contraseñas de `kroma-admin` y `kroma-catalog` quedan solo en `bootstrap.json`; no pegarlas en chats, argumentos o registros.

`up.sh` exige un commit y checkout limpio, conserva el nombre del proyecto y sus volúmenes, valida Compose sin mostrar valores y activa únicamente sus servicios. WordPress/MariaDB usan los digests registrados en el entorno local; Next se construye dentro de Linux con salida standalone. El contenedor WP-CLI usa root interno y `--allow-root` para leer el bootstrap privado del host; esto no instala herramientas ni cambia privilegios en el host.

El bootstrap crea una tienda vacía con WooCommerce 11.3.1, operador `shop_manager` y páginas nativas de tienda/carrito/cuenta. En staging mantiene `blog_public=0` y desactiva coming-soon para poder usar las páginas por túnel. No ejecuta `seed.ps1`, `seed.php`, fixtures `SDD-TEST`, cargas de productos reales, Mercado Pago ni migraciones de otra aplicación. Si encuentra WordPress instalado, no reemplaza usuarios ni contraseñas; una versión Woo distinta exige evaluar su migración.

## Acceso mediante SSH

Con la identidad y huella ya verificadas del operador, abrir un túnel desde la máquina local:

```sh
ssh -o StrictHostKeyChecking=yes -N \
  -L 13000:127.0.0.1:13000 \
  -L 18180:127.0.0.1:18180 ALIAS_AUTORIZADO
```

Abrir `http://127.0.0.1:13000` y `http://127.0.0.1:18180/wp-admin/`. El alias contiene los datos de conexión privados y no se guarda en el repositorio. El túnel usa la autenticación autorizada del operador; no pasar passwords ni llaves privadas en comandos. Comprobar también `/api/health` y una consulta de catálogo de la aplicación. Un catálogo nuevo vacío es un resultado válido, no una conexión fallida.

## Ciclo manual y OpenCode sin Node global

```sh
sh deploy/bin/tools.sh npm ci
sh deploy/bin/tools.sh node scripts/figma-cycle.mjs --help
# Con evidencia oficial autorizada e importada en la zona privada del servidor:
sh deploy/bin/tools.sh node scripts/figma-cycle.mjs capture \
  --from figma-refs/private/source-manifest.json --cycle cambio-001
sh deploy/bin/tools.sh node scripts/figma-cycle.mjs plan \
  --cycle cambio-001 --targets config/figma-targets.json
sh deploy/bin/tools.sh node scripts/figma-cycle.mjs next --cycle cambio-001
sh deploy/bin/tools.sh node scripts/figma-cycle.mjs status --cycle cambio-001
```

Los volúmenes de dependencias y cache pertenecen a `kroma-vps`, y el repositorio se monta en `/repo`. La misma configuración SDD y los prompts atomizados sirven para Codex u OpenCode; no se fija ni sustituye el modelo. La ausencia de credenciales Figma en la VPS no autoriza copiar automáticamente el token del equipo local: configurar un secreto propio o importar la evidencia oficial mediante el comando manual documentado.

Los ciclos y la evidencia privada no viajan con Git. Su traslado se acuerda como una lista explícita de archivos sin secretos; usar referencias relativas, conservar el registro `remote-block.json` y su `blockedUntil` absoluto si existe un límite de cuota. No volver a ejecutar `capture --remote` durante ese bloqueo ni reiniciar el tiempo de espera en cada arranque. Las tareas y pruebas siguen [el ciclo manual](figma-manual-cycle.md) y [los prompts para Qwen](prompting-qwen.md).

Para abrir OpenCode 2.0.21 dentro de una terminal interactiva, sin instalación global:

```sh
sh deploy/bin/opencode.sh
```

El paquete npm oficial comprobado es `@opencode/cli@2.0.21`; `opencode-ai@2.0.21` no existe y no se usa. La autenticación/configuración del cliente se conserva en volúmenes privados propios. Conectar el proveedor/modelo autorizado del operador antes de ejecutar prompts; el script no instala Qwen ni selecciona otro motor ante cuotas o errores. Para Codex, el operador usa su cliente autorizado conectado al checkout o lo prepara por separado; no se afirma instalado por tener `.codex/config.toml`.

## Datos, actualización y respaldo

El core y `wp-content` de la VPS persisten en volúmenes propios. Los mu-plugins se montan desde el código revisado y los uploads del servidor no se transfieren en un push de Git. Antes de una actualización con datos, preparar y revisar la lista de cambios y la revisión objetivo; conservar la configuración privada existente.

```sh
# Produce una interrupción breve de WordPress/storefront para una copia coherente:
sh deploy/bin/backup.sh
```

El script detiene solo esos dos servicios, hace un dump transaccional y copia `wp-content`; conserva hashes y revisión en `deploy/.local/backups/<UTC>/`. Reactiva solo los servicios que estaban activos. MariaDB y otras aplicaciones permanecen en ejecución. No usa `down -v`, no borra volúmenes y no reemplaza un backup existente. El respaldo contiene datos sensibles y no está cifrado por el script: permisos privados no sustituyen una copia cifrada y controlada fuera del servidor.

Para validar restauración, crear primero una instalación **aislada** con otro nombre de proyecto, credenciales y puertos libres; comprobar hashes, importar el SQL allí y restaurar medios en su volumen. Verificar catálogo, usuarios y archivos antes de planificar una recuperación de la instalación activa. No se afirma restauración probada hasta ejecutar ese ejercicio con un respaldo real. No restaurar encima de una tienda activa por defecto.

Actualizar mediante una revisión Git exacta y validada. Si el build falla antes de activar, conservar la instancia anterior; si una operación con efectos termina desconectada o con timeout, inspeccionar contenedores/revisión antes de repetir. Un rollback de código no implica que una migración de base sea reversible. Ejecutar `verify.sh` y registrar acceso real después de cada activación.

## Dominio y TLS posteriores

El perfil `public` de Caddy está preparado, pero no se activa en la réplica privada. Requiere dos dominios HTTPS confirmados, DNS apuntando al servidor, contacto TLS y puertos 80/443 disponibles **sin afectar al proxy actual**. `validate.py --public` rechaza orígenes que no cumplan ese contrato.

Si existe un proxy compartido, integrar las rutas con el mecanismo de ese servidor en un alcance concreto, en vez de iniciar otro Caddy sobre sus puertos. La configuración se valida antes de activarse. La verificación TLS pública, pagos y producción permanecen separadas de la prueba privada por SSH.

## Versiones del paquete verificadas localmente

- Node en la imagen Linux: **24.22.3**, digest `873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530`; difiere del host Windows 24.18.0 y se registra por entorno.
- Caddy: **2.11.9**, digest `003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0`.
- WordPress/MariaDB/WP-CLI: digests iguales a `wordpress/versions.md`; las versiones remotas se comprobarán tras el bootstrap.
- La configuración se validó localmente con Docker Compose 5.3.0. La versión de Compose de la VPS se registra por Coordinator; no se deduce de la del equipo.

Fuentes: [despliegue Docker de Next.js](https://nextjs.org/docs/app/getting-started/deploying), [salida standalone y archivos públicos](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [reverse proxy Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) y [CLI oficial OpenCode V2](https://opencode.ai/docs/).
