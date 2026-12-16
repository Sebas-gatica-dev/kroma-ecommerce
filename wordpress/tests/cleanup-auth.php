<?php
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) {
    throw new RuntimeException( 'Solo WP-CLI local.' );
}
$path = '/opt/kroma/local/verify-auth.json';
if ( is_file( $path ) ) {
    $auth = json_decode( file_get_contents( $path ), true, 512, JSON_THROW_ON_ERROR );
    foreach ( $auth['users'] as $account ) {
        $user = get_userdata( $account['id'] );
        if ( $user && $user->user_login === $account['login'] && 0 === strpos( $user->user_login, 'sdd-' ) ) {
            $item = WP_Application_Passwords::get_user_application_password( $user->ID, $account['uuid'] );
            if ( $item && 'KROMA SDD verification' === $item['name'] ) {
                WP_Application_Passwords::delete_application_password( $user->ID, $account['uuid'] );
            }
        }
    }
    unlink( $path );
}
WP_CLI::success( 'Autenticación temporal revocada; credenciales permanentes conservadas.' );
