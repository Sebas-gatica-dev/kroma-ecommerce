<?php
// WP-CLI only. Credentials never go to stdout or versioned files.
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) {
    throw new RuntimeException( 'Las pruebas solo se preparan por WP-CLI en entorno local.' );
}
$local = '/opt/kroma/local';
$credentials = json_decode( file_get_contents( $local . '/credentials.json' ), true, 512, JSON_THROW_ON_ERROR );
$result = array( 'siteUrl' => $credentials['siteUrl'], 'users' => array() );
foreach ( $credentials['users'] as $key => $account ) {
    $user = get_user_by( 'login', $account['login'] );
    if ( ! $user || 0 !== strpos( $user->user_login, 'sdd-' ) ) {
        throw new RuntimeException( 'La cuenta no pertenece a las pruebas SDD.' );
    }
    // Remove only previous credentials with this test-specific application name.
    foreach ( WP_Application_Passwords::get_user_application_passwords( $user->ID ) as $entry ) {
        if ( 'KROMA SDD verification' === $entry['name'] ) {
            WP_Application_Passwords::delete_application_password( $user->ID, $entry['uuid'] );
        }
    }
    $created = WP_Application_Passwords::create_new_application_password( $user->ID, array( 'name' => 'KROMA SDD verification' ) );
    if ( is_wp_error( $created ) ) {
        throw new RuntimeException( 'No se pudo crear autenticación temporal para las pruebas.' );
    }
    $result['users'][ $key ] = array( 'login' => $user->user_login, 'id' => $user->ID, 'applicationPassword' => $created[0], 'uuid' => $created[1]['uuid'] );
}
file_put_contents( $local . '/verify-auth.json', wp_json_encode( $result, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) );
@chmod( $local . '/verify-auth.json', 0600 );
$directory = $local . '/upload-fixtures';
if ( ! is_dir( $directory ) ) {
    mkdir( $directory, 0700, true );
}
$image = imagecreatetruecolor( 24, 24 );
imagefill( $image, 0, 0, imagecolorallocate( $image, 30, 60, 150 ) );
imagepng( $image, $directory . '/valid.png' );
imagejpeg( $image, $directory . '/valid.jpg' );
imagewebp( $image, $directory . '/valid.webp' );
imagedestroy( $image );
WP_CLI::success( 'Autenticación temporal y fixtures gráficos preparados sin revelar credenciales.' );
