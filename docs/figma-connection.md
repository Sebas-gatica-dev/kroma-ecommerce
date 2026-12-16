# Conexión de Figma

Preparada el 2026-11-29 para el archivo [KROMA](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1). Se reutiliza el proveedor configurado en `soff-porfolio/opencode.json`: `figma-developer-mcp` (Framelink), con `FIGMA_API_KEY`. El token se importó desde el `.env` indicado por el usuario sin copiar Context7 ni otras variables.

## Configuración y lectura comprobadas

- `opencode.json`: formato V2, `mcp.servers.figma`, lanzador local Node.
- La conexión local utiliza `cwd: "."`, protocolo `legacy` y tiempos explícitos. OpenCode informó inicialmente `Connection closed` con negociación automática; tras fijar el protocolo compatible y dejar completar el arranque, `opencode mcp list` devolvió `figma connected`. [Negociación de protocolo](https://opencode.ai/docs/mcp-servers/#protocol-version).
- `.codex/config.toml`: `mcp_servers.kroma_figma`, el mismo lanzador local.
- `scripts/figma-mcp.mjs`: resuelve sus dependencias desde este repositorio, carga `.env` y ejecuta el transporte stdio. No abre un servidor HTTP de Figma.
- `npm run mcp:check`: inicializa MCP, lista herramientas y solicita `get_figma_data` para `0:1`. Se obtuvo respuesta real del archivo, también después de actualizar la dependencia SDK.
- `npm run figma:sync -- --node 3:2 --image`: leyó el frame **E-commerce**, 1440 × 3317, y guardó su exportación PNG local.

La página `0:1` es un CANVAS, no una pantalla. El frame `3:2` se descubrió en la respuesta real; otros IDs deberán obtenerse del archivo o de enlaces del diseñador. Para implementar un frame se necesitan estructura, assets y captura de ese mismo frame; la captura es una referencia y no sustituye la interfaz.

[Lectura inicial y decisiones pendientes del diseño](research/figma-baseline.md).

`config/figma.json` mantiene la URL canónica sin parámetros temporales de navegación. `figma-refs/private/<node>/latest.json` mantiene el snapshot más reciente, hash y versión recibida de Figma. Cada ejecución conserva un archivo fechado. Los datos están excluidos del versionado; registrar solo referencias y evidencia apropiada en las unidades SDD.

El snapshot compara el JSON del nodo, no los píxeles. En la primera captura `changed` es `null`; en las siguientes informa igualdad/desigualdad del hash. Si falta un PNG, hay un error de exportación o no existe un diseño móvil, esa evidencia sigue pendiente. Las llamadas no se reintentan automáticamente ante errores, no cambian de credenciales y no modifican el diseño.

El manifiesto conserva primero la evidencia estructural y después registra `imageStatus` como `complete` o `failed` para la exportación opcional. Una respuesta HTTP 200 que no sea PNG válido se rechaza; se verifican MIME, cabecera y límite de tamaño. Una captura fallida no se presenta como éxito ni elimina la referencia al snapshot estructural.

## Skills instaladas

| Skill | Procedencia | Uso |
| --- | --- | --- |
| `sdd-work-unit` | Módulo local solicitado `sgdev-sdd-library/skills/sdd-work-unit` | Flujo portable SDD; adaptación de confirmación al harness disponible |
| `kroma-figma` | Adaptación de este proyecto | Interpretación de KROMA con Framelink, REST y evidencia visual |
| `figma` | `openai/skills`, revisión fijada en `.agents/skill-sources.json` | Flujo del MCP oficial cuando esté conectado |
| `figma-implement-design` | `openai/skills`, misma revisión | Implementación desde contexto y captura del MCP oficial |
| `frontend-design` | Existente, conservada según `skills-lock.json` | Diseño visual cuando la tarea corresponda |

Se consultó el catálogo de skills y se eligieron las fuentes oficiales de OpenAI; no se instaló la skill del portfolio porque exige TemPad, un servidor distinto del configurado allí. Las skills oficiales se conservaron sin modificar; sus ejemplos de configuración no reemplazan los archivos efectivos de KROMA. Algunas referencias históricas pueden diferir de las versiones actuales de los harnesses: usar la documentación oficial vigente para configuración y no imprimir tokens para diagnosticarla.

El servidor oficial `https://mcp.figma.com/mcp` utiliza inicio de sesión/OAuth. Un PAT `FIGMA_API_KEY` no equivale a ese inicio de sesión. No se afirma disponer en Framelink de Code Connect, escritura de canvas ni variables privadas que sus respuestas no entreguen. Para una futura conexión oficial, mantenerla como servidor identificado por separado y comprobar sus herramientas y permisos antes de usar esas skills.

## Dependencias

`package-lock.json` fija la instalación. `figma-developer-mcp` 0.13.2 fija internamente un SDK antiguo; se resolvió el SDK a 1.32.2 mediante `overrides` y se repitió la prueba real del MCP. El validador AJV se instaló en 8.20.0.

`npm audit` sigue reportando **dos entradas high** por la dependencia Zod 3 de Framelink y su paquete padre, asociadas a [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Es un riesgo de agotamiento de memoria al validar colecciones excesivas. Se mantiene la API Zod que espera el servidor y no se fuerza un salto mayor sin soporte y pruebas upstream. El uso previsto aquí es local mediante stdio; no habilitar el transporte HTTP como si esa revisión estuviese resuelta. Reevaluar al actualizar Framelink. No es una afirmación de seguridad completa.

## Fuentes

- [Framelink / código del MCP](https://github.com/GLips/Figma-Context-MCP).
- [MCP en OpenCode V2](https://opencode.ai/docs/mcp-servers/).
- [Configuración MCP de Codex](https://developers.openai.com/codex/mcp/).
- [Instalación del MCP oficial Figma](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/).
- [API REST de Figma](https://developers.figma.com/docs/rest-api/).
- [Skills oficiales de OpenAI](https://github.com/openai/skills).
