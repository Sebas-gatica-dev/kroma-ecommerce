<?php
/** Plugin Name: KROMA local shipping preflight */
namespace Kroma\Shipping;
defined('ABSPATH') || exit;

add_action('template_redirect', static function (): void {
    if (($_GET['kroma-shipping'] ?? '') !== '1') { return; }
    if (wp_get_environment_type() !== 'local') { wp_die('Disponible solo en local.', '', ['response' => 404]); }
    if (!function_exists('WC') || !WC()->cart || !WC()->session || !WC()->customer) { wp_die('Carrito no disponible.', '', ['response' => 503]); }
    nocache_headers();
    header("Content-Security-Policy: default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    header('Referrer-Policy: no-referrer');
    header('X-Content-Type-Options: nosniff');
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if (!in_array($method, ['GET', 'POST'], true)) { wp_die('Método no permitido.', '', ['response' => 405]); }
    $token = WC()->session->get('kroma_shipping_token');
    if ($method === 'POST') {
        $parts = wp_parse_url(home_url());
        $origin = $parts['scheme'] . '://' . $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
        $received = isset($_POST['token']) && is_string($_POST['token']) ? wp_unslash($_POST['token']) : '';
        if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $origin || !is_array($token) || $token['expires'] < time() || !hash_equals($token['value'], $received)) { wp_die('Confirmación no permitida.', '', ['response' => 403]); }
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 2048) { wp_die('Solicitud demasiado grande.', '', ['response' => 413]); }
        $fields = [];
        foreach (['state', 'city', 'postcode'] as $field) {
            if (!isset($_POST[$field]) || !is_string($_POST[$field]) || strlen($_POST[$field]) > 80) { wp_die('Destino no válido.', '', ['response' => 400]); }
            $fields[$field] = sanitize_text_field(wp_unslash($_POST[$field]));
        }
        if (!isset(WC()->countries->get_states('AR')[$fields['state']]) || $fields['city'] === '' || !preg_match('/^(?:[A-Z]\d{4}[A-Z]{3}|\d{4})$/i', $fields['postcode'])) { wp_die('Provincia, ciudad y código postal argentinos requeridos.', '', ['response' => 400]); }
        if (WC()->cart->is_empty()) { wp_die('Prepará primero el carrito.', '', ['response' => 409]); }
        WC()->customer->set_shipping_country('AR');
        WC()->customer->set_shipping_state($fields['state']);
        WC()->customer->set_shipping_city($fields['city']);
        WC()->customer->set_shipping_postcode(strtoupper($fields['postcode']));
        WC()->customer->set_calculated_shipping(true);
        WC()->customer->save();
        WC()->cart->calculate_shipping();
        WC()->cart->calculate_totals();
        WC()->cart->set_session();
        WC()->session->save_data();
    } else {
        WC()->session->set_customer_session_cookie(true);
        $token = ['value' => bin2hex(random_bytes(32)), 'expires' => time() + 900];
        WC()->session->set('kroma_shipping_token', $token);
        WC()->session->save_data();
    }
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="es"><meta charset="utf-8"><title>KROMA · Envío de prueba</title><main><h1>Calcular envío</h1><p>Entorno local: las tarifas SDD-TEST son sintéticas. No representan una cotización de Correo Argentino ni habilitan ventas.</p>';
    echo '<form method="post" action="' . esc_url(add_query_arg('kroma-shipping', '1', home_url('/'))) . '"><input type="hidden" name="token" value="' . esc_attr($token['value']) . '"><p>País: Argentina</p><label>Provincia <select name="state" required>';
    foreach (WC()->countries->get_states('AR') as $code => $name) { echo '<option value="' . esc_attr($code) . '">' . esc_html($name) . '</option>'; }
    echo '</select></label><label>Ciudad <input name="city" maxlength="80" required></label><label>Código postal <input name="postcode" maxlength="8" required></label><button>Calcular</button></form>';
    if ($method === 'POST') {
        $available = false;
        echo '<section aria-label="Resultado"><h2>Opciones calculadas por WooCommerce</h2><ul>';
        foreach (WC()->shipping()->get_packages() as $package) {
            foreach ($package['rates'] as $rate) { $available = true; echo '<li>' . esc_html($rate->get_label()) . ': ' . wp_kses_post(wc_price($rate->get_cost())) . '</li>'; }
        }
        echo '</ul>';
        if (!$available) { echo '<p>No hay métodos de envío configurados para este destino. No se interpreta como envío gratis.</p>'; }
        echo '</section>';
    }
    echo '<p><a href="' . esc_url(wc_get_checkout_url()) . '">Continuar al checkout WooCommerce</a></p><p>No se creó un pedido ni se realizó un cobro.</p></main></html>';
    exit;
}, 1);
