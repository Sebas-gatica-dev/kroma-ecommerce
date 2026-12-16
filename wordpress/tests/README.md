# Pruebas locales de catálogo

Ejecutar desde la raíz después de `wordpress/bin/up.ps1`:

```powershell
& .\wordpress\bin\verify.ps1
# Repetición focalizada después de un cambio en permisos o formularios:
& .\wordpress\bin\verify.ps1 -Only roles
& .\wordpress\bin\verify.ps1 -Only native
# Unión focalizada de permisos y formularios, con sus prerrequisitos:
& .\wordpress\bin\verify.ps1 -Only changed
```

Se requiere el entorno WordPress/WooCommerce real de Docker en `http://localhost:8080`, usuarios sintéticos de `seed.ps1` y Node >=20.20. Los scripts leen credenciales y los IDs registrados exclusivamente de `wordpress/.local/`; no mostrar esos archivos en consola ni adjuntarlos a informes.

`prepare-auth.php` genera application passwords temporales por WP-CLI para los usuarios SDD y tres imágenes sintéticas mediante GD. Node realiza requests HTTP reales: API WooCommerce administrativa, Store API pública y biblioteca multimedia. El escenario nativo inicia sesión con cookies, lee los nonces del editor y envía el formulario WordPress real con precio/alt inválidos, verificando que título, descripción, estado, precio e imágenes anteriores se conserven. La edición masiva nativa está fuera del MVP y se rechaza antes de escribir; también se comprueba ese rechazo con nonce válido.

El operador de catálogo puede crear/publicar productos y subir medios. No puede administrar usuarios, incluidos los clientes mediante `wc/v3/customers`; esto comprueba capacidades efectivas y el endpoint, además del rol persistido. El editor editorial puede editar páginas y subir medios de WordPress, pero no productos. Cliente y visitante no pueden escribir productos ni cargar medios.

La regla de publicación aplica a productos simples: precio decimal no negativo, nombre, descripción, destacada y galería con alt. Se admite un borrador incompleto. Se comprueba que quitar el alt desde REST de un adjunto ya asociado a un producto publicado se rechace antes de cambiar el adjunto. No se atribuye a esta prueba cobertura de todo plugin de terceros, importadores SQL, productos variables ni una implementación de edición masiva.

Los productos efímeros usan SKU único `SDD-TEST-VERIFY-<fecha>` y los medios un título con el mismo prefijo. Sus IDs se registran antes de seguir y solo se eliminan tras comprobar esa identidad. Los fixtures base y cualquier producto UI de otra prueba permanecen intactos. Si una escritura pierde su respuesta, no hay reintento automático: inspeccionar el estado por identidad antes de repetir.

`verify.ps1` revoca las application passwords de esta ejecución al terminar. El informe redactado y el resultado JSON quedan en `wordpress/.local/verify-*.md` y `verify-latest.json`. Son pruebas locales reales del backend; no prueban Next.js, fidelidad visual, revalidación, checkout, Mercado Pago ni producción. Un informe focalizado acredita únicamente los escenarios seleccionados.

Fuentes utilizadas para los hooks: [WooCommerce REST API](https://developer.woocommerce.com/docs/apis/rest-api/), [WC_Data::save](https://github.com/woocommerce/woocommerce/blob/trunk/plugins/woocommerce/includes/abstracts/abstract-wc-data.php), [prefiltro de subida WordPress](https://developer.wordpress.org/reference/hooks/wp_handle_upload_prefilter/) y [comprobación de tipo real](https://developer.wordpress.org/reference/hooks/wp_check_filetype_and_ext/). La implementación se contrasta con el código de la versión instalada, no solo con trunk.
