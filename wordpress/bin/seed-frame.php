<?php
/** Completa el catálogo local con ocho productos publicados, sin borrar datos. */
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local') {
    throw new RuntimeException('Solo se permite preparar muestras en el entorno local.');
}
$path = '/opt/kroma/local/test-ids.json';
$record = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
$image = (int) ($record['attachments'][0] ?? 0);
if (!$image || !get_post($image)) { WP_CLI::error('Ejecutar primero el seed base de imágenes.'); }
wp_set_current_user((int) $record['users']['shopManager']);
$visible = static function () {
    return array_values(array_filter(wc_get_products(['status' => 'publish', 'limit' => -1]), static function ($product) {
        return $product->is_visible() && !post_password_required($product->get_id());
    }));
};
$count = count($visible());
$created = [];
for ($number = 1; $count < 8 && $number <= 8; $number++) {
    $sku = sprintf('SDD-TEST-FRAME-%03d', $number);
    $existing = wc_get_product_id_by_sku($sku);
    if ($existing) {
        if (get_post_meta($existing, '_kroma_sdd_fixture', true) !== '002') {
            WP_CLI::error('SKU de muestra ocupado por un producto no registrado.');
        }
        continue;
    }
    $product = new WC_Product_Simple();
    $product->set_name('Gorillaz');
    $product->set_slug(strtolower($sku));
    $product->set_sku($sku);
    $product->set_description('<p>Producto de prueba para comprobar la distribución del frame KROMA. No es catálogo definitivo.</p>');
    $product->set_short_description('Baby Teen');
    $product->set_regular_price('25000.00');
    $product->set_image_id($image);
    $product->set_manage_stock(true);
    $product->set_stock_quantity(10);
    $product->set_stock_status('instock');
    $product->set_status('publish');
    $product->update_meta_data('_kroma_sdd_fixture', '002');
    $id = $product->save();
    $record['products']['frame_' . $number] = $id;
    $created[] = $id;
    $count++;
    file_put_contents($path, wp_json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
}
$count = count($visible());
file_put_contents('/opt/kroma/local/frame-products-result.json', wp_json_encode(['published' => $count, 'createdIds' => $created, 'target' => 8], JSON_PRETTY_PRINT));
if ($count !== 8) { WP_CLI::error('El catálogo tiene ' . $count . ' productos; se conservaron los existentes.'); }
WP_CLI::success('Ocho productos de prueba publicados. Nuevos: ' . count($created) . '. Borradores y productos previos conservados.');
