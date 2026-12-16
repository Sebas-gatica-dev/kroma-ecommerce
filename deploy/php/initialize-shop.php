<?php
if (!defined('WP_CLI') || !WP_CLI || !in_array(wp_get_environment_type(), ['staging', 'production'], true)) {
    throw new RuntimeException('Configuración limitada a WP-CLI staging/production.');
}
if (!file_exists('/opt/kroma/state/new-install')) {
    WP_CLI::success('Ajustes y páginas de la instalación existente conservados.');
    return;
}
if (!class_exists('WC_Install')) { WP_CLI::error('WooCommerce activo es necesario para crear sus páginas.'); }
$settings = json_decode(file_get_contents('/opt/kroma/state/bootstrap.json'), true, 512, JSON_THROW_ON_ERROR);
update_option('woocommerce_currency', $settings['currency']);
update_option('woocommerce_default_country', 'AR');
update_option('permalink_structure', '/%postname%/');
WC_Install::create_pages();
$catalog = $settings['catalog'];
if (!get_user_by('login', $catalog['login'])) {
    $result = wp_insert_user(['user_login' => $catalog['login'], 'user_pass' => $catalog['password'], 'role' => 'shop_manager', 'display_name' => 'Operador de catálogo KROMA']);
    if (is_wp_error($result)) { WP_CLI::error('No se pudo crear el operador de catálogo.'); }
}
if ('staging' === wp_get_environment_type()) {
    update_option('blog_public', '0');
    update_option('woocommerce_coming_soon', 'no');
}
update_option('_kroma_deployment_managed', true);
flush_rewrite_rules();
unlink('/opt/kroma/state/new-install');
WP_CLI::success('Tienda nueva preparada con páginas Woo, sin catálogo sintético ni medios de pago configurados.');
