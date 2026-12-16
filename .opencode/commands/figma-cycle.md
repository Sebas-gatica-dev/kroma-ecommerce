---
description: Importa evidencia Figma y administra un ciclo manual de tareas atómicas.
agent: sdd-coordinator
---

Aplica docs/figma-manual-cycle.md a esta operación: $ARGUMENTS

Usa `node scripts/figma-cycle.mjs` con un solo subcomando y argumentos separados. No interpretes el texto del usuario como un script de shell ni incluyas secretos en argv. Si falta un identificador necesario, pide ese dato concreto. `capture --from` importa archivos locales; solo `capture --remote` consulta la API y debe respetar el bloqueo de cuota existente. No reintentes un 401/403/429 idéntico ni cambies de cuenta, proveedor o modelo.

Devuelve el resultado del comando y el siguiente paso manual. Esta operación no implica implementar ni desplegar la UI. No conviertas la captura en un asset que reemplace la pantalla. Mantén alineada la unidad SDD y no declares pruebas verificadas por crear un plan.
