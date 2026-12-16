# Plan

## Estrategia

Mantener un núcleo portable: `AGENTS.md`, la skill `sdd-work-unit` y las unidades `specs/`. Los adaptadores de cada harness describen cómo invocar los mismos roles; no duplican decisiones comerciales ni fijan modelos. La configuración MCP conserva el mecanismo de lectura de Figma del proyecto de referencia y adapta su sintaxis a las versiones instaladas.

| Requisito | Contrato o cambio | Comprobación prevista |
| --- | --- | --- |
| RF-01 | Skill local con procedencia y cinco plantillas reutilizables | Comparar la copia con la fuente y validar frontmatter y enlaces. |
| RF-02, RF-03 | `AGENTS.md`, instrucciones de roles y adaptadores OpenCode/Codex | Revisar herencia de modelo, separación de zonas y trazabilidad; comprobar descubrimiento con el harness cuando exista diagnóstico. |
| RF-04 | Configuración MCP y carga local de secretos | Validar estructura con las herramientas instaladas y ejecutar diagnóstico sin imprimir secretos; comprobar exclusiones de versionado. |
| RF-05 | Archivo y nodo inicial explícitos en documentación y comandos | Ejecutar una lectura autenticada real de metadatos del archivo; registrar transporte, fecha y resultado. |
| RF-06 | Skills de interpretación Figma verificadas | Revisar fuente, instrucciones y correspondencia con las herramientas disponibles. |
| RF-07 | Unidades `002`, `003` y `004` | Revisar requisitos, contratos, tareas, pruebas previstas y estados pendientes. |
| RF-08 | `docs/research/commerce-payments-ar.md` | Contrastar afirmaciones de costo y pagos con enlaces oficiales; separar costos fijos y variables. |
| RF-09 | Evidencia y revisión final de esta unidad | Ejecutar comprobaciones focalizadas de estructura y configuración y registrar límites reales. |

## Dependencias y decisiones

- Coordinator integra cuatro bloques independientes: harness, configuración/MCP, investigación comercial y specs. Las pruebas finales dependen de esos bloques.
- Las herramientas conectadas del Codex actual y los MCP configurados para ejecuciones futuras son superficies distintas: verificar cada una y no inferir autenticación entre ellas.
- El MCP local basado en API key no se describe como el servidor oficial OAuth de Figma. Documentar diferencias y cualquier limitación de capturas, Code Connect o variables.
- Las credenciales nunca forman parte de un entregable. Cualquier archivo local que las contenga debe quedar excluido de Git antes de crearlo.
- Los fallos `401`/`403` detienen los reintentos idénticos. Un timeout tras una escritura remota exige inspeccionar el estado antes de repetir; esta unidad solo necesita lectura del diseño.

## Entornos y operación

- Entorno objetivo de esta entrega: Windows local, con las versiones efectivas de Codex/OpenCode registradas en las pruebas.
- La validación sintáctica es distinta de iniciar un servidor MCP y distinta de leer el archivo real; registrar cada nivel por separado.
- Un diagnóstico de conexión puede transmitir el token solo al endpoint de Figma previsto. No registrar headers, objetos de entorno ni contenido completo de `.env`.
- Reversión local: retirar la configuración nueva y los archivos de la unidad sin modificar el proyecto de referencia. No borrar configuración global ni skills preexistentes.
- No hay despliegue ni infraestructura WordPress, Next.js o Mercado Pago en esta unidad; sus pruebas pertenecen a las unidades posteriores.
