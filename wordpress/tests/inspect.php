<?php
if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) { exit( 1 ); }
$manager = get_user_by( 'login', 'sdd-shop-manager' );
$editor = get_user_by( 'login', 'sdd-editor' );
$customer = get_user_by( 'login', 'sdd-customer' );
$caps = array();
foreach ( array( 'edit_products', 'publish_products', 'upload_files', 'manage_woocommerce', 'manage_options', 'install_plugins', 'activate_plugins', 'edit_users', 'create_customers', 'edit_themes' ) as $cap ) {
    $caps[ $cap ] = user_can( $manager, $cap );
}
$output = array(
    'wordpress' => get_bloginfo( 'version' ), 'woocommerce' => WC_VERSION, 'php' => PHP_VERSION,
    'currency' => get_option( 'woocommerce_currency' ), 'permalinks' => get_option( 'permalink_structure' ),
    'uploadMax' => ini_get( 'upload_max_filesize' ), 'postMax' => ini_get( 'post_max_size' ),
    'maxUploads' => ini_get( 'max_file_uploads' ), 'memoryLimit' => ini_get( 'memory_limit' ),
    'managerCaps' => $caps, 'managerCanEditCustomer' => user_can( $manager, 'edit_user', $customer->ID ),
    'editorCanEditProducts' => user_can( $editor, 'edit_products' ),
    'productCount' => (int) wp_count_posts( 'product' )->publish,
);
file_put_contents( '/opt/kroma/local/inspect.json', wp_json_encode( $output, JSON_PRETTY_PRINT ) );
WP_CLI::success( 'Estado no sensible de versiones, ajustes y capacidades registrado.' );
