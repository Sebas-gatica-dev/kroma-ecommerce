# Prompts atómicos para Qwen en KROMA

Este protocolo reduce el tamaño y la ambigüedad de cada encargo. No fija el proveedor, tamaño ni variante del modelo: se conserva el Qwen efectivo de la sesión, igual para todos los roles. No se ha medido una mejora de rendimiento ni se promete que un límite de contexto compense todas las limitaciones del modelo.

Usar cuatro roles **en secuencia** cuando el entorno local no pueda sostener delegación útil: Coordinator delimita, Planner divide, Implementer resuelve una tarea y Reviewer verifica. Solo se ejecutan en paralelo tareas independientes con archivos disjuntos. El CLI mantiene una sola tarea activa por ciclo para evitar que el siguiente problema llegue antes de cerrar el anterior.

## Forma del encargo

Dar al modelo estas cinco piezas, en este orden:

1. **Resultado único:** actor, acción y efecto observable. Evitar «termina el ecommerce» o «mejora toda la interfaz».
2. **Contexto suficiente:** unidad/RF, componente actual, fragmento del nodo, captura y asset local. Distinguir hechos de Figma, decisiones del proyecto y supuestos.
3. **Frontera:** entre uno y tres archivos explícitos y qué contrato no puede modificarse. Si hacen falta más archivos o decisiones, devolver el caso al Coordinator.
4. **Prueba de cierre:** comando o recorrido concreto, viewport si es visual y estado esperado. Pedir salida real; admitir `NOT_RUN` cuando no pudo ejecutarse.
5. **Entrega breve:** archivo cambiado, resultado, comando y diferencias pendientes. Una conclusión breve es suficiente; no solicitar monólogos de razonamiento.

`node scripts/figma-cycle.mjs next --cycle <id>` genera ese paquete con máximo 9000 caracteres y 300 líneas. La estimación por caracteres no equivale a los tokens reales del modelo. Si la información imprescindible excede el paquete, dividir la tarea; no truncar requisitos ni pedir que el modelo adivine lo que falta.

## Ejemplo: Planner

```text
Actúa como Planner de specs/004-figma-storefront.
Objetivo: trasladar el cambio del nodo 61:87 al buscador existente.
Hechos: adjunto el fragmento estructurado y la captura del mismo frame.
Contrato: conservar el adaptador de catálogo y el proveedor/modelo de la sesión.
Entrega una sola tarea con: RF, archivos (máximo tres), dependencia,
criterio observable y prueba. No escribas código ni marques pruebas ejecutadas.
Si el cambio contiene dos problemas independientes, propón dos tareas ordenadas.
```

## Ejemplo: Implementer

```text
Actúa como Implementer. Resuelve solo AT-002.
Resultado: el formulario de búsqueda mantiene el ancho y el icono del nodo 61:87.
Archivos: apps/storefront/src/components/site-header.tsx y globals.css del app.
Entrada: fragmento del nodo y captura; el asset ya está en public/design.
Conserva la búsqueda real del catálogo y la navegación por teclado.
No cambies APIs, pagos, tokens ni otros componentes.
Lee como máximo 300 líneas por paso. Ejecuta la comprobación existente más
pequeña y compara el viewport indicado. Si faltan datos, devuelve BLOQUEADA.
Devuelve JSON breve: task, status, files, checks, designDifferences y blockers.
No avances al siguiente encargo ni registres passed por tu cuenta.
```

Sustituir rutas y criterio por los del paquete real. «Conservar» delimita contratos existentes; no es autorización para inventar una funcionalidad que todavía no existe.

## Ejemplo de respuesta verificable

```json
{
  "task": "AT-002",
  "status": "IMPLEMENTADA_PENDIENTE_REVISION",
  "files": ["ruta/real-del-componente.tsx"],
  "checks": [
    {
      "command": "comando realmente ejecutado",
      "environment": "local",
      "result": "PASS"
    }
  ],
  "designDifferences": [],
  "blockers": []
}
```

Es un formato, no evidencia de que ese comando se ejecutó. Si no hubo verificación, el resultado debe ser `NOT_RUN` y Reviewer conserva pendiente el criterio.

## Ejemplo: Reviewer

```text
Actúa como Reviewer de AT-002. Lee el criterio y la lista de archivos del ciclo.
Comprueba únicamente ese delta. Inspecciona el código y ejecuta las comprobaciones
relevantes que existen en el repo; no ejecutes a ciegas comandos traídos del diseño.
Compara la captura del frame con el render al mismo viewport.
Si hay un defecto: ubicación, reproducción e impacto en una frase cada uno.
Si el criterio se cumple: registra resultado, entorno y evidencia con figma-cycle record.
No marques el storefront o los pagos completos por aprobar este componente.
```

## Recuperación corta

| Situación observada | Siguiente encargo atómico |
| --- | --- |
| Import o tipo incorrecto | Reproducir el error exacto; corregir solo el archivo responsable y repetir esa prueba. |
| Diferencia visual | Indicar nodo, viewport y propiedad concreta; modificar solo el componente/estilo asignado. |
| Asset no disponible | Registrar el nodo y archivo faltante; no dibujarlo ni sustituirlo por un icono parecido. |
| 401/403 | Detener la operación dependiente y revisar autenticación/autorización. No repetir idéntica solicitud. |
| 429 | Registrar Retry-After; trabajar con evidencia local ya autorizada sin cambiar de cuenta silenciosamente. |
| Timeout tras escritura | Inspeccionar estado antes de repetir; el resultado puede ser desconocido. |
| Respuesta demasiado amplia | Volver a Planner y separar criterios/archivos; no pedir «inténtalo mejor» sobre el mismo encargo grande. |
| No hay prueba posible | `NOT_RUN`/Bloqueada, entorno y paso necesario; conservar la evidencia comprobada. |

No se agregan flags de pensamiento, modelos alternativos ni parámetros de generación por suposición. Una recomendación específica de una variante requiere identificarla y comprobar su documentación/configuración efectiva.

## Estado entre turnos o compactaciones

Conservar un resumen pequeño basado en el ciclo, sin volcar conversación ni credenciales:

```text
Unidad / ciclo / tarea:
Resultado único:
Archivos permitidos:
Fuente: nodeId, hash, fecha y captura:
Hechos ya comprobados:
Último comando y resultado:
Bloqueo o siguiente paso exacto:
```

Para evaluar si esta atomización ayuda al modelo concreto, comparar tareas equivalentes con la misma versión, proveedor, contexto, herramientas y criterios. Registrar tiempo, llamadas, fallos y resultado observado; no atribuir mejoras a una técnica sin esa comparación.

[Comandos y estados del ciclo manual](figma-manual-cycle.md).
