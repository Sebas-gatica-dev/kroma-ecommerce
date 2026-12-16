<?php
/** Limpieza acotada a IDs y marcadores registrados por seed.php. No borra volúmenes. */
if (wp_get_environment_type() !== 'local') { WP_CLI::error('Limpieza permitida solo en entorno local.'); }
$path = '/opt/kroma/local/test-ids.json';
if (!file_exists($path)) { WP_CLI::success('No hay registro de fixtures que limpiar.'); return; }
$ids = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
foreach ($ids['products'] ?? [] as $id) {
    $product = wc_get_product((int) $id);
    if (!$product) { continue; }
    if (!str_starts_with($product->get_sku(), 'SDD-TEST-') || get_post_meta($id, '_kroma_sdd_fixture', true) !== '002') { WP_CLI::error('Producto fuera del conjunto registrado; limpieza detenida.'); }
    $product->delete(true);
}
foreach ($ids['attachments'] ?? [] as $id) {
    if (!get_post($id)) { continue; }
    if (get_post_meta($id, '_kroma_sdd_fixture', true) !== '002' || !str_starts_with(get_the_title($id), 'SDD-TEST')) { WP_CLI::error('Medio fuera del conjunto registrado; limpieza detenida.'); }
    wp_delete_attachment($id, true);
}
if (!empty($ids['page']) && get_post($ids['page'])) {
    if (get_post_meta($ids['page'], '_kroma_sdd_fixture', true) !== '002') { WP_CLI::error('Página fuera del conjunto registrado; limpieza detenida.'); }
    wp_delete_post($ids['page'], true);
}
require_once ABSPATH . 'wp-admin/includes/user.php';
foreach ($ids['users'] ?? [] as $key => $id) {
    if ($key === 'admin') { continue; }
    $user = get_user_by('id', $id);
    if (!$user) { continue; }
    if (!in_array($user->user_login, ['sdd-shop-manager', 'sdd-editor', 'sdd-customer'], true)) { WP_CLI::error('Usuario fuera del conjunto registrado; limpieza detenida.'); }
    wp_delete_user($id, (int) $ids['users']['admin']);
}
unlink($path);
WP_CLI::success('Fixtures registrados eliminados; administrador, core, plugins y volúmenes conservados.');
