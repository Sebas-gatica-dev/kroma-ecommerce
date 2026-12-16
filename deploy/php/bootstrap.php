<?php
/** New remote installations only; no local fixtures or credentials are imported. */
if (!defined('WP_INSTALLING')) { define('WP_INSTALLING', true); }
require_once '/var/www/html/wp-load.php';
if (!defined('WP_CLI') || !WP_CLI || !in_array(wp_get_environment_type(), ['staging', 'production'], true)) {
    throw new RuntimeException('Bootstrap limitado a WP-CLI staging/production.');
}
if (is_blog_installed()) {
    WP_CLI::success('Instalación existente conservada; no se sustituyen cuentas ni contraseñas.');
    return;
}
require_once ABSPATH . 'wp-admin/includes/upgrade.php';
$settings = json_decode(file_get_contents('/opt/kroma/state/bootstrap.json'), true, 512, JSON_THROW_ON_ERROR);
$admin = $settings['admin'];
$skip_mail = static function () { return false; };
add_filter('pre_wp_mail', $skip_mail);
$result = wp_install($settings['title'], $admin['login'], $admin['email'], false, '', $admin['password']);
remove_filter('pre_wp_mail', $skip_mail);
if (is_wp_error($result)) { WP_CLI::error('No se pudo instalar WordPress.'); }
file_put_contents('/opt/kroma/state/new-install', 'created-by-kroma-bootstrap');
WP_CLI::success('WordPress creado con credenciales propias del servidor. No se cargaron fixtures.');
