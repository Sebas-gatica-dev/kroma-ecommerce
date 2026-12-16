<?php
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) { exit( 1 ); }
$ids = json_decode( file_get_contents( '/opt/kroma/local/test-ids.json' ), true, 512, JSON_THROW_ON_ERROR );
$prefix = 'SDD-TEST-CRUD-' . gmdate( 'YmdHis' ) . '-' . wp_rand( 1000, 9999 );
$records = array();
$id = 0;
$state = static function ( $id ) {
    clean_post_cache( $id );
    return array(
        'name' => get_post_field( 'post_title', $id ), 'description' => get_post_field( 'post_content', $id ),
        'status' => get_post_status( $id ), 'price' => get_post_meta( $id, '_regular_price', true ),
        'image' => get_post_meta( $id, '_thumbnail_id', true ), 'gallery' => get_post_meta( $id, '_product_image_gallery', true ),
    );
};
try {
    $product = new WC_Product_Simple();
    $product->set_name( $prefix );
    $product->set_sku( $prefix );
    $product->set_description( '<p>Producto efímero para validar el datastore real.</p>' );
    $product->set_status( 'draft' );
    $id = $product->save();
    file_put_contents( '/opt/kroma/local/crud-test-id.json', wp_json_encode( array( 'id' => $id, 'sku' => $prefix ) ) );
    $before = $state( $id );
    $candidate = new WC_Product_Simple( $id );
    $candidate->set_status( 'publish' );
    $candidate->set_name( $prefix . '-must-not-save' );
    $caught = false;
    try { $candidate->save(); } catch ( WC_Data_Exception $error ) { $caught = true; }
    if ( ! $caught || $state( $id ) !== $before ) { throw new RuntimeException( 'El datastore guardó una publicación incompleta.' ); }
    $records[] = 'Publicación CRUD incompleta rechazada antes de modificar wp_posts/metadatos.';
    $product = new WC_Product_Simple( $id );
    $product->set_regular_price( '123.45' );
    $product->set_image_id( $ids['attachments'][0] );
    $product->set_gallery_image_ids( array_slice( $ids['attachments'], 1 ) );
    $product->set_status( 'publish' );
    $product->save();
    $before = $state( $id );
    foreach ( array( 'abc', '-1', '' ) as $invalid ) {
        $candidate = new WC_Product_Simple( $id );
        $candidate->set_name( $prefix . '-must-not-save' );
        $candidate->set_description( '<p>Cambio que no debe persistir.</p>' );
        $candidate->set_regular_price( $invalid );
        $caught = false;
        try { $candidate->save(); } catch ( WC_Data_Exception $error ) { $caught = true; }
        if ( ! $caught || $state( $id ) !== $before ) { throw new RuntimeException( 'El datastore no conservó el producto ante un precio inválido.' ); }
    }
    $records[] = 'Precios CRUD abc/negativo/vacío rechazados con nombre, descripción, estado y metadatos previos conservados.';
    $candidate = new WC_Product_Simple( $id );
    $candidate->set_name( $prefix . '-must-not-save' );
    $candidate->set_image_id( 0 );
    $caught = false;
    try { $candidate->save(); } catch ( WC_Data_Exception $error ) { $caught = true; }
    if ( ! $caught || $state( $id ) !== $before ) { throw new RuntimeException( 'El datastore guardó un publicado sin destacada.' ); }
    $records[] = 'Quitar destacada mediante CRUD rechazado sin escritura parcial.';
    $result = array( 'passed' => true, 'records' => $records );
} catch ( Throwable $error ) {
    $result = array( 'passed' => false, 'records' => $records, 'error' => $error->getMessage() );
} finally {
    if ( $id ) {
        $current = new WC_Product_Simple( $id );
        if ( $current->get_sku() === $prefix ) { $current->delete( true ); }
        else { $result['passed'] = false; $result['error'] = 'La identidad del fixture CRUD cambió; no se borró.'; }
    }
    file_put_contents( '/opt/kroma/local/crud-latest.json', wp_json_encode( $result, JSON_PRETTY_PRINT ) );
}
if ( ! $result['passed'] ) { WP_CLI::error( $result['error'] ); }
WP_CLI::success( 'Validación CRUD real: datos previos conservados ante precio/publicación inválidos; fixture efímero eliminado.' );
