<?php
namespace Kroma\Catalog;

defined( 'ABSPATH' ) || exit;

const MAX_UPLOAD_BYTES = 10485760;

// WooCommerce grants shop managers user-edit capabilities dynamically. The MVP
// operator manages catalog/orders, while user administration stays with admin.
add_filter( 'user_has_cap', static function ( $allcaps, $caps, $args, $user ) {
    if ( in_array( 'shop_manager', $user->roles, true ) && ! in_array( 'administrator', $user->roles, true ) ) {
        foreach ( array( 'edit_users', 'create_users', 'create_customers', 'delete_users', 'promote_users', 'remove_users', 'list_users' ) as $cap ) {
            $allcaps[ $cap ] = false;
        }
    }
    return $allcaps;
}, 1000, 4 );

// The MVP validates complete single-product forms; bulk changes need their own
// atomic contract. Disable that native edit action instead of exposing a bypass.
add_filter( 'bulk_actions-edit-product', static function ( $actions ) {
    unset( $actions['edit'] );
    return $actions;
} );
add_action( 'admin_init', static function () {
    if ( isset( $_REQUEST['bulk_edit'], $_REQUEST['post_type'], $_REQUEST['_wpnonce'] ) && 'product' === $_REQUEST['post_type'] && current_user_can( 'edit_products' ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_REQUEST['_wpnonce'] ) ), 'bulk-posts' ) ) {
        wp_die( 'KROMA: la edición masiva no está habilitada en el MVP. Guardar cada producto desde su editor.', 'KROMA: productos no guardados', array( 'response' => 400, 'back_link' => true ) );
    }
} );

function allowed_mimes() {
    return array( 'jpg|jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp' );
}

function oversized_request_error() {
    $post_limit = wp_convert_hr_to_bytes( ini_get( 'post_max_size' ) );
    if ( $post_limit > 0 && (int) ( $_SERVER['CONTENT_LENGTH'] ?? 0 ) > $post_limit ) {
        return new \WP_Error( 'kroma_upload_too_large', 'KROMA: la solicitud de carga supera el límite total de 12 MiB; cada imagen admite hasta 10 MiB.', array( 'status' => 413 ) );
    }
    foreach ( $_FILES as $file ) {
        if ( isset( $file['error'] ) && UPLOAD_ERR_INI_SIZE === $file['error'] ) {
            return new \WP_Error( 'kroma_upload_too_large', 'KROMA: la imagen supera el límite de 10 MiB.', array( 'status' => 413 ) );
        }
    }
    return null;
}

// PHP may discard an oversized body before WordPress sees $_FILES. Return a
// truthful size error rather than the core "missing Content-Disposition" error.
add_filter( 'rest_request_before_callbacks', static function ( $response, $handler, $request ) {
    if ( null === $response && 'POST' === $request->get_method() && preg_match( '#^/wp/v2/media(?:/\d+)?$#D', $request->get_route() ) && current_user_can( 'upload_files' ) ) {
        return oversized_request_error() ?: $response;
    }
    return $response;
}, 1, 3 );
add_action( 'admin_init', static function () {
    $script = basename( $_SERVER['SCRIPT_NAME'] ?? '' );
    $media_request = 'async-upload.php' === $script || ( 'admin-ajax.php' === $script && isset( $_REQUEST['action'] ) && 'upload-attachment' === $_REQUEST['action'] );
    if ( 'POST' === ( $_SERVER['REQUEST_METHOD'] ?? '' ) && $media_request && current_user_can( 'upload_files' ) ) {
        $error = oversized_request_error();
        if ( $error ) {
            wp_send_json_error( array( 'code' => $error->get_error_code(), 'message' => $error->get_error_message() ), 413 );
        }
    }
}, 1 );

add_filter( 'upload_mimes', __NAMESPACE__ . '\\allowed_mimes', 100 );
add_filter( 'upload_size_limit', static function ( $limit ) { return min( $limit, MAX_UPLOAD_BYTES ); } );
// Preserve originals: WordPress may still generate derivative thumbnail sizes.
add_filter( 'big_image_size_threshold', '__return_false' );

function upload_prefilter( $file ) {
    if ( ! empty( $file['error'] ) ) {
        return $file;
    }
    if ( (int) $file['size'] > MAX_UPLOAD_BYTES ) {
        $file['error'] = 'KROMA: la imagen supera el límite de 10 MiB.';
        return $file;
    }
    $extension = strtolower( pathinfo( $file['name'], PATHINFO_EXTENSION ) );
    $types = array( 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp' );
    if ( ! isset( $types[ $extension ] ) ) {
        $file['error'] = 'KROMA: solo se permiten imágenes JPEG, PNG y WebP.';
        return $file;
    }
    // Read the actual image bytes, rather than trusting a browser-supplied MIME.
    $actual = wp_get_image_mime( $file['tmp_name'] );
    if ( $actual !== $types[ $extension ] ) {
        $file['error'] = 'KROMA: el contenido de la imagen no coincide con su extensión.';
    }
    return $file;
}
add_filter( 'wp_handle_upload_prefilter', __NAMESPACE__ . '\\upload_prefilter' );
add_filter( 'wp_handle_sideload_prefilter', __NAMESPACE__ . '\\upload_prefilter' );
add_filter( 'wp_check_filetype_and_ext', static function ( $result, $file, $filename ) {
    $extension = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );
    $types = array( 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp' );
    if ( ! isset( $types[ $extension ] ) || wp_get_image_mime( $file ) !== $types[ $extension ] ) {
        return array( 'ext' => false, 'type' => false, 'proper_filename' => false );
    }
    return $result;
}, 100, 3 );

function used_by_published_product( $attachment_id ) {
    if ( ! $attachment_id ) {
        return false;
    }
    return (bool) get_posts( array(
        'post_type' => 'product', 'post_status' => array( 'publish', 'future' ), 'posts_per_page' => 1,
        'fields' => 'ids', 'no_found_rows' => true,
        'meta_query' => array(
            'relation' => 'OR',
            array( 'key' => '_thumbnail_id', 'value' => (int) $attachment_id ),
            array( 'key' => '_product_image_gallery', 'value' => '(^|,)' . (int) $attachment_id . '(,|$)', 'compare' => 'REGEXP' ),
        ),
    ) );
}
add_filter( 'rest_pre_insert_attachment', static function ( $prepared, $request ) {
    if ( $request->has_param( 'alt_text' ) && '' === trim( wp_strip_all_tags( (string) $request['alt_text'] ) ) && used_by_published_product( (int) $request['id'] ) ) {
        return new \WP_Error( 'kroma_published_image_alt_required', 'KROMA: no se puede quitar el texto alternativo de una imagen usada por un producto publicado.', array( 'status' => 400 ) );
    }
    return $prepared;
}, 10, 2 );
add_filter( 'update_post_metadata', static function ( $check, $object_id, $key, $value ) {
    if ( '_wp_attachment_image_alt' === $key && '' === trim( wp_strip_all_tags( (string) $value ) ) && used_by_published_product( $object_id ) ) {
        return false;
    }
    return $check;
}, 10, 4 );

function price_error( $value, $required, $localized = false ) {
    if ( '' === $value && ! $required ) {
        return null;
    }
    $pattern = $localized ? '/^\d+(?:[.,]\d+)?$/D' : '/^\d+(?:\.\d+)?$/D';
    if ( ! is_scalar( $value ) || strlen( (string) $value ) > 128 || ! preg_match( $pattern, (string) $value ) ) {
        return new \WP_Error( 'kroma_invalid_price', 'KROMA: el precio debe ser un decimal no negativo y no puede estar vacío al publicar.', array( 'status' => 400 ) );
    }
    return null;
}

function publication_error( $name, $description, $regular_price, $image_id, $gallery_ids, $alt_overrides = array() ) {
    $error = price_error( $regular_price, true );
    if ( $error ) {
        return $error;
    }
    if ( '' === trim( wp_strip_all_tags( (string) $name ) ) || '' === trim( wp_strip_all_tags( (string) $description ) ) ) {
        return new \WP_Error( 'kroma_missing_product_fields', 'KROMA: nombre y descripción son obligatorios al publicar.', array( 'status' => 400 ) );
    }
    if ( ! $image_id ) {
        return new \WP_Error( 'kroma_missing_image', 'KROMA: se necesita una imagen destacada para publicar.', array( 'status' => 400 ) );
    }
    foreach ( array_unique( array_merge( array( (int) $image_id ), array_map( 'intval', $gallery_ids ) ) ) as $id ) {
        if ( ! wp_attachment_is_image( $id ) || ! in_array( get_post_mime_type( $id ), allowed_mimes(), true ) ) {
            return new \WP_Error( 'kroma_invalid_product_image', 'KROMA: la destacada y la galería deben contener imágenes JPEG, PNG o WebP existentes.', array( 'status' => 400 ) );
        }
        $alt = array_key_exists( $id, $alt_overrides ) ? $alt_overrides[ $id ] : get_post_meta( $id, '_wp_attachment_image_alt', true );
        if ( '' === trim( wp_strip_all_tags( (string) $alt ) ) ) {
            return new \WP_Error( 'kroma_missing_image_alt', 'KROMA: la imagen destacada y cada imagen de galería necesitan texto alternativo antes de publicar.', array( 'status' => 400 ) );
        }
    }
    return null;
}

function product_error( $product ) {
    if ( ! $product instanceof \WC_Product || ! $product->is_type( 'simple' ) ) {
        return null;
    }
    $published = in_array( $product->get_status( 'edit' ), array( 'publish', 'future' ), true );
    foreach ( array( 'regular_price', 'sale_price' ) as $field ) {
        $getter = 'get_' . $field;
        $error = price_error( $product->$getter( 'edit' ), $published && 'regular_price' === $field );
        if ( $error ) {
            return $error;
        }
    }
    if ( ! $published ) {
        return null;
    }
    return publication_error( $product->get_name( 'edit' ), $product->get_description( 'edit' ), $product->get_regular_price( 'edit' ), $product->get_image_id( 'edit' ), $product->get_gallery_image_ids( 'edit' ) );
}

// Validate before the WooCommerce datastore persists any product properties.
add_action( 'woocommerce_before_product_object_save', static function ( $product ) {
    $error = product_error( $product );
    if ( $error ) {
        throw new \WC_Data_Exception( $error->get_error_code(), $error->get_error_message(), 400 );
    }
    // Even privileged users cannot store active HTML in catalog descriptions.
    $product->set_description( wp_kses_post( $product->get_description( 'edit' ) ) );
    $product->set_short_description( wp_kses_post( $product->get_short_description( 'edit' ) ) );
}, 5 );

// Raw input must be checked before WC setters normalize e.g. "abc" to an empty price.
function rest_product_preflight( $response, $handler, $request ) {
    if ( null !== $response || ! in_array( $request->get_method(), array( 'POST', 'PUT', 'PATCH' ), true ) ) {
        return $response;
    }
    if ( ! preg_match( '#^/wc/v[123]/products(?:/(\d+))?$#D', $request->get_route(), $match ) || ! current_user_can( 'edit_products' ) ) {
        return $response;
    }
    $product = ! empty( $match[1] ) ? wc_get_product( (int) $match[1] ) : null;
    if ( $product && ! current_user_can( 'edit_post', $product->get_id() ) ) {
        return $response;
    }
    $status = $request->has_param( 'status' ) ? $request['status'] : ( $product ? $product->get_status() : 'publish' );
    $published = in_array( $status, array( 'publish', 'future' ), true );
    foreach ( array( 'regular_price', 'sale_price' ) as $field ) {
        if ( $request->has_param( $field ) ) {
            $error = price_error( $request[ $field ], $published && 'regular_price' === $field );
            if ( $error ) {
                return $error;
            }
        }
    }
    if ( ! $published ) {
        return $response;
    }
    $name = $request->has_param( 'name' ) ? $request['name'] : ( $product ? $product->get_name() : '' );
    $description = $request->has_param( 'description' ) ? $request['description'] : ( $product ? $product->get_description() : '' );
    $price = $request->has_param( 'regular_price' ) ? $request['regular_price'] : ( $product ? $product->get_regular_price() : '' );
    $image = $product ? $product->get_image_id() : 0;
    $gallery = $product ? $product->get_gallery_image_ids() : array();
    $alts = array();
    if ( $request->has_param( 'images' ) ) {
        $images = $request['images'];
        // Local attachment IDs make validation atomic. Remote imports must be uploaded first.
        foreach ( $images as $item ) {
            if ( empty( $item['id'] ) ) {
                return new \WP_Error( 'kroma_upload_image_first', 'KROMA: cargar la imagen en la biblioteca antes de asociarla al producto.', array( 'status' => 400 ) );
            }
            if ( array_key_exists( 'alt', $item ) ) {
                $alts[ (int) $item['id'] ] = $item['alt'];
            }
        }
        $ids = array_map( static function ( $item ) { return (int) $item['id']; }, $images );
        $image = array_shift( $ids );
        $gallery = $ids;
    }
    return publication_error( $name, $description, $price, $image, $gallery, $alts ) ?: $response;
}
add_filter( 'rest_request_before_callbacks', __NAMESPACE__ . '\\rest_product_preflight', 10, 3 );
add_filter( 'woocommerce_rest_pre_insert_product_object', static function ( $product, $request ) {
    foreach ( array( 'regular_price', 'sale_price' ) as $field ) {
        if ( $request->has_param( $field ) ) {
            $error = price_error( $request[ $field ], in_array( $product->get_status(), array( 'publish', 'future' ), true ) && 'regular_price' === $field );
            if ( $error ) {
                return $error;
            }
        }
    }
    return product_error( $product ) ?: $product;
}, 5, 2 );

// Native product form: reject the complete request before WordPress changes title/status.
add_filter( 'wp_insert_post_data', static function ( $data, $postarr ) {
    $product_nonce = ! empty( $_POST['woocommerce_meta_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['woocommerce_meta_nonce'] ) ), 'woocommerce_save_data' );
    $quick_nonce = ! empty( $_POST['_inline_edit'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['_inline_edit'] ) ), 'inlineeditnonce' );
    if ( 'product' !== $data['post_type'] || ! is_admin() || ( ! $product_nonce && ! $quick_nonce ) ) {
        return $data;
    }
    $id = isset( $postarr['ID'] ) ? (int) $postarr['ID'] : 0;
    if ( ! current_user_can( 'edit_post', $id ) ) {
        return $data;
    }
    $product = $id ? wc_get_product( $id ) : null;
    $published = in_array( $data['post_status'], array( 'publish', 'future' ), true );
    foreach ( array( '_regular_price', '_sale_price' ) as $field ) {
        if ( array_key_exists( $field, $_POST ) ) {
            $error = price_error( wp_unslash( $_POST[ $field ] ), $published && '_regular_price' === $field, true );
            if ( $error ) {
                wp_die( esc_html( $error->get_error_message() ), 'KROMA: producto no guardado', array( 'response' => 400, 'back_link' => true ) );
            }
        }
    }
    if ( ! $published ) {
        return $data;
    }
    $price = array_key_exists( '_regular_price', $_POST ) ? str_replace( ',', '.', wp_unslash( $_POST['_regular_price'] ) ) : ( $product ? $product->get_regular_price() : '' );
    $image = isset( $_POST['_thumbnail_id'] ) ? absint( $_POST['_thumbnail_id'] ) : ( $product ? $product->get_image_id() : 0 );
    $gallery = isset( $_POST['product_image_gallery'] ) ? array_filter( array_map( 'absint', explode( ',', sanitize_text_field( wp_unslash( $_POST['product_image_gallery'] ) ) ) ) ) : ( $product ? $product->get_gallery_image_ids() : array() );
    $error = publication_error( wp_unslash( $data['post_title'] ), wp_unslash( $data['post_content'] ), $price, $image, $gallery );
    if ( $error ) {
        wp_die( esc_html( $error->get_error_message() ), 'KROMA: producto no guardado', array( 'response' => 400, 'back_link' => true ) );
    }
    return $data;
}, 5, 2 );
