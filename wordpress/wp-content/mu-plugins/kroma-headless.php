<?php
/** Plugin Name: KROMA local headless checkout */
namespace Kroma\Headless;
defined('ABSPATH') || exit;

function error(string $message, int $status = 400): \WP_Error { return new \WP_Error('kroma_checkout', $message, ['status' => $status]); }
function minor($amount): string { return (string) (int) round((float) $amount * (10 ** wc_get_price_decimals())); }
function address($data) {
    if (!is_array($data)) return error('Completá los datos de envío.');
    $result = [];
    $allowed = ['email', 'first_name', 'last_name', 'address_1', 'city', 'state', 'postcode', 'phone'];
    if (array_diff(array_keys($data), [...$allowed, 'country']) || (isset($data['country']) && $data['country'] !== 'AR')) return error('Datos de envío no válidos.');
    foreach ($allowed as $key) {
        if (!is_string($data[$key] ?? null) || strlen($data[$key]) > 150 || trim($data[$key]) === '') return error('Completá todos los datos de contacto y envío.');
        $result[$key] = sanitize_text_field($data[$key]);
    }
    if (!is_email($result['email']) || !isset(WC()->countries->get_states('AR')[$result['state']]) || !preg_match('/^(?:\d{4}|[a-z]\d{4}[a-z]{3})$/i', $result['postcode'])) return error('Email, provincia o código postal no válido.');
    $result['postcode'] = strtoupper($result['postcode']);
    $result['country'] = 'AR';
    return $result;
}

function calculate(array $items, array $address, string $rate_id = '') {
    if (count($items) < 1 || count($items) > 20) return error('El carrito requiere entre 1 y 20 productos.');
    // Request-scoped WC objects: no browser WordPress cookie or persisted customer address is modified.
    WC()->session = new \WC_Session_Handler();
    WC()->customer = new \WC_Customer(0, true);
    WC()->cart = new \WC_Cart();
    WC()->cart->empty_cart(false);
    WC()->customer->set_shipping_location('AR', $address['state'], $address['postcode'], $address['city']);
    WC()->customer->set_billing_location('AR', $address['state'], $address['postcode'], $address['city']);
    WC()->customer->set_calculated_shipping(true);
    $seen = [];
    foreach ($items as $item) {
        if (!is_array($item) || count($item) !== 2 || !is_int($item['product_id'] ?? null) || !is_int($item['quantity'] ?? null) || $item['quantity'] < 1 || $item['quantity'] > 10 || isset($seen[$item['product_id']])) return error('Productos o cantidades no válidos.');
        $product = wc_get_product($item['product_id']);
        if (!$product || !$product->is_type('simple') || $product->get_status() !== 'publish' || !$product->is_visible() || post_password_required($product->get_id()) || !$product->is_purchasable() || !$product->is_in_stock() || !$product->has_enough_stock($item['quantity']) || ($product->is_sold_individually() && $item['quantity'] !== 1)) return error('Un producto ya no está disponible en esa cantidad.', 409);
        $seen[$item['product_id']] = true;
        if (!WC()->cart->add_to_cart($item['product_id'], $item['quantity'])) return error('No se pudo preparar un producto.', 409);
    }
    WC()->session->set('chosen_shipping_methods', $rate_id ? [$rate_id] : []);
    WC()->cart->calculate_shipping();
    $packages = WC()->shipping()->get_packages();
    if (count($packages) !== 1) return error('Esta versión requiere un único paquete de envío.', 409);
    $rates = [];
    foreach ($packages[0]['rates'] as $id => $rate) $rates[$id] = $rate;
    if ($rate_id && !isset($rates[$rate_id])) return error('El método de envío seleccionado ya no está disponible.', 409);
    if (!$rate_id && $rates) { $rate_id = array_key_first($rates); WC()->session->set('chosen_shipping_methods', [$rate_id]); }
    WC()->cart->calculate_totals();
    return ['rates' => $rates, 'selected' => $rate_id];
}

function order_view(\WC_Order $order): array {
    return ['id' => $order->get_id(), 'status' => $order->get_status(), 'paid' => $order->is_paid(), 'total' => minor($order->get_total()), 'currency' => $order->get_currency(), 'message' => 'Pedido de prueba pendiente. No se realizó ningún cobro.'];
}

add_action('rest_api_init', static function (): void {
    if (wp_get_environment_type() !== 'local') return;
    register_rest_route('kroma-headless/v1', '/session', ['methods' => 'POST', 'permission_callback' => static function (\WP_REST_Request $request) {
        $secret = get_option('kroma_headless_secret', '');
        $time = $request->get_header('x-kroma-time');
        if (!is_string($secret) || strlen($secret) < 32 || !ctype_digit($time) || abs(time() - (int) $time) > 60) return error('Conexión de checkout no autorizada.', 403);
        $signed = $time . "\n" . $request->get_body() . "\n" . $request->get_header('authorization');
        if (!hash_equals(hash_hmac('sha256', $signed, $secret), $request->get_header('x-kroma-signature'))) return error('Conexión de checkout no autorizada.', 403);
        return true;
    }, 'callback' => static function (\WP_REST_Request $request) {
        if (strlen($request->get_body()) > 12000) return error('Solicitud demasiado grande.', 413);
        $data = $request->get_json_params();
        if (!is_array($data) || array_diff(array_keys($data), ['action', 'token', 'items', 'address', 'shippingRate', 'expectedTotal', 'paymentMethod'])) return error('Solicitud no válida.');
        $customer = 0;
        if ($request->get_header('authorization')) {
            $auth = function_exists('Kroma\\Auth\\session') ? \Kroma\Auth\session($request) : false;
            if (!$auth) return error('Tu sesión venció. Volvé a ingresar o continuá como invitado.', 401);
            $customer = $auth['user']->ID;
        }
        $token = $data['token'] ?? '';
        if ($token !== '' && (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/', $token))) return error('Sesión no válida.', 403);
        if ($token === '') $token = bin2hex(random_bytes(32));
        $key = 'kroma_hc_' . hash('sha256', $token);
        $record = get_transient($key);
        $action = $data['action'] ?? '';
        if ($record && $record['customer'] !== $customer && ($action !== 'quote' || !empty($record['order']))) return error('La identidad cambió. Volvé a calcular el checkout.', 409);
        if ($action === 'status') {
            if (!$record) return error('La sesión de compra venció.', 404);
            $order = !empty($record['order']) ? wc_get_order($record['order']) : false;
            return new \WP_REST_Response(['order' => $order ? order_view($order) : null], 200);
        }
        if (!in_array($action, ['quote', 'submit'], true)) return error('Acción no válida.');
        if ($action === 'quote' && !empty($record['order'])) return error('Esta sesión ya tiene un pedido. Consultá su estado antes de comenzar otra compra.', 409);
        if ($action === 'submit' && !$record) return error('Volvé a calcular el checkout antes de confirmar.', 409);
        if ($action === 'submit' && !empty($record['order'])) return new \WP_REST_Response(['order' => order_view(wc_get_order($record['order']))], 200);
        $lock = $key . '_lock';
        if (!add_option($lock, time(), '', false)) return error('La compra se está procesando. Consultá su estado antes de repetir.', 409);
        try {
            // Re-read under the lock: another request may have committed an order while this one waited.
            $record = get_transient($key);
            if ($record && $record['customer'] !== $customer && ($action !== 'quote' || !empty($record['order']))) return error('La identidad cambió. Volvé a calcular el checkout.', 409);
            if ($action === 'quote' && !empty($record['order'])) return error('Esta sesión ya tiene un pedido. Consultá su estado.', 409);
            if ($action === 'submit' && !$record) return error('Volvé a calcular el checkout.', 409);
            if ($action === 'submit' && !empty($record['order'])) return new \WP_REST_Response(['order' => order_view(wc_get_order($record['order']))], 200);
            $address = address($action === 'quote' ? ($data['address'] ?? null) : $record['address']);
            if (is_wp_error($address)) return $address;
            $items = $action === 'quote' ? ($data['items'] ?? []) : $record['items'];
            if (!is_array($items)) return error('Carrito no válido.');
            $shipping = calculate($items, $address, $action === 'quote' ? ($data['shippingRate'] ?? '') : $record['shippingRate']);
            if (is_wp_error($shipping)) return $shipping;
            $total = minor(WC()->cart->get_total('edit'));
            if ($action === 'submit') {
                if (($data['paymentMethod'] ?? '') !== 'kroma_test_pending' || !get_option('kroma_headless_test_orders', false)) return error('No hay un medio de pago habilitado para esta integración.', 409);
                if (!$shipping['selected']) return error('No hay cobertura de envío para este destino.', 409);
                if (!is_string($data['expectedTotal'] ?? null) || $data['expectedTotal'] !== $total || $record['total'] !== $total) return error('El total cambió. Volvé a calcular y revisar la compra.', 409);
                // Recover an order saved before a lost response/transient write. Never create a second order for this session.
                $existing = wc_get_orders(['limit' => 1, 'meta_key' => '_kroma_headless_session', 'meta_value' => $key]);
                if ($existing) {
                    $order = $existing[0];
                    if ($order->get_meta('_kroma_headless_complete') !== 'yes') return error('El pedido requiere revisión antes de continuar. No vuelvas a crear la compra.', 409);
                }
                else {
                    $order = wc_create_order(['customer_id' => $customer, 'created_via' => 'kroma-headless-local']);
                    if (is_wp_error($order)) return error('No pudimos crear el pedido.', 503);
                    $order->update_meta_data('_kroma_headless_session', $key);
                    $order->update_meta_data('_kroma_sdd_fixture', '003-headless');
                    $order->save();
                    foreach (WC()->cart->get_cart() as $line) $order->add_product($line['data'], $line['quantity']);
                    $order->set_address($address, 'billing'); $order->set_address($address, 'shipping');
                    $line = new \WC_Order_Item_Shipping(); $line->set_shipping_rate($shipping['rates'][$shipping['selected']]); $order->add_item($line);
                    $order->set_payment_method('kroma_test_pending'); $order->set_payment_method_title('Prueba local sin cobro');
                    $order->calculate_totals();
                    if (minor($order->get_total()) !== $total || $order->get_customer_id() !== $customer) { $order->save(); return error('El pedido requiere revisión de sus importes antes de continuar. No repitas la compra.', 409); }
                    $order->update_meta_data('_kroma_headless_complete', 'yes'); $order->save();
                }
                $record['order'] = $order->get_id(); set_transient($key, $record, HOUR_IN_SECONDS);
                return new \WP_REST_Response(['order' => order_view($order)], 200);
            }
            $record = ['customer' => $customer, 'items' => $items, 'address' => $address, 'shippingRate' => $shipping['selected'], 'total' => $total, 'order' => 0];
            if (!set_transient($key, $record, HOUR_IN_SECONDS)) return error('No pudimos guardar la sesión de compra.', 503);
            $rates = [];
            foreach ($shipping['rates'] as $id => $rate) $rates[] = ['id' => $id, 'label' => $rate->get_label(), 'amount' => minor($rate->get_cost())];
            $lines = [];
            foreach (WC()->cart->get_cart() as $line) $lines[] = ['id' => $line['product_id'], 'name' => $line['data']->get_name(), 'quantity' => $line['quantity'], 'amount' => minor($line['line_subtotal'])];
            return new \WP_REST_Response(['token' => $token, 'customer' => $customer ? 'customer' : 'guest', 'currency' => get_woocommerce_currency(), 'minorUnit' => wc_get_price_decimals(), 'lines' => $lines, 'subtotal' => minor(WC()->cart->get_subtotal()), 'shipping' => minor(WC()->cart->get_shipping_total()), 'tax' => minor(WC()->cart->get_total_tax()), 'total' => $total, 'rates' => $rates, 'selectedRate' => $shipping['selected'], 'paymentMethods' => get_option('kroma_headless_test_orders', false) ? [['id' => 'kroma_test_pending', 'label' => 'Crear pedido de prueba, sin cobro']] : [], 'paymentNotice' => 'Mercado Pago todavía requiere vinculación sandbox y verificación de compatibilidad headless. No se capturan tarjetas en Next.js.'], 200);
        } finally { delete_option($lock); }
    }]);
});
