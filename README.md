# KROMA ecommerce

Proyecto con desarrollo guiado por especificaciones (SDD), agentes para **Codex y OpenCode** y conexión de lectura al Figma de KROMA. Incluye un backend local WordPress/WooCommerce y un storefront Next.js para catálogo. Los pagos reales siguen pendientes de integración y verificación.

## Inicio

Requiere Node.js **20.20 o superior**, npm y el harness elegido. Verificado aquí con Node 24.18.0, OpenCode 2.0.21 y Codex CLI 0.171.0-alpha.13.2.

Desde la raíz del repositorio:

```powershell
npm ci
# Solo si todavía no existe .env:
npm run setup:figma -- --from 'C:\Users\Pc\Documents\www\soff-porfolio\.env'
npm run check
npm run mcp:check
```

La clave de Figma ya se importó en esta máquina y se comprobó leyendo KROMA. El importador copia únicamente `FIGMA_API_KEY`, nunca el resto del archivo. `.env` está excluido de Git; en otra máquina puede crearse a partir de `.env.example`. No pegar credenciales en prompts ni usar variables `NEXT_PUBLIC_` para secretos.

## Usar SDD

Iniciar uno de los harnesses desde esta raíz:

```powershell
opencode
# O bien:
codex
```

En OpenCode:

```text
/sdd continuar specs/002-catalog-admin empezando por su planificación y entorno local
/figma analizar cambios de KROMA y planificar el frame 3:2
/sdd-review specs/002-catalog-admin
```

En Codex:

```text
Usa $sdd-work-unit para continuar specs/002-catalog-admin.
Coordina planificación, implementación y revisión con los agentes SDD.
```

Los cuatro roles son Coordinator, Planner, Implementer y Reviewer. Heredan el proveedor y modelo de la sesión; no se impone un motor ni se modifican los permisos globales. [Metodología y delegación](docs/sdd-workflow.md). Las skills nuevas se descubrirán al iniciar la siguiente sesión/turno compatible del harness.

## Especificaciones

| Unidad | Alcance | Estado |
| --- | --- | --- |
| [001-project-foundation](specs/001-project-foundation/spec.md) | Configuración, skills, conexión Figma, metodología y planificación | Consultar pruebas y revisión de la unidad |
| [002-catalog-admin](specs/002-catalog-admin/spec.md) | WordPress, Gutenberg, WooCommerce, productos, precios, descripciones, imágenes y Next.js | T-01 a T-05 verificadas localmente; revisión integrada y prueba macOS pendientes |
| [003-payments-ar](specs/003-payments-ar/spec.md) | Crédito, cuotas, débito, Mercado Pago, notificaciones y conciliación | Pendiente de integración y pruebas |
| [004-figma-storefront](specs/004-figma-storefront/spec.md) | Implementación incremental de los frames, assets, tokens y comparación visual | Pendiente de implementación |

Cada unidad incluye `spec.md`, `plan.md`, `tasks.md`, `testing.md` y `review.md`, con trazabilidad RF → tarea → prueba. Argentina/ARS es un supuesto inicial; “nectjs” se interpreta como Next.js.

## Arquitectura prevista

**WordPress + Gutenberg** administra contenido editorial. **WooCommerce** administra productos, precios, descripciones, imagen principal, galería, stock y pedidos. **Next.js** presenta el catálogo según Figma.

El checkout inicial se servirá en WooCommerce, con el plugin oficial de Mercado Pago. Antes de construir todo el escaparate debe probarse el traspaso del carrito de Next.js a la sesión de WooCommerce: ítems, variaciones, cantidades, cookies y retorno. El servidor recalcula el total. Un Cart Token no se presume equivalente a la sesión del checkout web; una URL de retorno no acredita un cobro.

Crédito en cuotas, débito, saldo y tarjetas emitidas por Mercado Pago tienen criterios separados. Las cuotas disponibles dependen de la cuenta, tarjeta y comprador. Su funcionamiento se considerará completo tras las pruebas especificadas, no por mostrar esas opciones en la interfaz.

## Figma

Fuente: [KROMA](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1). La lectura real encontró el frame `3:2`, **E-commerce**, de 1440 × 3317 dentro de la página `0:1`. [Lectura inicial del diseño y mensajes comerciales por validar](docs/research/figma-baseline.md).

```powershell
# Protocolo MCP, herramientas y lectura real de la página:
npm run mcp:check
# Snapshot estructurado de la página:
npm run figma:sync
# Snapshot y captura PNG del frame descubierto:
npm run figma:sync -- --node 3:2 --image
```

Los snapshots guardan versión, fecha, hash y referencia anterior en `figma-refs/private/`, excluido de Git. `changed` compara el contenido estructural del nodo; no representa una comparación visual ni detecta cambios fuera de ese nodo. No se instala un monitor: ejecutar la lectura al iniciar cada trabajo desde Figma.

La conexión usa **Framelink / figma-developer-mcp 0.13.2**, el mismo paquete del proyecto de referencia, con versión fijada. Ambos harnesses ejecutan `scripts/figma-mcp.mjs`, que carga `.env`. Expone `get_figma_data` y `download_figma_images`. Las skills oficiales instaladas `figma` y `figma-implement-design` requieren herramientas del MCP oficial, como `get_design_context` y `get_screenshot`; ese servidor OAuth no se agrega ni autentica automáticamente. La skill `kroma-figma` cubre el flujo disponible actualmente. [Conexión, procedencia y límites](docs/figma-connection.md).

## Costos y pagos

WooCommerce base cuesta **USD 0** y no requiere una suscripción mensual. WooCommerce Subscriptions es opcional para cobros recurrentes; no hace falta para vender en cuotas. Infraestructura, operación y comisiones de Mercado Pago se presupuestan por separado. [Investigación con precios, fuentes oficiales y pruebas pendientes](docs/research/commerce-payments-ar.md), consultada el 29 de noviembre de 2026.

## Verificación

| Comando | Qué comprueba |
| --- | --- |
| `npm run check` | Sintaxis, JSON/TOML, roles, integridad/trazabilidad básica de specs y ausencia de la clave local en entregables |
| `npm run check:online` | Lo anterior y `opencode.json` contra el esquema oficial actual |
| `npm run mcp:check` | Arranque MCP, descubrimiento de herramientas y lectura autenticada real de KROMA |
| `npm run figma:sync -- --node 3:2 --image` | Lectura REST, snapshot estructurado y exportación PNG |

`npm run check` valida la fundación; las pruebas funcionales de WordPress se ejecutan con el helper indicado abajo. Para el storefront, instala sus dependencias y usa `npm --prefix apps/storefront run dev` (ver [README de storefront](apps/storefront/README.md)).

## Entorno local WordPress

Requiere Docker Desktop activo. En Windows, desde esta raíz:

```powershell
.\wordpress\bin\up.ps1
.\wordpress\bin\verify.ps1
```

### Arranque rápido en macOS

Instala Docker Desktop y PowerShell 7 (`brew install --cask powershell`), inicia Docker Desktop y abre una terminal en la raíz del repositorio. El primer arranque genera contraseñas aleatorias para WordPress y MariaDB:

```sh
pwsh -NoLogo -NoProfile -File ./wordpress/bin/up.ps1
```

Las credenciales de administrador se guardan localmente en `wordpress/.local/credentials.md`; `.local/` y `.env` están excluidos de Git. No copies credenciales de otro equipo ni las añadas a esta rama.

Para una prueba del catálogo Next.js, en otra terminal de la raíz:

```sh
npm --prefix apps/storefront ci
npm --prefix apps/storefront run dev
```

Abre [http://localhost:3000](http://localhost:3000); WordPress está en [http://localhost:8080/wp-admin/](http://localhost:8080/wp-admin/). Requiere Node.js 20.20 o superior. Esto prueba el catálogo local, no pagos ni Mercado Pago. La ejecución de estos comandos en macOS queda pendiente de validación en el dispositivo destino.

El administrador está en [http://localhost:8080/wp-admin/](http://localhost:8080/wp-admin/). Para productos se utiliza `sdd-shop-manager`; las contraseñas generadas están únicamente en `wordpress/.local/credentials.md`, excluido de Git. El código propio valida precios, imágenes JPEG/PNG/WebP de hasta 10 MiB y texto alternativo; las pruebas comprueban permisos efectivos y rechazos sin modificar el producto anterior.

El entorno Compose `kroma` publica WordPress solo en loopback, con MariaDB sin puerto al host. Los datos persisten entre arranques. Los productos `SDD-TEST` y sus imágenes son sintéticos y se restablecen al ejecutar `up.ps1` o `seed.ps1`; usar productos diferentes para cargar catálogo propio. `down.ps1` detiene los contenedores conservando los volúmenes.

La edición de productos en este MVP es individual. La edición masiva nativa se deshabilita para que no omita las validaciones del formulario. El producto `SDD-TEST-UI` se creó en la comprobación del navegador y se conserva como muestra; no pertenece al catálogo real ni al conjunto que restablece `seed.ps1`.

[Guía de operación, fixtures y limpieza acotada](wordpress/README.md). [Versiones instaladas y digests](wordpress/versions.md). Esta instalación local no habilita ventas ni configura Mercado Pago.
