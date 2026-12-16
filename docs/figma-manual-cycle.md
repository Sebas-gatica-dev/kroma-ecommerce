# Ciclo manual de Figma a interfaz

El ciclo prepara evidencia y una cola de tareas pequeñas. Cada actualización de código la ejecuta el agente elegido por el usuario y cada resultado se revisa antes de avanzar. El CLI no invoca modelos, no escribe en Figma, no modifica la interfaz ni despliega la VPS.

La referencia visual definitiva es el frame aprobado por el usuario el **2026-11-30**, registrado en `config/design-reference.json`. Comparar contra su copia privada al revisar la interfaz. Una extracción posterior no sustituye silenciosamente esa aprobación: registrar y revisar el delta antes de modificar el diseño implementado. La imagen aprobada complementa el contexto estructurado; no lo reemplaza.

Entrada requerida: contexto estructurado del frame, captura del mismo frame y su procedencia. Una captura sola no habilita implementación. Los datos se conservan en `figma-refs/private/cycles/`, fuera de Git.

## Comandos

Todos funcionan con Node en Windows o Linux, desde cualquier directorio si se usa la ruta absoluta del script:

```text
node scripts/figma-cycle.mjs --help
node scripts/figma-cycle.mjs capture --from figma-refs/private/source-manifest.json --cycle kroma-20261129
node scripts/figma-cycle.mjs plan --cycle kroma-20261129 --targets config/figma-targets.json
node scripts/figma-cycle.mjs status --cycle kroma-20261129
node scripts/figma-cycle.mjs next --cycle kroma-20261129
```

Si existe el alias `figma:cycle` en `package.json`, el equivalente es `npm run figma:cycle -- <comando> <opciones>`. El identificador es propio de cada ciclo; no se sobrescriben ciclos existentes.

### 1. Extraer e importar

Con el conector disponible, pedir el contexto de los nodos reales y su captura. Antes de implementar, seguir `.agents/skills/kroma-figma/SKILL.md`. El conector oficial usa `get_design_context`/`get_screenshot`; Framelink usa `get_figma_data` y exportaciones de imágenes. Las capacidades y credenciales de ambos no son equivalentes.

Guardar el contexto exportado y su PNG junto a un manifiesto:

```json
{
  "fileKey": "IaA4pNzxbyPdoO9Yz9c1IF",
  "nodeId": "3:2",
  "source": "figma-official-mcp",
  "capturedAt": "2026-11-29T20:59:08.772Z",
  "version": null,
  "contextPath": "official-current.txt",
  "screenshotPath": "official-current.png",
  "assets": [
    {
      "alias": "imgPruebaLogo1",
      "path": "apps/storefront/public/design/kroma-logo.png"
    }
  ]
}
```

Las rutas de contexto y captura se resuelven desde el manifiesto. Las rutas de assets representan archivos del repositorio; utilizar los nombres realmente descargados, no copiar ciegamente el ejemplo. `version: null` significa que la herramienta no acreditó una revisión remota. No reemplazar esa ausencia por un número inventado o por la fecha del equipo.

`capture --from` no consulta la red. Admite también `latest.json` del comando existente `figma:sync`, que referencia su JSON estructurado y su imagen. Un texto oficial sin manifiesto puede importarse con `--image`, aunque el archivo de origen queda atribuido a la configuración local, no autenticado por el payload. La importación comprueba estructura, identidad declarada y cabecera PNG; no demuestra por sí sola que el exportador declaró datos correctos.

No conservar tokens, cookies ni enlaces de acceso con secretos. Las URLs temporales de assets se normalizan en el contexto privado para evitar deltas falsos de transporte; la implementación debe usar archivos locales descargados y comprobados según el contexto de Figma.

### Cuota y errores de la extracción remota

El 29 de noviembre de 2026 la ruta PAT respondió HTTP 429 con `Retry-After=378101`. No se reintentó. Registrar el bloqueo observado permite impedir otra solicitud desde este CLI:

```text
node scripts/figma-cycle.mjs block --status 429 --retry-after 378101 --reason "429 observado por Coordinator; usar importación local del conector oficial"
```

El plazo se calcula al registrar esa observación; no es una lectura nueva de Figma. Conservar el `remote-block.json` existente cuando se replica el estado privado a otra máquina que usa la misma cuenta, para mantener su fecha de vencimiento. No ejecutar el comando `block` en cada arranque, porque desplazaría el plazo.

Solo cuando la conexión correspondiente esté disponible y su cuota permita la lectura:

```text
node scripts/figma-cycle.mjs capture --remote --node 3:2 --cycle kroma-siguiente
```

Ese comando ejecuta una vez `sync-figma.mjs --node 3:2 --image`. Ante 401/403/429 registra el bloqueo y termina. No cambia cuenta, token, servidor ni modelo. `unblock --reason "revisión realizada"` registra la resolución manual de un bloqueo; no elimina un `Retry-After` todavía vigente ni modifica credenciales. Los demás comandos permanecen utilizables con evidencia local.

### 2. Delimitar el delta

`plan` compara contra el último ciclo completamente aceptado. `--previous <id>` permite elegir explícitamente otro ciclo ya aceptado; se rechaza un baseline sin revisar. No mezcla silenciosamente contexto oficial con estructura REST, ni archivos/nodos distintos.

El diff ordena las propiedades de objetos y conserva el orden de arrays. Los hijos con ID se comparan por identidad y tienen un cambio de orden separado. Un hash de PNG distinto indica archivos diferentes, no una comparación de píxeles ni fidelidad visual. Un cambio solo de imagen requiere revisión manual y no autoriza reescribir código.

El mapa de targets fija problemas y archivos antes de generar prompts. Ejemplo mínimo:

```json
{
  "unit": "specs/004-figma-storefront",
  "targets": [
    {
      "id": "header",
      "title": "Ajustar la disposición del encabezado al frame",
      "nodeIds": ["7:23", "61:86", "61:87", "42:107", "42:115"],
      "files": [
        "apps/storefront/src/components/site-header.tsx",
        "apps/storefront/src/app/globals.css"
      ],
      "requirements": ["RF-03", "RF-04"],
      "acceptance": ["El encabezado coincide con los nodos y captura en el viewport acordado."],
      "dependsOn": []
    },
    {
      "id": "benefits",
      "title": "Ajustar la fila de beneficios",
      "nodeIds": ["61:88"],
      "files": [
        "apps/storefront/src/components/store-benefits.tsx",
        "apps/storefront/src/app/globals.css"
      ],
      "requirements": ["RF-03", "RF-04"],
      "acceptance": ["La fila mantiene iconos, textos y separación del diseño."],
      "dependsOn": ["header"]
    }
  ]
}
```

Es un ejemplo, no el inventario completo de KROMA. El mapa real debe cubrir los IDs relevantes devueltos por la lectura. Un nodo modificado fuera del mapa produce una tarea sin alcance y bloquea la emisión de su prompt hasta delimitarla. Compartir `globals.css` obliga a secuenciar; no asignarlo simultáneamente a agentes distintos.

Sin mapa, `plan` propone una tarea por nodo y exige acotar archivos/RF/criterio:

```text
node scripts/figma-cycle.mjs scope --cycle kroma-20261129 --task AT-001 --files apps/storefront/src/components/site-header.tsx,apps/storefront/src/app/globals.css --requirements RF-03,RF-04 --acceptance "El encabezado coincide con el nodo en el viewport acordado"
```

Se permiten entre uno y tres archivos explícitos, RF existentes en la unidad y hasta cinco criterios. Para Qwen conviene un solo resultado observable; dividir una tarea si necesita problemas distintos. No se admiten rutas fuera del repositorio, `.env`, `.local`, `.git` o `node_modules`.

### 3. Ejecutar una tarea

`next` emite solo un paquete y lo guarda como `next-prompt.md`. Repetirlo devuelve la misma tarea activa; no avanza la cola ni ejecuta su implementación. El paquete contiene procedencia, hash, nodos, rangos de lectura, archivos y criterios. Su límite es 9000 caracteres y 300 líneas; el cálculo de tokens es una estimación, no un tokenizador de Qwen.

Copiar ese prompt al harness actual, o usar el comando OpenCode `/atomic-next <ciclo>`. Implementer devuelve archivos, pruebas reales y diferencias; su respuesta `IMPLEMENTADA_PENDIENTE_REVISION` no marca la tarea como verificada.

### 4. Revisar y registrar

Reviewer compara el criterio con código, render y captura del mismo viewport, y repite las pruebas relevantes. Después registra la evidencia observada:

```text
node scripts/figma-cycle.mjs record --cycle kroma-20261129 --task AT-001 --result passed --evidence "Captura comparada y navegación por teclado comprobada" --check "comando real ejecutado" --environment local --reviewer "Reviewer"
node scripts/figma-cycle.mjs next --cycle kroma-20261129
```

El texto del comando debe ser el realmente ejecutado, no el literal del ejemplo. `record` no lo ejecuta: conserva una declaración manual con su procedencia. Tampoco hace commits, escribe SDD automáticamente ni despliega. Coordinator mantiene `spec.md`, `plan.md`, `tasks.md`, `testing.md` y `review.md` alineados con esa evidencia.

Si falta un asset o falla una prueba:

```text
node scripts/figma-cycle.mjs record --cycle kroma-20261129 --task AT-001 --result blocked --evidence "Falta el asset original del nodo; no se sustituyó"
node scripts/figma-cycle.mjs status --cycle kroma-20261129
```

Tras resolverlo, `record --result resume --evidence "resolución comprobada"` permite emitir de nuevo la misma tarea. No se salta el bloqueo ni se marca aprobado el resultado por ausencia de herramientas. Todos los registros de intentos quedan conservados. El último resultado aceptado actualiza el baseline para el siguiente ciclo.

## Operación local y VPS

El CLI usa rutas del repositorio y Node, sin dependencia de PowerShell. En la VPS se aplican los mismos comandos y criterios, conservando sus datos y secretos propios. La evidencia privada no viaja por Git: transferir solo los contextos/capturas/manifiestos necesarios por el canal autorizado, sin mezclar `.env` de una instalación con otra. Una prueba local no acredita despliegue ni prueba de VPS; registrar por entorno.

Una operación local interrumpida puede dejar `.lock`. Inspeccionar `status`, el proceso indicado en el bloqueo y los archivos antes de retirar ese archivo concreto. No borrar recursivamente el estado ni volver a ejecutar una escritura remota con resultado desconocido.

## Comprobación del CLI

```text
node --test tests/figma-cycle/*.test.mjs
```

Las pruebas usan fixtures sintéticos en carpetas temporales verificadas, sin red ni credenciales. Comprueban delta, orden de hijos, una tarea activa, dependencias, alcance seguro, rechazo de secretos, no ejecución del comando declarado y respeto del cooldown. No prueban un modelo Qwen, una comparación visual de la tienda ni un despliegue.

En esta entrega se probó además la importación del manifiesto oficial real: 79 nodos, PNG y 15 assets locales con sus hashes. El ciclo privado `kroma-current-20261129` es un **piloto** del mecanismo: `next` emitió AT-001 y quedó En curso, sin implementación ni aprobación por el CLI. El mapa del proyecto se está refinando y ese piloto conserva nodos fuera de su alcance inicial; no se usa como baseline aceptado. El siguiente ciclo operativo debe importar el mapa final y revisar sus tareas antes de registrarlas como verificadas.

[Prompts atómicos para Qwen](prompting-qwen.md).
