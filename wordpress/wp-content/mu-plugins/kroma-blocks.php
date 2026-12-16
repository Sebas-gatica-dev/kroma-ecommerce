<?php
/**
 * Plugin Name: KROMA Blocks
 * Description: Restringe Gutenberg a los bloques permitidos por el storefront.
 * Version: 0.1.0
 */
defined( 'ABSPATH' ) || exit;

add_filter( 'allowed_block_types_all', 'kroma_allowed_block_types', 20, 2 );

function kroma_allowed_block_types( $allowed, $editor_context ) {
    if ( $editor_context instanceof WP_Block_Editor_Context
        && $editor_context->post
        && $editor_context->post->post_type === 'page' ) {
        return array(
            'core/paragraph', 'core/heading', 'core/list', 'core/list-item',
            'core/image', 'core/quote', 'core/separator', 'core/buttons',
            'core/button', 'core/columns', 'core/column', 'core/group', 'core/spacer',
        );
    }
    return $allowed;
}
