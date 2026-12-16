---
name: sgdev-vps-connection
description: Diagnostica y despliega KROMA en una VPS autorizada por SSH, conservando datos, identidad del destino y evidencia por entorno. Úsala para trabajo solicitado en la VPS.
---

# Conexión VPS de KROMA

Adaptación sanitizada de la skill indicada por el usuario en `sgdev-porfolio/.agents/skills/sgdev-vps-connection`. No incluye ni copia sus datos de acceso. Las instrucciones vigentes del usuario y la autorización ya concedida determinan el alcance; no se cambia proveedor ni modelo ante errores.

## Identificar y autenticar

Obtén el destino y la ruta de la sesión autorizada o de una configuración privada del operador. No inventes una VPS ni guardes hosts, usuarios, puertos, llaves o contraseñas en esta skill. En Windows, usa OpenSSH y la configuración del usuario o el mecanismo protegido indicado por este; un archivo CLIXML protegido se procesa en memoria y nunca se imprime ni se copia al repositorio. En Linux, usa `~/.ssh/config` y `ssh-agent` del operador. No copies secretos de Windows a una VPS como parte del código.

Conserva la comprobación de host (`BatchMode=yes` y `StrictHostKeyChecking=yes` cuando corresponda). Si falla autenticación, falta la llave o cambia la huella, informa la condición y detén la acción dependiente. No uses AutoAddPolicy, no desactives host checking y no pruebes otras cuentas o claves por iniciativa propia.

## Reconocer antes de modificar

Lee identidad, directorio, revisión Git y servicios Docker mediante comandos acotados. Busca solo dentro de las rutas autorizadas y a profundidad razonable. Corrobora repositorio, dominio y ruta; un nombre parecido no demuestra identidad. No leas `.env`, llaves privadas, variables de contenedores, archivos CLIXML ni datos de clientes para mostrarlos en herramientas o artefactos.

## Ejecutar el trabajo autorizado

Antes de actuar, concreta destino, ruta, revisión fuente, archivos/servicios y efectos sobre datos. Completa la preparación local y la lista de cambios; aplica las confirmaciones que realmente exijan las instrucciones vigentes y conserva las decisiones que el usuario ya tomó. Una autorización general no decide una ruta desconocida ni permite tocar otras aplicaciones.

Transfiere código desde la fuente Git acordada o una lista explícita. Excluye `.env*`, secretos, llaves, el `.git` local, modelos, bases, uploads y artefactos privados. Conserva secretos y datos propios del servidor. No ejecutes el seed local `SDD-TEST` en una tienda remota.

Respalda el estado afectado antes de actualizar una instalación existente; valida la configuración sin volcar valores (`docker compose config --quiet`). Prepara una revisión concreta y activa únicamente los servicios acordados. No uses `down -v`, `rm -rf`, `git reset --hard` ni `git clean`. Un timeout o desconexión durante una escritura deja resultado desconocido: inspecciona antes de repetir.

## Verificar y registrar

Registra por entorno revisión, versiones, pruebas, conectividad, respaldo y resultado. Comprueba salud interna y ruta pública; una imagen construida localmente no prueba la VPS, TLS ni pagos. Mantén los pendientes reales en la unidad SDD. Firewall, herramientas globales y otras aplicaciones requieren estar dentro de la autorización concreta; no se incluyen automáticamente al desplegar KROMA.
