# Tareas

| ID | Responsable | Requisitos | Depende de | Zona de escritura propuesta | Criterio para cerrar | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Planner / diseño | RF-01, RF-02, RF-06 | 001 | Manifiesto de origen y esta unidad | Lectura real de nodo inicial; nodos del primer incremento y alcance registrados. | Verificada |
| T-02 | Planner + Implementer | RF-02, RF-03, RF-08 | T-01 | Contrato de tokens/assets y manifiesto de diseño | Contexto y capturas suficientes; componentes reutilizables, assets y vacíos responsive identificados. | Verificada |
| T-03 | Implementer / UI | RF-03, RF-04, RF-07, RF-08 | T-02, contrato de 002 | `apps/storefront/` en archivos asignados por componente/pantalla | Componentes fieles a los nodos e interactivos según contrato, con adaptación documentada. | Verificada |
| T-04 | Implementer / integración | RF-07 | T-03, interfaces de 002 y 003 | Rutas/adaptadores de integración asignados, distintos de T-03 | La UI usa datos reales y acciones de compra sin controlar totales ni estados de pago. | Verificada |
| T-05 | Reviewer | RF-04, RF-07, RF-08, RF-09 | T-03, T-04 | Evidencia visual, `testing.md`, `review.md` | Comparación de viewport y pruebas funcionales registradas; desviaciones resueltas o acordadas. | Verificada |
| T-06 | Planner + Implementer + Reviewer | RF-05 | T-05 y cambio posterior real | Nueva unidad o incremento con zonas explícitas | Delta de Figma delimitado, implementado y comparado sin sobreescritura ciega; alcance local y diferencias registradas. | Verificada |

La verificación del primer incremento puede cerrar RF-01 a RF-04 y RF-06 a RF-09; RF-05 necesita un cambio posterior real o conservarse pendiente. No inventar un cambio remoto para cerrar el criterio. Varias pantallas solo se delegan en paralelo cuando no escriben los mismos componentes compartidos.

T-07 — Verificada (RF-04, depende de T-03/T-04). Implementer/Reviewer: completar catálogo local a ocho productos y comprobar distribución 4+4; zonas wordpress/bin/seed-frame.php, seed.php, README y cliente de catálogo. Evidencia en testing.md.

## Iteración de Figma — 2026-12-07

T-06 queda **Verificada localmente** para lectura, implementación y comparación del delta, con diferencias explícitas; no acredita fidelidad geométrica1:1 ni checkout/pagos completos. Las T-01 a T-05 acreditan el incremento histórico, no las cuatro pantallas nuevas.

| ID | Responsable | RF | Dependencia | Zona exclusiva / tamaño del encargo | Criterio de cierre | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| AT-08 | Archivist / Reviewer | 01,02,05 | Lectura autenticada | `figma-refs/private/2026-12-07/**`, informe de auditoría | Inventario de todas las páginas, cinco frames y panorámica con capturas locales y hashes; versión ausente explícita. | Verificada |
| AT-09 | Implementer / tokens | 03,04 | AT-08 y contexto `3:2` | Componente contacto/portada y su CSS; máximo tres archivos | Delta de texto/estilo de la portada identificado e implementado; ocho productos y reglas comerciales conservados. | Verificada |
| AT-10 | Implementer / listado | 10 | AT-08 y contexto `94:8` | Ruta `/productos`, consulta y CSS de catálogo; dividir si supera tres archivos | Listado con doce posiciones por página máxima, búsqueda/orden/paginación funcionales, ocho productos existentes sin duplicar. | Verificada |
| AT-11 | Implementer / detalle | 11 | AT-08 y contexto `106:8` | Ruta detalle, galería y CSS; máximo tres archivos | Galería y cantidad con datos reales, agotado/404 y restricciones de variantes observables. | Verificada |
| AT-12 | Implementer / intención de carrito | 12 | AT-11 | Módulo de estado y pruebas; máximo tres archivos | IDs/cantidades válidos; agregar, editar y eliminar sin confiar en importes del cliente. | Verificada |
| AT-13 | Implementer / panel | 07,12 | AT-12 y contexto `141:2` | Drawer y CSS + integración header (máximo tres archivos) | Panel abre/cierra con teclado/Escape, foco contenido y restaurado, carrito vacío/con líneas y total provisional claros. | Verificada |
| AT-14 | Implementer / preview envío | 13 | AT-08 y contexto `143:91` | `/design-preview/checkout` y CSS; máximo tres archivos | Preview restringida a desarrollo refleja contacto/envío/resumen existentes; sin tarifa, pedido o cobro ficticios ni pasos inventados. | Verificada |
| AT-15 | Reviewer / visual | 03,04,08,09 | AT-09 a AT-14 | Capturas locales y registro de pruebas | Cada uno de cinco frames comparado a1440px; adaptación390px sin overflow; assets revisados por slot y geometría. | Verificada localmente con diferencias explícitas |
| AT-16 | Reviewer / integracion | 05,07,09 a13 | AT-15, contratos 002/003 | Pruebas de navegador y esta unidad | Recorrido listado->detalle->panel->confirmacion local Woo, rechazos relevantes, TypeScript/tests/build; diferencias y pendientes por entorno documentados. | Verificada localmente (2026-12-12): ui:check 8/8, storefront:check 24/24, storefront:build OK, checkout-live 7/7 tras refrescar CSRF tras navegacion; pagos/sandbox siguen pendientes |

Estas filas delimitan paquetes secuenciales para Qwen. Si un componente necesita archivos nuevos compartidos, Coordinator fija las rutas concretas antes de delegar; ningún archivo compartido tiene dos escritores a la vez. En esta sesión un único Implementer mantiene el árbol storefront y Planner esta unidad, mientras Archivist guarda las referencias.


## Próximos encargos tras la comparación visual

| Encargo | Unidad y requisito | Entrada necesaria | Resultado atómico | Estado |
| --- | --- | --- | --- | --- |
| AT-17 | 003 / RF-01,RF-08 | POC de traspaso local y carrito visible | Probar un cambio real de precio/stock entre lectura y confirmación, preservando el carrito anterior ante rechazo. | Pendiente |
| AT-18 | 003 / RF-08 | ResultadoAT-17 y contrato de sesión | Probar concurrencia, rollback al fallar una línea y pérdida de respuesta; no repetir creación con estado desconocido. | Pendiente |
| AT-19 | 002 / RF-03 y 004 / RF-11 | Catálogo con variantes comerciales reales | Ampliar identidad de variación y selección de talle; rechazar combinaciones inexistentes. No se cierra con un selector visual. | Pendiente |
| AT-20 | 003 / RF-01 y 004 / RF-13 | Zonas/métodos/condiciones de envío confirmados | Cotizar desde WooCommerce para un código postal y probar rechazo/sin cobertura; incorporar resultado al checkout alojado. | Pendiente |
| AT-21 | 003 / RF-02 aRF-07 | Cuenta de prueba y plugin oficial configurados | Ejecutar un medio/estado por encargo; guardar evidencia sin PAN/CVV, separar cuotas de débito y cobro recurrente. | Pendiente, requiere cuenta sandbox |
| AT-22 | 005 / RF de despliegue | Revisión implementada y paquete aprobado | Repetir comprobaciones en VPS y registrar identidad de entorno; el PASS local no acredita el remoto. | Pendiente |

Estas filas son planificación de continuidad: cada unidad conserva sus contratos y tareas principales. Antes de implementar se asignan rutas concretas y una prueba mínima al rol correspondiente; no se interpreta este listado como evidencia de integración ni autorización de un cobro real.



## Auditoría funcional — 2026-12-07
AT-23 — Verificada localmente (RF-07, RF-10). Implementer: navegación y filtros coherentes entre header/footer; búsqueda, categoría, orden y paginación combinables, reinicio de página al cambiar criterio y rechazo de parámetros inválidos. Zonas apps/storefront navegación y scripts/check-catalog-flows.mjs. TS, 18 tests y 8 grupos de navegador contra WooCommerce real aprobados; sin pagos.

AT-24 — **Bloqueada por 429** (RF-01, RF-02, RF-05, RF-06). Planner/Reviewer: relectura de los cinco frames de KROMA (`IaA4pNzxbyPdoO9Yz9c1IF`). El 2026-12-12 la lectura raíz por MCP confirmó el mismo inventario (página `0:1`; frames `3:2`, `94:8`, `106:8`, `141:2`, `143:91`; 1440×3317) y las capturas locales del 2026-12-07 siguen coincidiendo 6/6 con `sha256.json`. La lectura por nodo (REST `figma:sync` y MCP `get_figma_data`) devolvió 429 con `Retry-After` ≈ 85.200 s (≈23,7 h; plan Starter): no se reintentó ni se cambió de cuenta. Al vencer el plazo: leer raíz y nodos de a uno en secuencia, comparar hashes y sólo entonces declarar delta; hasta entonces la comparación frame↔implementación se apoya en la evidencia del 2026-12-07. Zona: `figma-refs/private/` (sólo lectura remota) y esta unidad.

