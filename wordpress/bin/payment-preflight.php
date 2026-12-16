<?php
/** Read-only readiness report, never prints credentials or creates a payment. */
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local') { throw new RuntimeException('Solo local.'); }
require_once ABSPATH . 'wp-admin/includes/plugin.php';
$plugin = 'woocommerce-mercadopago/woocommerce-mercadopago.php';
$path = WP_PLUGIN_DIR . '/' . $plugin;
$data = file_exists($path) ? get_plugin_data($path, false, false) : [];
$report = [
    'environment' => wp_get_environment_type(), 'wordpress' => get_bloginfo('version'), 'woocommerce' => WC_VERSION,
    'php' => PHP_VERSION, 'currency' => get_woocommerce_currency(), 'https' => str_starts_with(home_url(), 'https://'),
    'mercadoPago' => ['installed' => file_exists($path), 'version' => $data['Version'] ?? null, 'active' => is_plugin_active($plugin)],
    'units' => ['weight' => get_option('woocommerce_weight_unit'), 'dimensions' => get_option('woocommerce_dimension_unit')],
    'originPostcode' => get_option('woocommerce_store_postcode'),
    'paymentsExecuted' => false,
    'pending' => ['cuenta vendedora/compradora de prueba', 'configuración del plugin y modalidad', 'HTTPS y notificaciones accesibles', 'matriz de medios/cuotas/estados y conciliación', 'Correo Argentino: origen, cuenta y paquete real'],
];
file_put_contents('/opt/kroma/local/payment-preflight.json', wp_json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
WP_CLI::success('Preflight guardado sin credenciales; no se creó pedido ni pago.');
