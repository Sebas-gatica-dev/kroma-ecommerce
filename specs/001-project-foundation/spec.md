# Especificación: base SDD de KROMA

**Unidad** `001-project-foundation`  
**Fecha** 2026-11-29  
**Estado** Verificada para fundación local; unidades de producto pendientes  
**Pedido** Preparar este proyecto para desarrollar KROMA desde Figma mediante SDD, con lógica multiagente utilizable en Codex y OpenCode.  
**Alcance autorizado** Archivos locales de metodología, configuración de los dos harnesses, skills, conexión de lectura a Figma con la credencial indicada y especificaciones del producto. Esta unidad no implementa ni publica la tienda, no contrata servicios y no procesa pagos.

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-01 | Dado el módulo `sdd-work-unit` indicado por el usuario, cuando se prepara el proyecto | Se conserva una copia local utilizable de la skill con su esqueleto de cinco documentos; se registra su procedencia. |
| RF-02 | Dado Codex u OpenCode, cuando se inicia una unidad SDD | Las instrucciones establecen Coordinator, Planner, Implementer y Reviewer; se hereda el modelo de la sesión y cada delegación incluye alcance, requisitos, tareas, dependencias, zonas de escritura y evidencia requerida. |
| RF-03 | Dado trabajo independiente, cuando Coordinator delega en paralelo | Los agentes tienen zonas de escritura separadas; las tareas dependientes se secuencian y Coordinator integra antes de cerrar. |
| RF-04 | Dada la API de Figma autorizada en el proyecto de referencia, cuando se carga el MCP local | La configuración de OpenCode y Codex utiliza la credencial sin incluirla en archivos versionables, argumentos de comandos, logs o documentación; un diagnóstico informa éxito o error sin revelar el valor. |
| RF-05 | Dado el archivo Figma KROMA, cuando se prueba la conexión | Se obtiene evidencia de lectura real para `IaA4pNzxbyPdoO9Yz9c1IF` o se registra el error y el requisito pendiente. Tener un archivo de configuración válido no equivale a acceso autenticado. |
| RF-06 | Dadas las herramientas o skills elegidas para Figma, cuando se instalan o documentan | Se identifica su fuente y función; las instrucciones distinguen datos estructurados, assets, tokens y captura visual, y no atribuyen capacidades no verificadas al MCP instalado. |
| RF-07 | Dado el pedido comercial, cuando Planner especifica la tienda | Existen unidades trazables para administración y catálogo, pagos argentinos y desarrollo incremental desde Figma; se distinguen criterios futuros de funciones ya probadas. |
| RF-08 | Dada la consulta sobre la suscripción de WooCommerce, cuando se presenta la investigación | Un documento con fuentes oficiales y fecha distingue WooCommerce core, hosting, extensiones, cuotas y cobros recurrentes; los cargos variables de Mercado Pago se presentan como sujetos a cuenta y condiciones. |
| RF-09 | Dada esta entrega integrada, cuando Reviewer la verifica | `testing.md` registra comandos, entorno y resultado por requisito; `review.md` informa pendientes y ningún requisito se marca verificado solo por existir un plan. |

## Restricciones y decisiones del usuario

- Aplicar `C:/Users/Pc/Documents/www/sgdev-sdd-library/skills/sdd-work-unit` como base.
- Reutilizar exclusivamente para la integración pedida la API de Figma existente en `C:/Users/Pc/Documents/www/soff-porfolio/.env`; no copiar el resto de credenciales de ese proyecto.
- Archivo de diseño: [KROMA en Figma](https://www.figma.com/design/IaA4pNzxbyPdoO9Yz9c1IF/KROMA?node-id=0-1), nodo inicial `0:1`.
- WordPress con Gutenberg, WooCommerce y Next.js forman la arquitectura requerida del producto. Next.js interpreta el texto «nectjs» del pedido.
- El multiagente depende de las capacidades reales del harness; si solo existe un agente, los roles pueden ejecutarse secuencialmente y debe quedar constancia de ello.
- No fijar un modelo ni cambiar proveedor, cuenta o credenciales para ocultar un fallo.

## Suposiciones y cuestiones abiertas

- País Argentina y moneda ARS se asumen por el contexto de Mercado Pago/cuotas; confirmar antes de configurar una cuenta o precios reales.
- «Suscripción de WooCommerce» se interpreta primero como costo de usar la plataforma. No autoriza implementar cobros recurrentes a compradores.
- La existencia de la credencial no garantiza permisos sobre el archivo, cuota de API, suscripción de Figma ni disponibilidad del MCP.
- Se eligen versiones y comandos de configuración según las herramientas locales verificadas; conservar la evidencia en `testing.md`.
