<?php
defined( 'ABSPATH' ) || exit;

add_action( 'save_post_product', 'kroma_queue_product_revalidation', 20, 3 );
add_action( 'delete_post', 'kroma_queue_deleted_product_revalidation', 20, 2 );
add_action( 'save_post_page', 'kroma_queue_page_revalidation', 20, 3 );

function kroma_revalidate_event( $event, $resource_type, $resource_id, $slug = '' ) {
    $url = getenv( 'KROMA_REVALIDATE_URL' );
    $secret = getenv( 'KROMA_REVALIDATE_SECRET' );
    if ( ! is_string( $url ) || $url === '' || ! is_string( $secret ) || $secret === '' ) {
        return false;
    }
    $body = wp_json_encode( array(
        'eventId' => wp_generate_uuid4(),
        'event' => $event,
        'resourceType' => $resource_type,
        'resourceId' => (int) $resource_id,
        'slug' => sanitize_title( $slug ),
        'occurredAt' => gmdate( 'c' ),
    ), JSON_UNESCAPED_SLASHES );
    if ( strlen( $body ) > 4096 ) {
        return false;
    }
    $timestamp = (string) time();
    $signature = 'sha256=' . hash_hmac( 'sha256', $timestamp . '.' . $body, $secret );
    $response = wp_remote_post( $url, array(
        'timeout' => 5,
        'headers' => array(
            'Content-Type' => 'application/json',
            'X-KROMA-Signature' => $signature,
            'X-KROMA-Timestamp' => $timestamp,
            'X-KROMA-Event' => $event,
        ),
        'body' => $body,
    ) );
    if ( is_wp_error( $response ) ) {
        return false;
    }
    return wp_remote_retrieve_response_code( $response ) < 300;
}

function kroma_queue_product_revalidation( $post_id, $post, $update ) {
    if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
        return;
    }
    $event = $update ? 'product.updated' : 'product.created';
    kroma_revalidate_event( $event, 'product', $post_id, $post->post_name );
}

function kroma_queue_deleted_product_revalidation( $post_id, $post ) {
    if ( $post && $post->post_type === 'product' ) {
        kroma_revalidate_event( 'product.deleted', 'product', $post_id, $post->post_name );
    }
}

function kroma_queue_page_revalidation( $post_id, $post, $update ) {
    if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
        return;
    }
    if ( $post->post_status === 'publish' ) {
        kroma_revalidate_event( $update ? 'page.updated' : 'page.published', 'page', $post_id, $post->post_name );
    } else {
        kroma_revalidate_event( 'page.unpublished', 'page', $post_id, $post->post_name );
    }
}
