# Revisión independiente de la fundación

Fecha: 2026-11-29. Alcance: configuración, scripts locales, instrucciones y alcanzabilidad documental de las unidades 001–004. Esta revisión no comprueba WordPress, Next.js ni pagos y no habilita ventas. Los escenarios simulados de este informe se ejecutaron con una copia de los scripts en TEMP, token ficticio y `fetch` simulado; no son pruebas contra Figma real.

## Hallazgos corregidos y comprobados

### H-01 · P2 · Verificar los bytes antes de declarar una captura PNG válida

Ubicación inicial: `scripts/sync-figma.mjs:38`, guardado de imagen en línea 48. Requisitos relacionados: 001/RF-06 y 004/RF-02.

La exportación comprueba HTTPS, estado HTTP y tamaño, pero acepta cualquier contenido HTTP 200. Una respuesta `text/html` se guarda con extensión `.png` y el comando termina con éxito anunciando «Captura PNG exportada». Esto permite registrar como evidencia visual un archivo que no se puede renderizar.

Reproducción aislada con Node **v20.20.0**: respuesta de nodos con un FRAME `1:2`, exportación que devuelve una URL HTTPS y descarga HTTP 200 con body `<html>not a PNG</html>`. Resultado observado: `exit=0`, anuncio de PNG exportada y firma PNG inválida.

Corrección propuesta: comprobar contenido PNG antes de escribir el archivo y asignar `manifest.image`; rechazar MIME incompatible cuando se anuncie y verificar como mínimo la firma binaria PNG. Añadir un caso de descarga HTTP 200 con contenido inválido y un caso PNG válido. No basta una prueba de sintaxis ni verificar la extensión del nombre.

Corrección comprobada: el código integrado exige `Content-Type: image/png`, firma PNG, cabecera IHDR y longitud mínima antes de guardar. Repetición aislada con Node 20.20.0: HTTP 200 HTML y MIME PNG con firma inválida terminan con `exit=1`, `imageStatus=failed` y sin `manifest.image`; un PNG válido termina con `exit=0` e `imageStatus=complete`. **Resuelto.**

### H-02 · P2 · Conservar un manifiesto estructural cuando falla la imagen opcional

Ubicación inicial: `scripts/sync-figma.mjs:24`, escritura de `latest.json` en línea 50. Requisitos relacionados: 001/RF-09 y 004/RF-02/RF-05.

El snapshot JSON se escribe antes de exportar la imagen, pero el manifiesto que conserva versión, fecha y vínculo con el snapshot se escribe después. Un rechazo de exportación, timeout, HTTP 502 o incluso `--image` sobre la página deja un JSON nuevo sin manifiesto actualizado. La siguiente lectura encuentra el manifiesto anterior, aunque el mensaje informa que la estructura ya se conservó.

Reproducción aislada con Node **v20.20.0**: ejecutar una captura con éxito; ejecutar otra lectura cuyo nodo se obtiene correctamente pero cuya imagen responde HTTP 502. Resultado observado: `exit=1`, dos snapshots JSON y `latest.json` idéntico al anterior. En una primera ejecución fallida no se genera `latest.json`.

Corrección propuesta: persistir el manifiesto de estructura independientemente de la imagen opcional y registrar explícitamente `pending`/`failed` para su exportación, o implementar una transacción que no presente el JSON huérfano como evidencia conservada. Comprobar tanto primer fallo como fallo posterior a un snapshot existente. Un fallo de imagen debe seguir dando un resultado no exitoso para la captura visual.

Corrección comprobada: el manifiesto estructural se persiste antes de la imagen opcional, con estado de exportación explícito. Se repitieron un primer fallo de imagen y un HTTP 502 posterior a una captura válida: ambos conservan el snapshot nuevo referenciado en `latest.json`, `imageStatus=failed`, `imageError` y `exit=1`, sin afirmar una captura visual exitosa. **Resuelto.**

## Comprobaciones realizadas y límites

- `npm run check` equivalente ejecutado con Node **20.20.0** desde un directorio ajeno a la raíz: válido. La resolución interna de `root` no depende del cwd. `parseEnv`, `process.loadEnvFile` y `fetch` existen en esa versión.
- `opencode debug agents`: descubre los cuatro perfiles SDD con los modos previstos y sin modelo explícito. `codex mcp list`: reconoce `kroma_figma` habilitado con el lanzador del proyecto. `opencode mcp list` devuelve `figma connected` con la configuración final `protocol: legacy`. Esto no sustituye una lectura de datos del archivo real. La CLI actual no admite `--strict-config` junto a `codex mcp`.
- La [documentación oficial de MCP en OpenCode](https://opencode.ai/docs/mcp-servers/#protocol-version) confirma que `legacy` evita el sondeo de revisión 2026-07-28 y usa el handshake `initialize` compatible con el servidor configurado. No se modificó configuración global para la comprobación.
- Ambos harnesses deben iniciarse desde la raíz según el README: sus argumentos MCP son relativos. No se declara compatibilidad con iniciar el cliente desde cualquier subdirectorio.
- La revisión no imprimió `.env` ni credenciales. El importador selecciona solo `FIGMA_API_KEY`; los snapshots privados están excluidos de Git. Los scripts de runtime resuelven el archivo local desde su raíz, sin copiar el proyecto de referencia completo.
- Las instrucciones `kroma-figma` distinguen el MCP Framelink configurado de las herramientas obligatorias del servidor oficial usadas por las skills oficiales. No se acredita OAuth oficial, Code Connect ni acceso completo a variables por instalar esas skills.
- Las unidades 002–004 expresan criterios alcanzables mediante tareas futuras y conservan estados pendientes. La POC de sesión/carrito, catálogo real, cuotas, estados y conciliación continúa siendo una dependencia explícita de aceptación; esta revisión no cierra esos RF.

## Dependencia conocida: no aplicar una migración mayor de Zod como parche ciego

El Coordinator ya había identificado `zod@3.25.76` dentro de `figma-developer-mcp@0.13.2`. `npm audit` muestra dos entradas high por la misma cadena de dependencia, no dos vulnerabilidades independientes. La [asesoría GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) describe agotamiento de memoria al validar colecciones grandes y enumera el parche en Zod 4.6.6.

Framelink declara `zod: ^3.25.76` e importa sus esquemas desde `zod`. Forzar Zod 4 cambia una dependencia mayor fuera del contrato declarado; un arranque o una lectura no demostraría compatibilidad de todos sus esquemas y del flujo de descarga/cropping. Mantener esta limitación documentada, usar el MCP únicamente por stdio local según la configuración y reevaluar una versión upstream compatible. Stdio reduce la exposición directa de red, pero no elimina el defecto de consumo de recursos. No se aplicó ningún override de Zod en esta revisión.

## Veredicto

No quedan hallazgos accionables abiertos en el alcance revisado; H-01/H-02 fueron corregidos y sus escenarios se repitieron con resultados esperados. La dependencia conocida de Zod sigue documentada y no se presenta como corregida. La evidencia real de Figma corresponde al registro de integración del Coordinator. La configuración y las specs revisadas no equivalen a una tienda implementada: las unidades de catálogo, storefront y pagos siguen pendientes de implementación y validación real.
