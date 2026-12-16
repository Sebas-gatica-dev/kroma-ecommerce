# WordPress y WooCommerce locales

Implementa T-02 de `specs/002-catalog-admin`. Requiere Docker Desktop en ejecución y PowerShell 7 (también en macOS); PHP y WP-CLI se ejecutan dentro de contenedores. El proyecto Compose se llama `kroma`, publica únicamente `127.0.0.1:8080` y no publica MariaDB. No modifica otros proyectos Docker.

## Arranque

Desde la raíz del repositorio:

```powershell
.\wordpress\bin\up.ps1
```

En macOS, con Docker Desktop y PowerShell 7 instalados, ejecuta desde la raíz:

```sh
pwsh -NoLogo -NoProfile -File ./wordpress/bin/up.ps1
```

El lanzador genera las credenciales locales de forma aleatoria en el primer arranque; no se deben copiar a Git. La ejecución en macOS todavía requiere validación en el dispositivo destino.

El primer arranque genera `wordpress/.env` y `wordpress/.local/credentials.json`, crea WordPress y activa WooCommerce 11.3.1. Después crea o restablece exclusivamente los fixtures identificados como `SDD-TEST`. Los arranques posteriores conservan las contraseñas y los volúmenes. `up.ps1` restablece los datos de esos fixtures; no utilizar sus productos como catálogo definitivo.

Administrador: [http://localhost:8080/wp-admin/](http://localhost:8080/wp-admin/). Las credenciales están en **`wordpress/.local/credentials.md`**, un archivo local excluido de Git. No copiarlas a chats, capturas ni documentación distribuible. Para administrar productos usar `sdd-shop-manager`; `sdd-admin` se reserva para operación. Los otros usuarios de prueba son `sdd-editor` y `sdd-customer`.

Los valores de `.env.example` están vacíos intencionalmente. El arranque genera la configuración local completa; no copia el `.env` de Figma ni credenciales externas. Si falta un archivo de credenciales de una instalación existente, se detiene para no cambiar contraseñas silenciosamente.

## Comandos

```powershell
# WP-CLI, sin instalar PHP en Windows:
.\wordpress\bin\wp.ps1 core is-installed
.\wordpress\bin\wp.ps1 plugin list '--fields=name,version,status'
.\wordpress\bin\wp.ps1 option get woocommerce_currency
.\wordpress\bin\wp.ps1 cap list shop_manager

# Restablecer solo datos de prueba registrados:
.\wordpress\bin\seed.ps1

# Completar ocho productos publicados para comparar dos filas de cuatro con el frame:
.\wordpress\bin\wp.ps1 eval-file /opt/kroma/bin/seed-frame.php

# Pruebas de aceptación (requiere Node.js y el entorno activo):
.\wordpress\bin\verify.ps1

# Detener sin borrar datos ni volúmenes:
.\wordpress\bin\down.ps1

# Eliminar exclusivamente fixtures/usuarios registrados; conserva administrador y volúmenes:
.\wordpress\bin\clean.ps1
```

El lanzador fija la ruta del proyecto, por lo que los helpers pueden invocarse mediante su ruta absoluta desde otro directorio. No pasar contraseñas en los argumentos de WP-CLI. No ejecutar `docker compose config` en una salida compartida: el comando expande los secretos de `.env`.

`clean.ps1` actúa únicamente sobre los IDs registrados en `wordpress/.local/test-ids.json`, verificando además prefijos y marcadores. No elimina datos por una búsqueda global de productos, no borra directorios recursivamente ni ejecuta `down --volumes`. Volver a ejecutar `seed.ps1` recrea los fixtures eliminados con nuevos IDs.

## Datos y configuración de prueba

| Dato | Configuración |
| --- | --- |
| URL | `http://localhost:8080` |
| Moneda / país | ARS / Argentina, solo configuración local de prueba |
| Impuestos | Desactivados; no constituye una política fiscal de producción |
| Envíos | Sin zonas comerciales configuradas |
| Permalinks | `/%postname%/` |
| Productos | `SDD-TEST-001` publicado con stock; `002` publicado agotado; `003` borrador; `004` borrador incompleto |
| Medios | Tres imágenes geométricas sintéticas PNG/JPEG/WebP, con `alt`, generadas localmente mediante GD |
| PHP | Cargas de 10 MiB; POST de 12 MiB; memoria 256 MiB |
| Revalidación | Variables `KROMA_REVALIDATE_*` preparadas, sin activar entrega de webhooks todavía |

Las imágenes y los plugins/temas descargados no se versionan. El código propio está en `wp-content/mu-plugins`. El núcleo y MariaDB persisten en volúmenes nombrados. [Versiones y procedencia observadas](versions.md).

La Store API devuelve datos públicos de WooCommerce. El contrato normalizado de Next.js y la exclusión de campos administrativos del storefront se implementan en T-03; este entorno no declara que la API nativa ya sea ese adaptador. El endpoint nativo de colección por slug devuelve una lista vacía al no encontrar un producto; el detalle por ID de un borrador debe responder 404.

Las pruebas de este directorio comprueban backend local. No demuestran renderer Next.js, webhook de revalidación, bloques editoriales, Mercado Pago, pagos en cuotas ni producción. Esas tareas siguen en sus unidades correspondientes.

## Envíos de prueba y preparación de pagos
Consultar [contrato y comandos](../docs/checkout-handoff.md#envío-preliminar-local--2026-12-07). seed-shipping.php crea exclusivamente una zona SDD-TEST postal1000–1999 a ARS123,45 y registra su ID; no es un precio de Correo Argentino. seed-commerce-fixtures.php agrega categorías y datos aproximados de paquete sólo a productos publicados marcados002, conservando UI19. Peso y dimensiones nativos se editan en Producto → Envío, unidades kg/cm. No aplicar esos valores de muestra a ventas. La cuenta Mercado Pago real no se usa en estas pruebas; faltan cuentas de prueba y HTTPS. Plugin oficial8.11.0 instalado inactivo; no habilitado para cobros.
