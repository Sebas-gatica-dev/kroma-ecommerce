<?php
/** Plugin Name: KROMA hosted cart handoff (POC) */
namespace Kroma\Checkout;
defined('ABSPATH') || exit;

function fail(string $message, int $status = 400): void {
    wp_die(esc_html($message), 'KROMA · carrito', ['response' => $status]);
}

function items(string $raw): array {
    if (strlen($raw) > 4096) { fail('Carrito demasiado grande.', 413); }
    $items = json_decode($raw, true);
    if (!is_array($items) || !array_is_list($items) || count($items) < 1 || count($items) > 20) { fail('Se requieren entre 1 y 20 productos.'); }
    $seen = [];
    foreach ($items as $item) {
        if (!is_array($item) || count($item) !== 2 || !isset($item['product_id'], $item['quantity']) || !is_int($item['product_id']) || !is_int($item['quantity']) || $item['quantity'] < 1 || $item['quantity'] > 10 || isset($seen[$item['product_id']])) { fail('IDs únicos y cantidades enteras de 1 a 10 requeridos.'); }
        $product = wc_get_product($item['product_id']);
        if (!$product || !$product->is_type('simple') || $product->get_status() !== 'publish' || post_password_required($product->get_id()) || !$product->is_visible() || !$product->is_purchasable() || !$product->is_in_stock() || !$product->has_enough_stock($item['quantity']) || ($product->is_sold_individually() && $item['quantity'] !== 1)) { fail('Producto no disponible o cantidad sin stock.', 409); }
        $seen[$item['product_id']] = true;
    }
    return $items;
}

add_action('template_redirect', static function (): void {
    if (!isset($_GET['kroma-checkout']) || $_GET['kroma-checkout'] !== '1') { return; }
    if (wp_get_environment_type() !== 'local') { fail('Prueba de carrito disponible solo en desarrollo local.', 404); }
    if (!function_exists('WC') || !WC()->session || !WC()->cart) { fail('Carrito temporalmente no disponible.', 503); }
    nocache_headers();
    header("Content-Security-Policy: default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    header('Referrer-Policy: no-referrer');
    header('X-Content-Type-Options: nosniff');
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if (!in_array($method, ['GET', 'POST'], true)) { fail('Método no permitido.', 405); }
    $done = false;
    if ($method === 'POST') {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $url = wp_parse_url(home_url());
        $expected = $url['scheme'] . '://' . $url['host'] . (isset($url['port']) ? ':' . $url['port'] : '');
        if ($origin !== $expected) { fail('Origen de confirmación no permitido.', 403); }
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192) { fail('Solicitud demasiado grande.', 413); }
        $token = isset($_POST['token']) && is_string($_POST['token']) ? wp_unslash($_POST['token']) : '';
        $pending = WC()->session->get('kroma_handoff');
        if (!$pending || !is_array($pending) || !hash_equals($pending['token'], $token) || $pending['expires'] < time()) { fail('Confirmación expirada. Volvé a abrir el carrito.', 403); }
        if (!$pending['done']) {
            // Revalidate on confirmation: a GET quote never authorizes an old price or stock.
            $selection = items($pending['items']);
            $previous = WC()->cart->get_cart();
            // Keep existing coupons and customer data; replace only product lines, explicitly confirmed below.
            WC()->cart->set_cart_contents([]);
            foreach ($selection as $item) {
                if (!WC()->cart->add_to_cart($item['product_id'], $item['quantity'])) {
                    WC()->cart->set_cart_contents($previous);
                    WC()->cart->calculate_totals();
                    WC()->cart->set_session();
                    fail('No se pudo preparar el carrito. El anterior se conservó.', 409);
                }
            }
            WC()->cart->calculate_totals();
            WC()->cart->set_session();
            $pending['done'] = true;
            WC()->session->set('kroma_handoff', $pending);
            WC()->session->save_data();
        }
        $done = true;
    } else {
        if (!isset($_GET['items']) || !is_string($_GET['items'])) { fail('Falta la selección de productos.'); }
        $raw = wp_unslash($_GET['items']);
        $selection = items($raw);
        WC()->session->set_customer_session_cookie(true);
        $pending = ['token' => bin2hex(random_bytes(32)), 'items' => wp_json_encode($selection), 'expires' => time() + 900, 'done' => false];
        WC()->session->set('kroma_handoff', $pending);
        WC()->session->save_data();
    }
    status_header(200);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="es"><meta charset="utf-8"><title>KROMA · Confirmar carrito</title><main><h1>Confirmar carrito</h1>';
    if ($done) {
        echo '<p>Carrito preparado. Todavía no se creó un pedido ni se realizó un cobro.</p><p><a href="' . esc_url(add_query_arg('kroma-shipping', '1', home_url('/'))) . '">Calcular envío</a></p><a href="' . esc_url(wc_get_checkout_url()) . '">Continuar al checkout</a>';
    } else {
        echo '<p>Esta selección reemplazará los productos de tu carrito actual. WooCommerce vuelve a calcular los importes al confirmar. Los impuestos y el envío se determinan en checkout.</p><ul>';
        foreach ($selection as $item) {
            $product = wc_get_product($item['product_id']);
            echo '<li>' . esc_html($product->get_name()) . ' × ' . (int) $item['quantity'] . ' · ' . wp_kses_post(wc_price(wc_get_price_to_display($product, ['qty' => $item['quantity']]))) . '</li>';
        }
        echo '</ul><form method="post" action="' . esc_url(add_query_arg('kroma-checkout', '1', home_url('/'))) . '"><input type="hidden" name="token" value="' . esc_attr($pending['token']) . '"><button type="submit">Reemplazar carrito y continuar</button></form>';
    }
    echo '</main></html>';
    exit;
}, 1);
