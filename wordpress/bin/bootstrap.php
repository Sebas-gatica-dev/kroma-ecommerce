<?php
/** Bootstrap local: ningún secreto pasa por argumentos o salida. */
if (!defined('WP_INSTALLING')) { define('WP_INSTALLING', true); }
require_once '/var/www/html/wp-load.php';
$path = '/opt/kroma/local/credentials.json';
$credentials = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
if (wp_get_environment_type() !== 'local') { WP_CLI::error('El bootstrap solo admite WP_ENVIRONMENT_TYPE=local.'); }
if (!is_blog_installed()) {
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $admin = $credentials['users']['admin'];
    $installed = wp_install('KROMA local', $admin['login'], 'sdd-admin@kroma.local', true, '', $admin['password']);
    if (is_wp_error($installed)) { WP_CLI::error('No se pudo instalar WordPress.'); }
    WP_CLI::success('WordPress instalado con la credencial local generada.');
} else {
    WP_CLI::success('WordPress ya instalado; datos y contraseñas conservados.');
}
