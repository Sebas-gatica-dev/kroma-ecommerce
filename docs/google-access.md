# Cuenta opcional con Google

El comprador puede continuar como invitado en `/checkout`; iniciar sesión es opcional. `/ingresar` conserva el ingreso local de clientes y ofrece Google sólo cuando hay configuración completa. La cuenta se crea en WooCommerce como `customer`, identificada por el `iss/sub` validado de Google. El email no vincula automáticamente una cuenta existente: se debe ingresar con su método original; no existe aún un flujo de vinculación adicional.

## Configuración privada local

1. En Google Cloud crear un proyecto, configurar consentimiento y un cliente OAuth **Aplicación web**. Autorizar exactamente `http://localhost:3010/api/auth/google/callback`; usar ese mismo host al navegar. No usar comodines. En modo de pruebas, agregar usuarios de prueba permitidos por el proyecto.
2. Guardar `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REDIRECT_URI` en `apps/storefront/.env.local`, nunca en variables `NEXT_PUBLIC_` ni chats. No se usa una cuenta de servicio ni claves de Firebase.
3. Configurar un secreto aleatorio de 32 bytes hex en `KROMA_GOOGLE_BRIDGE_SECRET` del servidor Next y la opción privada WordPress `kroma_google_bridge_secret` (autoload=false). No es la contraseña del cliente. La prueba local `node apps/storefront/tests/google-bridge-live.mjs` prepara este secreto para los fixtures y no crea credenciales Google.
4. Reiniciar/recargar el servidor local y comprobar autorización, cancelación, callback y logout con un usuario permitido. No se consideran probados por existir el código o pruebas con identidades sintéticas.

[Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect), [biblioteca oficial Node](https://docs.cloud.google.com/nodejs/docs/reference/google-auth-library/latest).

## Contrato de seguridad

Código de autorización con PKCE S256, estado y nonce aleatorios. La transacción expira a diez minutos y se consume en el servidor antes del intercambio del código. Cookie de enlace HttpOnly/SameSite=Lax para el retorno desde Google; la cookie de sesión cliente permanece HttpOnly/SameSite=Strict, con expiración de ocho horas. Los tokens de acceso de Google no se guardan en el navegador ni se persisten.

La biblioteca oficial valida la firma del ID token y audiencia; además se verifican emisor, expiración, nonce, subject y email verificado. El BFF firma el cuerpo de identidad hacia WordPress con HMAC, tiempo y nonce. WordPress acepta el nonce una sola vez con inserción atómica y rechaza cuerpos modificados, vencidos y llamadas sin prueba. Nunca se acepta un `customer_id` del navegador. `currentCustomerToken()` es sólo servidor: el checkout lo transmite a WordPress para que valide la sesión y asigne la identidad al pedido.

Restricción vigente: Google y el puente sólo funcionan en desarrollo local. El almacén de intentos OAuth está en memoria del proceso Next: un reinicio invalida intentos; no acredita despliegue con varias réplicas. Producción requiere HTTPS, almacén compartido de transacciones, configuración de dominio/callback y revisión de rate limiting. No hay SSO de cookies con las páginas administrativas o el checkout antiguo alojado; el nuevo checkout usa la identidad validada desde el servidor.

## Evidencia y límites

Pruebas de política y firma con claves locales son pruebas automatizadas, no un login real de Google. El script de puente utiliza identidad sintética firmada por el BFF y un cliente temporal que se elimina al terminar. Las credenciales OAuth del proyecto aún faltan: consentimiento y acceso real de Google están pendientes. Ninguna prueba de identidad acredita pagos, cuotas o notificaciones de Mercado Pago.
