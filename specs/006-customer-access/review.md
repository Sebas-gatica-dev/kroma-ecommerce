# Revisión

Revisión independiente sin hallazgos bloqueantes para POC local: token hasheado y expiración, roles administrativos excluidos, origen/CSRF, retorno cerrado y estado recuperable de WordPress. Integración7/7 y políticas20tests correctas. Build aprobado y guard productivo503/formulario deshabilitado observado. Veredicto aprobado localmente, despliegue pendiente.

Límites: desarrollo únicamente, rate noatómico compartido BFF, sinSSOcheckout, registro/reset/pedidos fueraalcance. No acredita despliegue seguro en producción. Documentar HTTPcookie local y restricción del entorno antes de habilitar remoto.

Incremento Google: política amplía registro sólo a nuevas identidades verificadas por Google. Revisión estática independiente del flujo sin bloqueantes locales: cookie Lax de transacción, state/nonce/PKCE, audiencia, firma, no auto-link email, puente firmado con nonce atómico. La creación de una cuenta sintética en pruebas no acredita OAuth externo. Reiniciar Next pierde intentos pendientes por almacén local; producción y múltiples réplicas siguen bloqueados. El checkout nuevo deberá verificar identidad mediante bearer en WordPress, sin trasladar autoridad al navegador.

## Incremento Acceso de administración — 2026-12-12

Veredicto: aprobada la parte documental/estática; el incremento queda incompleto en su verificación en vivo por entorno (Docker caído).

- T-08 (RF-11, documental): Verificada. `docs/customer-access.md` y la matriz de roles coinciden con `catalog-rules.php` (revoca 7 capacidades de usuarios a shop_manager no-admin) y `kroma-auth.php` (rechaza `edit_posts`/`manage_woocommerce`). Evidencia de lectura estática, no de ejecución de WordPress.
- T-09 (RF-11, estática): Verificada. grep sin `wp-admin`/`wp-login` en `apps/storefront/src` (0 coincidencias), icono → `/mi-cuenta`, `node --check` exit 0, typecheck exit 0, `npm run check` exit 0.
- T-10 (RF-12, vivo): Pendiente (Docker caído). El test extendido `customer-access-live.mjs` es sintácticamente correcto y usa las claves `users.shopManager`/`users.editor`; la sonda `GET /wp-admin/` con `maxRedirects:0` espera 302 → `wp-login.php`. No ejecutado: no se marca Verificada.
- T-11 (RF-12, vivo): Pendiente (Docker caído). Independencia del login nativo sin evidencia observada.

Hallazgos (no bloqueantes; no requieren devolver al Implementer):
- El probe `/wp-admin` usa `context.request`, que comparte el jar de cookies con el contexto de navegador: envía `kroma_customer` (deseado) y no arrastra cookies de WordPress porque el test nunca hace `wp-login` antes del probe. Si en el futuro se reutilizara un estado con login nativo previo, `/wp-admin` devolvería 200 y la aserción fallaría (no es el caso actual). Riesgo de mantenimiento, no defecto.
- El puerto `http://localhost:8080` está fijado en el test (no deriva de `WOOCOMMERCE_URL`); aceptable para el fixture local.

Distinción de entorno: lo verificado aquí es validación estática local (archivos, sintaxis, tipos, check de proyecto). La separación de roles en ejecución real (401 de admin/shop_manager/editor, 302 de `/wp-admin`, login nativo independiente) sigue Pendiente de Docker; no se declara verificada.

### Revisión independiente en vivo — 2026-12-12 (Reviewer, sandbox local)

Veredicto del incremento: **cambios necesarios (incompleta)**. RF-11 verificado (T-08, T-09). RF-12: T-10 verificada; T-11 Pendiente. La evidencia de T-10/T-11 y la comprobación propia están en `testing.md` (sección 2026-12-12, revisión independiente).

Criterios (veredicto y evidencia):

- RF-11 / T-08 — **Verificada** (documental, contrastada con mu-plugins).
- RF-11 / T-09 — **Verificada** (grep 0 coincidencias `wp-admin`/`wp-login` en `apps/storefront/src`; icono → `/mi-cuenta`).
- RF-12 / T-10 — **Verificada** en sandbox local. (a) 401 de sdd-admin/shop_manager/editor en `/api/auth/login`: evidencia del run del Implementer (8 checks, exit 0), aserciones presentes en `customer-access-live.mjs` 26–31; no repetido por el Reviewer. (b) Bearer de cliente: 200 en `/session`, rol customer y sin `edit_posts`/`manage_woocommerce` confirmados en servidor (lectura, sin escritura). (c) `GET /wp-admin/` con sólo `kroma_customer` → 302 a `wp-login.php`.
- RF-12 / T-11 — **Pendiente**. Motivo: el criterio pide evidencia en `wordpress/tests` o `apps/storefront/tests`; la evidencia está en `.local/qa` (ver F-01). Los 7 checks no se reprodujeron por el Reviewer para no abrir otra sesión administrativa. El contenido de las aserciones es válido, pero T11-7 y la aserción de "no lee kroma_customer" son débiles (F-03).

Hallazgos (severidad, RF, ubicación, reproducción, impacto):

- **F-01 · Media · RF-12 / T-11 · `.local/qa/customer-access/t11-native-login.mjs`, `.gitignore` línea 5 (`.local/`).** Ubicación no conforme con el criterio. La evidencia y el script no se versionan ni los reproduce otro agente desde el repositorio. Reproducción: `git check-ignore -v .local/qa/customer-access/t11-native-login.mjs` (ignorado). Impacto: T-11 no puede cerrarse como Verificada aunque el script pase. **Devolver al Implementer:** mover el script a `wordpress/tests/` (p. ej. `native-admin-separation.mjs`, junto a `verify.mjs`) manteniendo el mismo contenido corregido, y que la evidencia JSON se documente en `testing.md`.
- **F-02 · Media (riesgo operativo) · RF-12 / seguridad local · WordPress `sdd-admin`.** Tras T11-7 queda **1 sesión nativa de `sdd-admin` abierta y no expirada** (comprobado en solo lectura: `sdd_admin_open_sessions=1`, `any_not_expired=true`). El logout nativo devolvió 403 por nonce ausente; no es un criterio de la spec, es un riesgo residual. Impacto: sesión administrativa de prueba viva en el entorno local; sin exposición externa, pero es un activo de administración que conviene cerrar. **Decisión del Coordinator** (no ejecutada por el Reviewer): comando seguro que revoca únicamente las sesiones de `sdd-admin` (no toca clientes ni otros usuarios, no borra cuentas ni contraseñas):
  ```
  $code = @'
  <?php
  require "/var/www/html/wp-load.php";
  $u = get_user_by("login", "sdd-admin");
  if ($u && strpos($u->user_login, "sdd-") === 0) { WP_Session_Tokens::get_instance($u->ID)->destroy_all(); echo "destroyed=true\n"; }
  '@
  $code | docker exec -i kroma-wordpress-1 php
  ```
  Después, comprobar con el mismo contador de sesiones que `sdd_admin_open_sessions=0`. No usar `cleanup-auth.php`: sólo revoca contraseñas de aplicación temporales, no sesiones web.
- **F-03 · Baja · RF-12 / T-11 · `t11-native-login.mjs` líneas 48 y 95.** (a) T11-2 registra `pass: true` fijo tras una aserción previa: correcto, pero es un registro sin observación propia. (b) T11-7 (logout) se registra con `status=403` sin aserción y el resultado global `"passed"` lo ignora: un lector puede tomarlo por verificado. (c) T11-4 sólo prueba que una cookie falsa no bloquea `/wp-admin`, no que WordPress la ignore. **Devolver al Implementer:** convertir T11-7 en aserción explícita (o excluirlo del `passed` y documentarlo como limpieza no criterio) y, para T11-2, derivar `pass` de la comprobación real.
- **F-04 · Baja · RF-12 / T-10 · redacción del criterio y `GET /session`.** El criterio dice «devuelve usuario customer»; el endpoint sólo devuelve `{id,name}` (decisión del plan: perfil reducido). El rol se verifica en servidor, no en la respuesta. **Coordinator/Planner:** aclarar el criterio en `tasks.md` (documental; no requiere código). No devolver al Implementer.
- **F-05 · Baja · `apps/storefront/tests/customer-access-live.mjs` líneas 4–5.** El comentario de cabecera dice «Ejecución en vivo pendiente … no correr este script», contradictorio con la ejecución ya realizada. **Devolver al Implementer** (comentario; sin impacto funcional).
- **F-06 · Baja · `.local/qa/customer-access/result.json`.** El campo `date` sigue en 2026-12-08 aunque el run es de 2026-12-12 (lo reconoce el run-log). **Devolver al Implementer:** regenerar el campo o documentar en `testing.md` que la fecha es la del script original.
- **F-07 · Baja · `customer-access-live.mjs` línea 42 y `t11-native-login.mjs` línea 10.** Puerto `8080` fijo para WordPress (no deriva de `WOOCOMMERCE_URL`). Ya registrado en review como no bloqueante; se confirma. Riesgo de mantenimiento.
- **F-08 · Info · Rate limit WordPress.** El login de cliente cuenta intentos por `REMOTE_ADDR` (20/15 min, transient). Mis dos intentos de diagnóstico con `127.0.0.1` se rechazaron en Next por origen antes de llegar a WordPress; sólo mi login correcto de cliente consumió un intento. Varias ejecuciones seguidas de T-10/T-11 pueden provocar 429 en el siguiente run. No observado; a tener en cuenta antes de repetir.
- **F-09 · Info · Diagnóstico propio.** Un login con `http://127.0.0.1:3010` devuelve 403 («Origen no válido.») porque `sameOrigin` exige coincidencia exacta; el test usa `localhost:3010`. Es comportamiento correcto del BFF. Documentar `KROMA_TEST_BASE=http://localhost:3010` en la nota de ejecución de `testing.md`.

Decisiones para el Coordinator:
1. Devolver al Implementer: F-01 (mover script a `wordpress/tests/`), F-03, F-05, F-06. Tras el cambio, re-ejecutar **sólo** T-11 desde su nueva ubicación.
2. Confirmar la limpieza de la sesión admin de F-02 con el comando indicado (el Reviewer no la ejecutó).
3. Aclarar el criterio de T-10 (F-04) en `tasks.md`.
4. Parar Next dev PID 21772 cuando se cierre la verificación (`Stop-Process -Id 21772 -Force`) y el proceso background de la shell del Implementer.

Riesgos residuales (no bloquean T-10; sí impiden declarar RF-12 completo): sesión admin de prueba viva (F-02); T-11 en ubicación no conforme (F-01); puerto 8080 fijo (F-07); rate limit transient por IP (F-08); el entorno sigue siendo sandbox local: no hay HTTPS, ni producción, ni OAuth Google real, ni rate distribuido (T-04 y T-06 siguen Pendientes).

Acciones del Reviewer en esta sesión: sólo lectura/HTTP (login de cliente, lectura de servidor, probe `/wp-admin`, contador de sesiones admin), sin reejecutar T-11, sin tocar producto, tests ni `tasks.md`, sin imprimir credenciales.

## Ronda 2 — 2026-12-12 (Reviewer, sandbox local)

Ejecución única de cada prueba en esta ronda, sin reintentos ni 401 repetidos. Entorno: WordPress `localhost:8080`, Next dev `localhost:3010`. Clasificación: **sandbox local** (no producción, no HTTPS, no OAuth Google real).

Ejecuciones:
- `node wordpress/tests/customer-admin-separation-native.mjs` → `{"result":"passed","checks":7,"passed":7,"cleanup":1}`, exit 0. Escribe `.local/qa/customer-access/t11-result.json` (resultado JSON de cada check: status, pass, location; sin cookies ni tokens; verificado por búsqueda de patrones de secreto, sin coincidencias).
- `KROMA_TEST_BASE=http://localhost:3010 node apps/storefront/tests/customer-access-live.mjs` → `{"result":"passed","checks":8}`, exit 0. Incluye 401 de sdd-admin, sdd-shop-manager y sdd-editor en `/api/auth/login`, cada uno una sola vez en esta ronda.

Comprobaciones de solo lectura de esta ronda:
- F-01: `wordpress/tests/customer-admin-separation-native.mjs` existe; `.local/qa/customer-access/t11-native-login.mjs` no existe.
- F-03 (código): T11-2 ahora deriva `pass` de una aserción real (`nativeDoesNotCreateCustomer`), no de un valor fijo. T11-7 es una aserción real: obtiene el nonce del panel, cierra la sesión nativa con 302 y comprueba que la misma cookie pasa de 200 a 302 en `/wp-admin` (`afterStatus=302`). La limpieza BFF (C-1) queda separada de los criterios, con status 200.
- F-05: la cabecera de `customer-access-live.mjs` ya dice «Ejecución en vivo: requiere Docker activo» y documenta `localhost` frente a `127.0.0.1`. Coherente con la ejecución.
- F-06: `result.json` conserva `date` (2026-12-08, origen del script) y añade `incrementDate=2026-12-08` y `runAt=2026-12-12T…`. Aceptable: la fecha de ejecución queda explícita.
- F-02: lectura de sesiones de WordPress: al inicio de esta ronda `sdd-admin total=0 not_expired=0`, `sdd-shop-manager`, `sdd-editor` y `sdd-customer` también `total=0`. Tras la prueba nativa, `sdd-admin total=0 not_expired=0`. La sesión viva de la ronda 1 ya no existía al empezar esta ronda (cerrada entre rondas, no por esta prueba; origen no documentado). No hay sesiones de otros usuarios `sdd-*` que reportar. Esta ronda no prueba que la prueba nativa cierre sesiones previas, sólo que la suya queda cerrada.

Lo que T11-7 no prueba (límite declarado): la revocación se comprueba por el comportamiento de la misma cookie (200 → 302). No se consulta el token de sesión por su hash dentro de WordPress; el contador de sesiones = 0 tras la prueba respalda la revocación server-side, pero no es una aserción automatizada del script.

Lo que T11-4 no prueba (límite ya conocido): que WordPress ignore internamente `kroma_customer`. Sólo prueba que una cookie falsa no bloquea ni se emite en `/wp-admin`.

### Veredictos Ronda 2

| ID | RF | Veredicto | Evidencia |
| --- | --- | --- | --- |
| T-10 | RF-12 | **Verificada** (sandbox local) | Ronda 1 (comprobaciones propias de bearer y 302) más esta ronda: 8/8 checks, exit 0. Sin 401 repetidos. |
| T-11 | RF-12 | **Verificada** (sandbox local) | Ronda 2: script en `wordpress/tests/` (ubicación del criterio), 7/7 aserciones, exit 0; login nativo 302 a `/wp-admin/`; `/wp-admin` 200 con sesión nativa; cliente activo no bloquea (200) ni habilita (302 sin cookie nativa); logout server-side comprobado (200 → 302); sesión admin cerrada (0). Limitación de T11-4 declarada. |
| RF-11 | RF-11 | Verificada (T-08, T-09) | Sin cambios respecto de la ronda 1. |

### Hallazgos de la ronda 1: estado

- F-01 (Media, ubicación de T-11): **Cerrado**. Script en `wordpress/tests/customer-admin-separation-native.mjs`; `t11-native-login.mjs` eliminado.
- F-02 (Media, sesión admin viva): **Cerrado**. 0 sesiones de `sdd-admin` al inicio de la ronda y tras la prueba; sin sesiones de otros `sdd-*`. El cierre de la sesión de la ronda 1 ocurrió entre rondas sin que el Reviewer lo ejecutara; no se usó el comando de limpieza manual.
- F-03 (Baja, aserciones T11): **Cerrado**, con límite declarado: T11-4 sólo prueba no-bloqueo (ver arriba).
- F-04 (Baja, redacción de T-10): **Abierto** para el Coordinator. `tasks.md` sigue diciendo «usuario customer» en la respuesta; la respuesta sólo trae `{id,name}`. Aclarar redacción; no requiere código.
- F-05 (Baja, comentario obsoleto): **Cerrado**.
- F-06 (Baja, fecha en `result.json`): **Cerrado**.
- F-07 (Baja, puerto 8080 fijo): **Abierto** (riesgo de mantenimiento; no bloquea).
- F-08 (Info, rate limit WP por IP): **Abierto** como riesgo: cada ronda consume intentos de login de cliente (límite 20/15 min). La prueba nativa consume 1 intento BFF; no se observó 429.
- F-09 (Info, origen `localhost`): **Cerrado**: documentado en la cabecera del test.

### Estados recomendados para tasks.md (no editado por el Reviewer)

- T-10: **Verificada**, con la evidencia de esta ronda y la ronda 1. Antes de cambiar la redacción del criterio, sustituir «devuelve usuario customer» por «devuelve id/name y el usuario de WordPress tiene rol customer sin capacidades» (F-04).
- T-11: **Verificada** (sandbox local), con el límite de T11-4 anotado en el criterio o en testing.md.
- T-04: **Pendiente**. Rate distribuido, HTTPS y despliegue no evaluados; sin cambios.
- T-06: **Pendiente**. Requiere credenciales y consentimiento de Google; sin acceso real OAuth.
- RF-11 (T-08, T-09): Verificada.

### Riesgos residuales

- Sandbox local: sin HTTPS, sin producción, sin OAuth Google real, sin rate limit distribuido (T-04, T-06).
- T11-4 no prueba lectura interna de `kroma_customer` por WordPress; T11-7 no consulta el hash del token, sólo el comportamiento y el contador de sesiones.
- Puerto 8080 fijo en `customer-admin-separation-native.mjs` y en `customer-access-live.mjs` (F-07).
- Rate limit de login de cliente por IP (20/15 min): ejecuciones repetidas pueden dar 429 (F-08).
- `result.json` y `t11-result.json` están en `.local/` (no versionado): la evidencia reproducible es el script, no el JSON.

## Cierre T-05 y pulido — 2026-12-12 (Reviewer)

Sesión nueva e independiente. No re-ejecuté `google-bridge-live.mjs` (cada run tarda ~180–205 s; la evidencia run2/run3/run4 ya existía) ni hice nuevos logins. Clasificación de todo lo contrastado: **sandbox local con identidades sintéticas** (WordPress `localhost:8080`, Next de desarrollo). No es OAuth Google real, no es HTTPS y no es producción. Sin credenciales en esta revisión.

### Veredictos

| ID | RF | Veredicto | Alcance del veredicto |
| --- | --- | --- | --- |
| T-05 | RF-07, RF-08, RF-09 (puente/política) | **Aprobada — recomendada Verificada** | Sólo alcance local: política de claims/estado/PKCE en código y puente firmado contra WordPress con identidades sintéticas (run2, run3, run4). No cierra RF-07 en vivo (T-06) ni la parte de checkout de RF-09 (T-07). |
| T-12 (propuesta) | RF-01 (presentación de `/ingresar` y `/mi-cuenta`) | **Aprobada — recomendada Verificada al crearla** | Pulido visual: CTA con patrón `figma-action` existente y enlaces en lista con objetivo táctil de 44 px, en capturas de escritorio y móvil. Sin cambio de lógica de login/logout. |

No hay hallazgos bloqueantes para ninguno de los dos. Los hallazgos de abajo son Baja/Info, mayoritariamente documentales o de cobertura fina del script.

### T-05: contraste RF-07/RF-08/RF-09 contra la evidencia

Evidencia contrastada: `google-policy.test.ts` (re-ejecutado por este Reviewer dentro de `npm test`, ver abajo), `google-bridge-live.mjs` run2/run3/run4 (`run-log.txt`: exit 0 en 197 s, 203 s y 181 s; `run4-output.txt`: línea PASS de 11 comprobaciones, leída con codificación Unicode; `bridge-result.json`: 11 checks, `passed`, OAuth real pendiente), `evidence.json` y lectura estática de `google-policy.ts`, las rutas BFF de Google y `kroma-auth.php`. El Coordinator ya comprobó en solo lectura que tras run4 no queda ningún usuario sintético `google_*` (sólo los cuatro `sdd-*` de fixture) y que quedan opciones `kroma_google_nonce_*` pendientes de cron.

| Criterio | Evidencia | Resultado y límite |
| --- | --- | --- |
| state único, ligado al navegador, de un solo uso y con caducidad | `google-policy.test.ts` «OAuth attempt requires browser binding, expires, and is single-use» (binding ajeno → null, consumo anterior al intercambio, expirado → null) sobre `OAuthAttempts` (`google-policy.ts:16-21`) | Cubierto en local. El almacén es un `Map` en proceso: reinicio o multi-réplica lo pierden/en parte (riesgo residual ya conocido; producción sigue bloqueada por T-04/T-06). |
| PKCE S256 | Estático: `api/auth/google/start/route.ts:12-14` usa `generateCodeVerifierAsync()` de la biblioteca oficial y `CodeChallengeMethod.S256`; el callback intercambia con el verifier guardado (`callback/route.ts:17`) | **Parcial en local**: el challenge S256 en sí no está asertado en tests unitarios (se apoya en la biblioteca) y el intercambio código→token no se ejecutó. El intercambio real corresponde a T-06 (ver F-T05-4). |
| nonce, emisor, expiración, email verificado, subject | `googleIdentity` (`google-policy.ts:5`) exige iss conocido, sub no vacío, `email_verified === true`, `exp` futura y nonce con igualdad en tiempo constante; el test rechaza cada alteración (`email_verified:false`, otro nonce, `exp` pasada, iss ajeno, sub vacío) | Cubierto en local (política, no tokens de Google). |
| firma JWT y audiencia | Test con claves RSA locales: JWT firmado válido aceptado por `verifySignedJwtWithCertsAsync`; firma fabricada rechazada y audiencia distinta rechazada. Estático adicional: `callback/route.ts:19` verifica con audiencia = `clientId` configurado | Cubierto con claves locales. No son certificados ni tokens emitidos por Google (T-06). |
| sin configuración, no aparenta habilitado | Captura de `/ingresar`: sin credenciales muestra el texto «El ingreso con Google estará disponible cuando se complete su configuración» y ningún botón; estático: el botón sólo se renderiza si `googleConfig()` (`ingresar/page.tsx:15`) | Cubierto localmente. |
| alta como customer (rol exacto, sin capacidades administrativas) | Puente run3/run4: `customer_only=true` (`google-bridge-live.mjs:35` exige `roles === ["customer"]` y ausencia de `edit_posts`/`manage_woocommerce`/`manage_options`); estático: el alta inserta con `'role' => 'customer'` y contraseña aleatoria (`kroma-auth.php:49`) | Cubierto en sandbox con identidad sintética. |
| email ocupado, sin auto-link (customer y admin) | Puente: colisión con email ya existente y `sub` distinto → 409 (`google-bridge-live.mjs:39`) y email del administrador de fixture con `sub` nuevo → 409 (`:40`); estático: `email_exists()` → 409 antes de crear y nunca vincula (`kroma-auth.php:48`), y un usuario Google previo exige rol customer y meta de subject coincidente o 409 (`:45`) | Cubierto en lo sustancial. Matiz de etiqueta en F-T05-1. |
| sin firma → rechazo | Puente: llamada sin cabeceras de firma → 403 (`:28`); estático: HMAC y formatos validados en el `permission_callback` (`kroma-auth.php:31`) | Cubierto. |
| cuerpo manipulado con firma de otro cuerpo → rechazo | Puente: firma válida para el cuerpo original y cuerpo sustituido → 403 (`:30`), añadido en esta sesión | Cubierto. |
| timestamp vencido → rechazo | Puente: timestamp de 2001 firmado correctamente → 403 (`:41`); estático: ventana ±120 s (`kroma-auth.php:31`) | Cubierto. |
| replay del mismo nonce → rechazo | Puente: reenvío de la petición firmada idéntica → 409 (`:36`); estático: `add_option` atómico por nonce + limpieza programada a +300 s (`kroma-auth.php:32-34`) | Cubierto dentro de la ventana de 120 s (tras ella el replay caería por timestamp igualmente). |
| misma identidad → mismo usuario / misma sesión opaca | Puente: segunda llamada firmada para la misma identidad → 200 y `/session` devuelve el mismo `id` (`:37-38`); el usuario se deriva deterministamente de `iss|sub` (`kroma-auth.php:41-43`) | Cubierto en sandbox. |
| DELETE de sesión → sesión revocada (401) | Puente: DELETE y GET posterior → 401 (`:42-43`); estático: DELETE borra el transient (`kroma-auth.php:76`) y la sesión exige rol customer sin capacidades (`:22`) | Cubierto por el 401 posterior. El status del DELETE no se aserta (F-T05-2). |

Huecos que quedan **fuera** de T-05 y no se dan por aprobados:

- Flujo BFF real `/api/auth/google/callback` → puente: existe y se leyó estáticamente (`callback/route.ts`: origen exacto, `state` consumido antes del intercambio, `verifyIdToken` con audiencia, `googleIdentity`, llamada firmada al puente, cookie `kroma_customer` HttpOnly/SameSiteStrict y limpieza de la cookie de enlace). No se ejecutó porque el puente de pruebas llama a WordPress directamente y el intercambio exige Google real: **T-06**.
- OAuth real de Google (inicio, consentimiento, callback, cancelación): sin credenciales ni consentimiento: **T-06 / RF-10 Pendiente**.
- «Checkout obtiene la identidad sólo del servidor» (segunda mitad de RF-09): no ejecutado en esta unidad; el pedido con bearer validado pertenece a **T-07 (En curso)**. Por tanto RF-09 no queda globalmente cerrada con T-05.

### Pulido visual (T-12 propuesta): revisión de capturas

Capturas `.local/qa/customer-access/polish-2026-12-12/` revisadas visualmente, más `mi-cuenta-auth-390-logout-focus.png`:

- `mi-cuenta-auth-1440.png`: «Hola, sdd-customer»; los enlaces «Explorar productos» y «Continuar la compra» aparecen como lista separada con subrayado, sin tocar el botón; el CTA «Cerrar sesión» usa el fondo sesgado del patrón existente. Sin desborde ni solapes.
- `mi-cuenta-auth-390.png`: misma estructura a ancho completo; logo, buscador, navegación y enlaces caben sin desborde horizontal evidente.
- `ingresar-1440.png` e `ingresar-390.png`: formulario con CTA «Ingresar» del mismo patrón; enlaces «Continuar como invitado» y «Seguir explorando productos» separados en lista; el aviso de Google sin configurar es visible y no hay botón de Google. A 390 px los campos y el título caben sin desborde.
- `mi-cuenta-auth-390-logout-focus.png`: el botón de logout con foco muestra un contorno rectangular visible alrededor de la forma sesgada, sin recorte. El contorno no sigue el sesgo, pero el foco es claramente perceptible (Info, no defecto).
- Base CSS contrastada: `.customer-links a` con `min-height:44px` y separación de lista (`customer.css:15-18`), CTA con `min-height:63px` y la misma imagen `figma-action` que ya usa el botón de detalle de producto (`customer-access.tsx:21` frente a `product-detail.tsx:22`).

Sin defecto visible atribuible al pulido. La navegación apretada a 390 px es preexistente y ajena a este cambio.

### Comprobaciones propias de esta sesión (reproducibles, sin nuevos logins)

- `grep -n "wp-admin|wp-login" apps/storefront/src` → **0 coincidencias** (RF-11 se mantiene tras el pulido).
- `npm run typecheck --prefix apps/storefront` → **exit 0** (`tsc --noEmit`).
- `npm test --prefix apps/storefront` → **exit 0, 24/24**, incluidos los cuatro tests de Google (claims, nonce/expiración/emisor, binding/state de un solo uso, firma RSA local y audiencia).
- `customer-access.tsx` (lectura del código actual): el flujo sigue obteniendo el CSRF de `/api/auth/csrf` (`:8`), posteando a `/api/auth/login|logout` con ese token y `returnTo` fijo `/mi-cuenta` (`:13`), aceptando sólo el destino `/mi-cuenta` y cayendo a `/ingresar` en cualquier otro caso (`:16`), con el botón deshabilitado sin CSRF (`:21`). El único añadido visual es la clase `figma-action customer-cta` con su imagen y span en la línea 21. Límite: el repositorio no tiene commits, así que no existe diff reproducible; la conclusión «sólo cambió la clase del botón» se apoya en la lectura del código actual y en lo reportado por el Implementer, no en un diff.

### Hallazgos

- **F-T05-1 · Baja · RF-08 · `evidence.json` frente a `google-bridge-live.mjs:39`.** La evidencia etiqueta el caso de colisión como «email ocupado por cuenta customer no Google», pero el script versionado reutiliza el email del propio usuario Google sintético recién creado con otro `sub`, y la comprobación de meta de subject (`subject_meta_on_non_google_login=0`) no queda impresa en la salida retenida. Impacto: bajo, porque el caso del administrador sí prueba la rama `email_exists` (`kroma-auth.php:48`) — idéntica para cualquier cuenta preexistente — y el plugin nunca vincula por email. Recomendación al Coordinator: corregir la etiqueta o pedir aserción de meta en una próxima ejecución; no bloquea T-05.
- **F-T05-2 · Baja · RF-09 · `google-bridge-live.mjs:42`.** El status de la respuesta DELETE no se aserta; la revocación se prueba por el 401 del GET siguiente (`:43`), que es la consecuencia observable relevante. Sin impacto funcional. Recomendación: asertar el 200 del DELETE en el futuro.
- **F-T05-3 · Baja (documental) · RF-08/RF-09 · `.local/qa/google-bridge/evidence.json`.** Su `generatedAt` (10:00:34) es anterior a run4 y su `residualState` quedó obsoleto (1 usuario sintético y 13 opciones nonce) tras la limpieza y run4 documentados en `run-log.txt:12-14` y comprobados por el Coordinator (0 usuarios sintéticos; 17 opciones nonce pendientes). Los casos y conteos no se ven afectados. Recomendación: anotar o regenerar `residualState` para que la evidencia no se contradiga.
- **F-T05-4 · Info · RF-07 · PKCE sin aserción propia.** La derivación S256 del challenge no tiene test unitario; se usa la biblioteca oficial y el intercambio real queda para T-06. No es defecto de T-05 si T-06 lo verifica en vivo; no dar el intercambio por probado.
- **F-T05-5 · Info · RF-09 · opciones nonce pendientes de cron.** El plugin programa el borrado a +300 s (`kroma-auth.php:34-15`), pero su borrado efectivo no se observó completado en la evidencia (el Coordinator contó 17 opciones `kroma_google_nonce_*` pendientes). Riesgo menor en sandbox (el cron de WP se dispara con peticiones); vigilar que no se acumulen. La limpieza de usuarios sintéticos sí está comprobada.
- **F-T12-1 · Info · pulido · `mi-cuenta-auth-390-logout-focus.png`.** El anillo de foco es rectangular sobre el botón sesgado; es visible y suficiente. Sin acción requerida.

### Riesgos residuales (no bloquean T-05 local ni el pulido)

- Sandbox local sintético: sin OAuth real de Google (T-06), sin HTTPS ni despliegue (T-04), sin rate distribuido.
- El puente se probó directo contra WordPress, no a través del BFF Next; el callback BFF y el alta real quedan para T-06.
- La identidad del checkout desde el servidor (RF-09, segunda parte) sigue en T-07 En curso: no declarar RF-09 cerrada ni la compra autenticada verificada por esta revisión.
- `OAuthAttempts` en memoria: reinicios y múltiples réplicas pierden intentos en curso; válido sólo para el POC local.
- La evidencia numérica vive en `.local/qa/` (no versionada); lo reproducible desde el repo es el script `google-bridge-live.mjs` y los tests, sin re-ejecutarlos en esta sesión.

### Estado recomendado para `tasks.md` (no editado por el Reviewer)

- **T-05 → Verificada**, con el alcance explícito «política + puente local/sintético (sandbox)». Aclarar en el criterio que verificará en vivo el callback/PKCE real (T-06) y la identidad de checkout sólo del servidor (T-07).
- **Crear T-12 (pulido) → Verificada**, con criterio del tipo: «`/ingresar` y `/mi-cuenta` usan el CTA `figma-action` existente y enlaces en lista con objetivo ≥44 px, sin cambio de lógica CSRF/origen/login/logout; capturas 1440/390 y foco visible; grep `wp-admin|wp-login` en `src` = 0; typecheck y tests en verde». RF sugerido: RF-01.
- **T-06 → Pendiente** (sin cambios), **T-07 → En curso** (sin cambios por esta revisión), **T-04 → Pendiente** (sin cambios).

## Cierre del Coordinator — 2026-12-12

Veredictos adoptados en `tasks.md` (con evidencia en `testing.md`): T-10 y T-11 **Verificadas (sandbox local)**; T-05 **Verificada (sandbox local)** con alcance de política + puente sintético; T-12 (pulido) **Verificada localmente**; T-04 y T-06 **Pendientes**; T-07 **En curso**. RF-11 y RF-12 quedan verificadas en sandbox local; RF-07/RF-08/RF-09 sólo en su alcance local — RF-09 no está cerrada en su mitad de checkout (T-07) y RF-07/RF-10 en vivo esperan credenciales y consentimiento de Google (T-06).

Hallazgos: F-04 cerrado (criterio de T-10 reformulado; `{id,name}` en la respuesta, rol en servidor). Siguen abiertos y no bloqueantes: F-07 (puerto 8080 fijo en scripts de prueba), F-08 (rate por IP 20/15 min), F-T05-1/F-T05-2 (etiqueta y status DELETE en el script de puente), F-T05-3 (`evidence.json` anterior a run4; prevalece `run-log.txt`), F-T05-4 (PKCE real → T-06) y F-T05-5 (nonces de puente pendientes de cron; 17 contadas, sin acumulación observada más allá del sandbox).

Limitación de delegación: una sesión del Implementer terminó por límite de uso del proveedor (5 h) después de ejecutar la limpieza T-05 y run4. El Coordinator inspeccionó el estado (`run-log.txt`, `wp user list`: sólo los 4 `sdd-*`) antes de aceptar el resultado, sin repetir la escritura y sin cambiar de modelo/proveedor. El Reviewer alterno contrastó T-05/T-12 en sesión independiente.

Entorno: sandbox local (WordPress 8080, Next dev 3010). Next sigue en `127.0.0.1:3010` (PID 21772, conservado como en notas previas; detener con `Stop-Process -Id 21772 -Force`). Nada de esto acredita producción, HTTPS, despliegue ni cobros: T-04 sigue pendiente.
