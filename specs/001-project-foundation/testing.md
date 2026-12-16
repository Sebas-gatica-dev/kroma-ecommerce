# Evidencia de pruebas

Fecha: **2026-11-29**, America/Buenos_Aires. Coordinator integra resultados propios y revisión independiente en [informe](../../docs/review-foundation.md). Entorno: Windows; Node 24.18.0, npm 11.16.0, OpenCode 2.0.21, Codex CLI 0.171.0-alpha.13.2. La revisión también ejecutó comprobaciones aisladas con Node 20.20.0.

| Requisito | Escenario y comando o paso | Entorno | Resultado | Evidencia |
| --- | --- | --- | --- | --- |
| RF-01 | Comparar fuente/copia con `git diff --no-index`; validar ambas skills locales con `quick_validate.py` | Local y Reviewer | Verificada | Plantillas conservadas; diferencias deliberadas limitadas a confirmación portable y referencia al proyecto. Las skills `sdd-work-unit` y `kroma-figma` pasaron el validador. Procedencia en `.agents/skill-sources.json`. |
| RF-02 | `opencode debug agents`; parsear cuatro TOML Codex; `codex mcp list --json`; `npm run check` | Ambos harnesses locales | Verificada en configuración y descubrimiento | Cuatro roles OpenCode encontrados: Coordinator primary y tres subagents, todos sin modelo. Perfiles Codex con name/description/developer_instructions válidos; configuración MCP reconocida. No se lanzó una conversación autónoma nueva con cada perfil. |
| RF-03 | Delegación real de bloques independientes a tres subagentes; revisión posterior | Sesión Codex actual | Verificada | Harness, investigación y specs se asignaron con zonas exclusivas. Coordinator implementó conexión/scripts y reunió resultados. La revisión de scripts se ejecutó después sobre una copia aislada, sin escrituras simultáneas en sus archivos. No acredita rendimiento comparativo entre harnesses. |
| RF-04 | Importar solo FIGMA_API_KEY; repetir importación; orígenes sin clave y con clave diferente; escaneo con `npm run check`; `git check-ignore` | Windows local, repositorio Git inicializado | Verificada | `.env` local creado sin copiar Context7. Repetición idempotente; orígenes sin clave o con otra clave rechazados; hash del archivo intacto. `.env`, `node_modules` y snapshots privados excluidos. La clave exacta no aparece en archivos distribuibles escaneados ni se incluyó en argumentos. |
| RF-04 | `npm run check:online` y diagnósticos nativos | Local + esquemas oficiales | Verificada | Exit 0; JSON Schema 2020-12 de OpenCode y su referencia models.dev validados. TOML Codex y roles parseados. No se modificaron proveedor, modelo ni permisos globales. |
| RF-05 | `npm run mcp:check` después de fijar SDK 1.32.2 | MCP stdio Framelink + Figma real | Verificada | Exit 0; herramientas `get_figma_data`, `download_figma_images`; lectura autenticada de KROMA `0:1`. El diagnóstico omite payload privado y credencial. |
| RF-05 | `opencode mcp list` con configuración final | OpenCode nativo | Verificada | `figma connected`. Primer diagnóstico con negociación automática mostró Connection closed; se configuraron cwd, protocolo legacy y tiempos explícitos. No hubo error de credenciales ni cambio de cuenta. |
| RF-06 | Instalar skills oficiales de revisión fijada y contrastarlas con herramientas del MCP efectivo | Proyecto local | Verificada | `figma` y `figma-implement-design` instaladas desde openai/skills, commit 49f948faa9258a0c61caceaf225e179651397431. `kroma-figma` describe Framelink. MCP oficial OAuth, Code Connect y variables no devueltas siguen sin acreditarse. |
| RF-06 | `npm run figma:sync -- --node 3:2 --image` e inspección PNG local | REST Figma real | Verificada | Frame E-commerce 1440 × 3317; JSON, manifiesto y PNG válidos guardados. Versión recibida 2427298036888534503. Dos lecturas detectaron diferencias de valores de posiciones/estilos, sin atribuirlas a una iteración implementada. [Baseline](../../docs/research/figma-baseline.md). |
| RF-06, RF-09 | PNG válido, HTTP 200 HTML, MIME PNG/firma inválida, descarga 502 inicial/posterior | Copia aislada; fetch simulado; Node 20.20.0 | Verificada en simulación | Reviewer reprodujo dos fallos; tras corregirlos, los casos inválidos terminan exit 1/imageStatus failed, conservan snapshot referenciado y no anuncian captura exitosa. PNG válido termina exit 0/complete. [Reproducción](../../docs/review-foundation.md). |
| RF-07 | Revisión documental y `npm run check` | Proyecto local | Verificada | Cuatro unidades, veinte documentos, 38 RF y 25 tareas; requisitos de plan/tareas/pruebas referenciados y unidades futuras pendientes. Planner comprobó enlaces locales. |
| RF-08 | Investigación con fuentes oficiales WooCommerce, Mercado Pago, WordPress y Store API | Web oficial | Verificada como investigación | [Informe comercial](../../docs/research/commerce-payments-ar.md). Core USD 0; extensión de recurrentes USD 279/año opcional; costos variables/hosting separados. Una fuente MP de detalle dio 403 y no se reintentó; no se usó como evidencia. |
| RF-09 | Revisión independiente, corrección H-01/H-02, comprobaciones focalizadas y cierre | Local | Verificada | [Informe independiente](../../docs/review-foundation.md) y [veredicto](review.md). Sin hallazgos de implementación abiertos en fundación; riesgo de dependencia conocido registrado. |

## Reproducción

Desde la raíz, con `.env` local configurado:

```powershell
npm ci
npm run check:online
npm run mcp:check
opencode mcp list
npm run figma:sync -- --node 3:2 --image
git check-ignore .env node_modules figma-refs/private/3-2/latest.json
```

La prueba contra Figma depende de credencial, permisos y límites actuales. No reintentar un 401/403 idéntico ni cambiar de cuenta. Al iniciar desde otro equipo, importar el secreto local sin versionarlo. Los manifests/capturas privados no están incluidos en Git.

## Límites de esta evidencia

No hay WordPress, WooCommerce, Next.js, compra, webhook, devolución ni despliegue en funcionamiento en esta entrega. Las unidades 002–004 siguen pendientes. La prueba SDK acredita el lanzador compartido y el acceso real; el reconocimiento de configuración por Codex no se describe como una conversación completa de producto en la CLI.

`npm audit` conserva dos entradas high en la cadena Framelink/Zod 3, por la misma asesoría de agotamiento de memoria. SDK se actualizó mediante override y AJV se fijó a versión corregida; no se fuerza Zod 4 fuera del contrato upstream. Solo stdio local, sin transporte HTTP expuesto. [Limitación y fuente](../../docs/figma-connection.md).
