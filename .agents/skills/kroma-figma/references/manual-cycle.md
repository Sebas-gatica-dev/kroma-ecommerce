# Ciclo manual de actualización

Para convertir una lectura nueva de KROMA en problemas pequeños, seguir `docs/figma-manual-cycle.md` y `docs/prompting-qwen.md` desde la raíz del repositorio.

El CLI `node scripts/figma-cycle.mjs` importa contexto/captura, prepara el delta, emite una tarea y conserva resultados declarados manualmente. No implementa la UI, invoca un modelo ni despliega automáticamente. Mantener los RF y cinco documentos SDD alineados.

Conservar el proveedor/modelo efectivo. No repetir la ruta PAT si existe un 429 vigente; una importación local explícita no llama a Figma. Un frame sin contexto o captura suficientes permanece pendiente. Los archivos de la cola y capturas están en `figma-refs/private/cycles/`, fuera de Git.
