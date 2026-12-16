<?php
/** Adds classification and approximate parcel data only to marked local fixtures. */
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local') { throw new RuntimeException('Solo local.'); }
update_option('woocommerce_weight_unit', 'kg');
update_option('woocommerce_dimension_unit', 'cm');
$terms = [];
foreach (['remeras' => 'Remeras', 'accesorios' => 'Accesorios'] as $slug => $name) {
    $term = get_term_by('slug', $slug, 'product_cat');
    if (!$term) { $result = wp_insert_term($name, 'product_cat', ['slug' => $slug]); if (is_wp_error($result)) { WP_CLI::error($result->get_error_message()); } $id = $result['term_id']; update_term_meta($id, '_kroma_sdd_fixture', '003'); }
    else { $id = $term->term_id; }
    $terms[$slug] = (int) $id;
}
$updated = [];
foreach (wc_get_products(['status' => 'publish', 'limit' => -1]) as $index => $product) {
    if (get_post_meta($product->get_id(), '_kroma_sdd_fixture', true) !== '002') { continue; }
    wp_set_current_user(1);
    $existing = wp_get_object_terms($product->get_id(), 'product_cat', ['fields' => 'ids']);
    $category = in_array($terms['remeras'], $existing, true) ? 'remeras' : (in_array($terms['accesorios'], $existing, true) ? 'accesorios' : ($product->get_id() % 2 === 0 ? 'remeras' : 'accesorios'));
    wp_set_object_terms($product->get_id(), [$terms[$category]], 'product_cat', true);
    $product->set_weight('0.25'); $product->set_length('30'); $product->set_width('25'); $product->set_height('3');
    $product->update_meta_data('_kroma_package_measurement_source', 'SDD-TEST aproximado; no validado para ventas');
    $product->save();
    $updated[] = ['id' => $product->get_id(), 'category' => $category];
}
file_put_contents('/opt/kroma/local/commerce-fixtures.json', wp_json_encode(['units' => ['weight' => 'kg', 'dimensions' => 'cm'], 'approximateTestParcel' => ['weight' => '0.25', 'length' => '30', 'width' => '25', 'height' => '3'], 'categories' => $terms, 'products' => $updated], JSON_PRETTY_PRINT));
WP_CLI::success('Clasificación y paquete aproximado sólo en fixtures marcados; productos ajenos conservados.');
