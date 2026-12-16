<?php
/** Fixtures idempotentes exclusivamente locales; no importa catálogo real. */
if (wp_get_environment_type() !== 'local') { WP_CLI::error('Seed permitido solo en entorno local.'); }
if (!class_exists('WooCommerce')) { WP_CLI::error('WooCommerce debe estar activo antes del seed.'); }
require_once ABSPATH . 'wp-admin/includes/image.php';
$local = '/opt/kroma/local/';
$credentials = json_decode(file_get_contents($local . 'credentials.json'), true, 512, JSON_THROW_ON_ERROR);
$recordPath = $local . 'test-ids.json';
$record = file_exists($recordPath) ? json_decode(file_get_contents($recordPath), true, 512, JSON_THROW_ON_ERROR) : [];
$roles = ['admin' => 'administrator', 'shopManager' => 'shop_manager', 'editor' => 'editor', 'customer' => 'customer'];
$ids = ['products' => [], 'attachments' => [], 'users' => []];
// Conserva las muestras visuales para que clean.ps1 pueda identificarlas.
foreach (($record['products'] ?? []) as $key => $productId) {
    if (str_starts_with($key, 'frame_') && get_post_meta($productId, '_kroma_sdd_fixture', true) === '002' && get_post($productId)) {
        $ids['products'][$key] = $productId;
    }
}
foreach ($roles as $key => $role) {
    $entry = $credentials['users'][$key];
    $user = get_user_by('login', $entry['login']);
    if (!$user) {
        $id = wp_insert_user(['user_login' => $entry['login'], 'user_pass' => $entry['password'], 'user_email' => $entry['login'] . '@kroma.local', 'role' => $role]);
        if (is_wp_error($id)) { WP_CLI::error('No se pudo crear el usuario de prueba ' . $entry['login']); }
        $user = get_user_by('id', $id);
    }
    if (!in_array($role, $user->roles, true)) { WP_CLI::error('El rol del usuario registrado difiere: ' . $entry['login']); }
    $credentials['users'][$key]['id'] = $user->ID;
    $ids['users'][$key] = $user->ID;
}
wp_set_current_user($ids['users']['shopManager']);
$upload = wp_upload_dir();
if (!empty($upload['error'])) { WP_CLI::error('No se pudo preparar uploads.'); }
$formats = ['png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp'];
foreach ($formats as $extension => $mime) {
    $previous = array_values(array_filter($record['attachments'] ?? [], static function ($id) use ($extension) { return get_post_meta($id, '_kroma_fixture_extension', true) === $extension && get_post($id); }));
    if ($previous) { $id = (int) $previous[0]; }
    else {
        $file = $upload['path'] . '/' . wp_unique_filename($upload['path'], 'sdd-test-fixture.' . $extension);
        $image = imagecreatetruecolor(64, 64);
        imagefill($image, 0, 0, imagecolorallocate($image, 34, 55, 130));
        if ($extension === 'png') { imagepng($image, $file); }
        elseif ($extension === 'jpg') { imagejpeg($image, $file, 90); }
        else { imagewebp($image, $file, 85); }
        imagedestroy($image);
        $id = wp_insert_attachment(['post_title' => 'SDD-TEST imagen ' . $extension, 'post_mime_type' => $mime, 'post_status' => 'inherit', 'post_author' => $ids['users']['shopManager']], $file);
        if (is_wp_error($id) || !$id) { WP_CLI::error('No se pudo crear la imagen de prueba.'); }
        wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $file));
        update_post_meta($id, '_kroma_fixture_extension', $extension);
        update_post_meta($id, '_kroma_sdd_fixture', '002');
    }
    update_post_meta($id, '_wp_attachment_image_alt', 'Muestra de imagen SDD-TEST ' . $extension);
    $ids['attachments'][] = $id;
}
$fixtures = ['published' => ['001', 'publish', 5], 'outOfStock' => ['002', 'publish', 0], 'draft' => ['003', 'draft', 3], 'incomplete' => ['004', 'draft', 0]];
foreach ($fixtures as $key => [$number, $status, $quantity]) {
    $sku = 'SDD-TEST-' . $number;
    $found = wc_get_product_id_by_sku($sku);
    $product = $found ? wc_get_product($found) : new WC_Product_Simple();
    if ($found && get_post_meta($found, '_kroma_sdd_fixture', true) !== '002') { WP_CLI::error('SKU reservado ocupado por un producto ajeno a los fixtures: ' . $sku); }
    $product->set_name($sku);
    $product->set_slug(strtolower($sku));
    $product->set_sku($sku);
    $product->set_description('<p>Descripción de prueba ' . $sku . '. Producto desechable del entorno local.</p>');
    $product->set_short_description('Resumen de prueba SDD-TEST');
    $product->set_status($status);
    $product->set_manage_stock(true);
    $product->set_stock_quantity($quantity);
    $product->set_stock_status($quantity > 0 ? 'instock' : 'outofstock');
    if ($key !== 'incomplete') {
        $product->set_regular_price('12345.00');
        $product->set_image_id($ids['attachments'][0]);
        $product->set_gallery_image_ids([$ids['attachments'][1], $ids['attachments'][2]]);
    } else {
        $product->set_regular_price('');
        $product->set_image_id(0);
        $product->set_gallery_image_ids([]);
    }
    $product->update_meta_data('_kroma_sdd_fixture', '002');
    $id = $product->save();
    wp_update_post(['ID' => $id, 'post_author' => $ids['users']['shopManager']]);
    $ids['products'][$key] = $id;
}
wp_set_current_user($ids['users']['editor']);
$page = !empty($record['page']) ? get_post($record['page']) : null;
if (!$page) {
    $id = wp_insert_post(['post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'SDD-TEST editorial', 'post_author' => $ids['users']['editor'], 'post_content' => '<!-- wp:paragraph --><p>Contenido editorial de prueba.</p><!-- /wp:paragraph -->']);
    update_post_meta($id, '_kroma_sdd_fixture', '002');
} else { $id = $page->ID; }
$ids['page'] = $id;
update_option('woocommerce_currency', 'ARS');
update_option('woocommerce_calc_taxes', 'no');
update_option('woocommerce_default_country', 'AR');
update_option('woocommerce_hide_out_of_stock_items', 'no');
update_option('woocommerce_notify_low_stock', 'no');
update_option('woocommerce_notify_no_stock', 'no');
update_option('blog_public', '0');
update_option('permalink_structure', '/%postname%/');
flush_rewrite_rules();
file_put_contents($local . 'credentials.json', wp_json_encode($credentials, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
file_put_contents($recordPath, wp_json_encode($ids, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
WP_CLI::success('Usuarios, cuatro productos SDD-TEST, tres imágenes y página editorial comprobados. Sin secretos en la salida.');
