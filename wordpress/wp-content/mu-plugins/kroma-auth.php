<?php
/** Plugin Name: KROMA customer access local POC */
namespace Kroma\Auth;
defined('ABSPATH') || exit;

function problem(string $code, string $message, int $status): \WP_Error { return new \WP_Error($code, $message, ['status' => $status]); }
function customer($user): bool { return $user instanceof \WP_User && in_array('customer', $user->roles, true) && !user_can($user, 'edit_posts') && !user_can($user, 'manage_woocommerce'); }
function issue_session(\WP_User $user) {
    $token = bin2hex(random_bytes(32));
    if (!set_transient('kroma_auth_' . hash('sha256', $token), ['id' => $user->ID, 'password' => hash('sha256', $user->user_pass)], 8 * HOUR_IN_SECONDS)) return problem('storage', 'No pudimos iniciar la sesión.', 503);
    $response = new \WP_REST_Response(['token' => $token], 200);
    $response->header('Cache-Control', 'no-store');
    return $response;
}
add_action('kroma_google_clear_nonce', static function ($key) { if (is_string($key) && str_starts_with($key, 'kroma_google_nonce_')) delete_option($key); });
function session(\WP_REST_Request $request) {
    $header = $request->get_header('authorization');
    if (!preg_match('/^Bearer ([a-f0-9]{64})$/', $header, $matches)) return false;
    $key = 'kroma_auth_' . hash('sha256', $matches[1]);
    $record = get_transient($key);
    $user = $record ? get_user_by('id', $record['id']) : false;
    if (!$user || !in_array('customer', $user->roles, true) || user_can($user, 'edit_posts') || user_can($user, 'manage_woocommerce') || !hash_equals($record['password'], hash('sha256', $user->user_pass))) { delete_transient($key); return false; }
    return ['key' => $key, 'user' => $user];
}
add_action('rest_api_init', static function () {
    // This proof of concept never enables authentication on staging/production.
    if (wp_get_environment_type() !== 'local') return;
    register_rest_route('kroma-auth/v1', '/google', ['methods' => 'POST', 'permission_callback' => static function (\WP_REST_Request $request) {
        $secret = get_option('kroma_google_bridge_secret', '');
        $timestamp = $request->get_header('x-kroma-time'); $nonce = $request->get_header('x-kroma-nonce'); $proof = $request->get_header('x-kroma-proof');
        if (!is_string($secret) || !preg_match('/^[a-f0-9]{64}$/', $secret) || !preg_match('/^[0-9]{10}$/', $timestamp) || abs(time() - (int) $timestamp) > 120 || !preg_match('/^[a-f0-9]{64}$/', $nonce) || !preg_match('/^[a-f0-9]{64}$/', $proof) || strlen($request->get_body()) > 4096 || !hash_equals(hash_hmac('sha256', $timestamp . '.' . $nonce . '.' . $request->get_body(), $secret), $proof)) return problem('bridge', 'Acceso no autorizado.', 403);
        $key = 'kroma_google_nonce_' . hash('sha256', $nonce);
        if (!add_option($key, time(), '', false)) return problem('replay', 'Confirmación ya utilizada.', 409);
        wp_schedule_single_event(time() + 300, 'kroma_google_clear_nonce', [$key]);
        return true;
    }, 'callback' => static function (\WP_REST_Request $request) {
        // Only the confidential BFF, after Google's JWT verification, may call this bridge.
        if (strlen($request->get_body()) > 4096) return problem('size', 'Solicitud demasiado grande.', 413);
        $data = $request->get_json_params();
        if (!is_array($data) || ($data['iss'] ?? '') !== 'https://accounts.google.com' || !is_string($data['sub'] ?? null) || !preg_match('/^[A-Za-z0-9_-]{1,255}$/', $data['sub']) || !is_string($data['email'] ?? null) || strlen($data['email']) > 254 || !is_email($data['email']) || !is_string($data['name'] ?? null) || strlen($data['name']) > 400) return problem('identity', 'Identidad no válida.', 400);
        $subject = hash('sha256', $data['iss'] . '|' . $data['sub']);
        $login = 'google_' . substr($subject, 0, 48);
        $user = get_user_by('login', $login);
        if ($user) {
            if (!customer($user) || !hash_equals((string) get_user_meta($user->ID, '_kroma_google_subject', true), $subject)) return problem('identity', 'No pudimos vincular esta cuenta.', 409);
        } else {
            // Never silently link an existing email, including a customer's or administrator's.
            if (email_exists($data['email'])) return problem('link', 'Este email ya tiene una cuenta. Ingresá con su método original.', 409);
            $id = wp_insert_user(['user_login' => $login, 'user_pass' => wp_generate_password(64, true, true), 'user_email' => $data['email'], 'display_name' => sanitize_text_field($data['name']) ?: 'Cliente KROMA', 'role' => 'customer']);
            if (is_wp_error($id)) return problem('create', 'No pudimos preparar la cuenta.', 409);
            update_user_meta($id, '_kroma_google_subject', $subject);
            $user = get_user_by('id', $id);
        }
        return issue_session($user);
    }]);
    register_rest_route('kroma-auth/v1', '/login', ['methods' => 'POST', 'permission_callback' => '__return_true', 'callback' => static function (\WP_REST_Request $request) {
        if (strlen($request->get_body()) > 4096) return problem('size', 'Solicitud demasiado grande.', 413);
        $data = $request->get_json_params();
        if (!is_array($data) || !is_string($data['username'] ?? null) || !is_string($data['password'] ?? null) || strlen($data['username']) > 254 || strlen($data['password']) > 1024) return problem('input', 'Datos no válidos.', 400);
        // Use the actual network peer, never a user-controlled forwarded IP header.
        $rate_key = 'kroma_auth_rate_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
        $attempts = (int) get_transient($rate_key);
        if ($attempts >= 20) return problem('rate', 'Esperá unos minutos antes de intentar nuevamente.', 429);
        set_transient($rate_key, $attempts + 1, 15 * MINUTE_IN_SECONDS);
        $user = wp_authenticate($data['username'], $data['password']);
        if (is_wp_error($user) || !in_array('customer', $user->roles, true) || user_can($user, 'edit_posts') || user_can($user, 'manage_woocommerce')) return problem('credentials', 'No pudimos validar el acceso de cliente.', 401);
        $token = bin2hex(random_bytes(32));
        if (!set_transient('kroma_auth_' . hash('sha256', $token), ['id' => $user->ID, 'password' => hash('sha256', $user->user_pass)], 8 * HOUR_IN_SECONDS)) return problem('storage', 'No pudimos iniciar la sesión.', 503);
        $response = new \WP_REST_Response(['token' => $token], 200);
        $response->header('Cache-Control', 'no-store');
        return $response;
    }]);
    register_rest_route('kroma-auth/v1', '/session', ['methods' => ['GET', 'DELETE'], 'permission_callback' => '__return_true', 'callback' => static function (\WP_REST_Request $request) {
        $record = session($request);
        if (!$record) return problem('session', 'Sesión no válida.', 401);
        if ($request->get_method() === 'DELETE') { delete_transient($record['key']); $data = ['signedOut' => true]; }
        else $data = ['id' => $record['user']->ID, 'name' => $record['user']->display_name];
        $response = new \WP_REST_Response($data, 200);
        $response->header('Cache-Control', 'no-store');
        return $response;
    }]);
});
