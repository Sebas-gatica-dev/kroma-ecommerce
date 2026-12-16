<?php
if (!defined('WP_CLI') || !WP_CLI || !in_array(wp_get_environment_type(), ['staging', 'production'], true)) {
    throw new RuntimeException('Configuración limitada a WP-CLI staging/production.');
}
require_once ABSPATH . 'wp-admin/includes/plugin.php';
$target = '11.3.1';
$plugin = 'woocommerce/woocommerce.php';
if (!file_exists(WP_PLUGIN_DIR . '/' . $plugin)) {
    WP_CLI::runcommand('plugin install woocommerce --version=' . $target . ' --activate', ['exit_error' => true]);
} else {
    $data = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin, false, false);
    if ($data['Version'] !== $target) {
        WP_CLI::error('WooCommerce existente tiene otra versión. Revisar su migración; no se sobrescribe.');
    }
    if (!is_plugin_active($plugin)) {
        $result = activate_plugin($plugin);
        if (is_wp_error($result)) { WP_CLI::error('No se pudo activar WooCommerce.'); }
    }
}
WP_CLI::success('WooCommerce comprobado sin datos SDD-TEST ni cambios de cuentas existentes.');
