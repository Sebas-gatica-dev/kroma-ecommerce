<?php
/** Creates only a local, explicitly synthetic postcode fixture. */
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local') { throw new RuntimeException('Solo local.'); }
// Código de origen proporcionado por el usuario; no se inventa ciudad/domicilio.
update_option('woocommerce_store_postcode', '1846');
$path = '/opt/kroma/local/shipping-fixture.json';
$record = file_exists($path) ? json_decode(file_get_contents($path), true) : [];
$zone = !empty($record['zoneId']) ? new WC_Shipping_Zone($record['zoneId']) : new WC_Shipping_Zone();
if ($zone->get_id() && $zone->get_zone_name() !== 'SDD-TEST envío local') { WP_CLI::error('El ID registrado pertenece a otra zona.'); }
$zone->set_zone_name('SDD-TEST envío local');
$zone->set_zone_order(0);
$zone->set_zone_locations([]);
$zone->add_location('AR', 'country');
$zone->add_location('1000...1999', 'postcode');
$zone->save();
$methods = $zone->get_shipping_methods();
$instance = $record['instanceId'] ?? 0;
if (!$instance || !isset($methods[$instance])) { $instance = $zone->add_shipping_method('flat_rate'); }
update_option('woocommerce_flat_rate_' . $instance . '_settings', ['title' => 'SDD-TEST tarifa sintética', 'tax_status' => 'none', 'cost' => '123.45', 'class_costs' => [], 'no_class_cost' => '', 'type' => 'order']);
WC_Cache_Helper::get_transient_version('shipping', true);
file_put_contents($path, wp_json_encode(['zoneId' => $zone->get_id(), 'instanceId' => $instance, 'synthetic' => true, 'postcodeRange' => '1000...1999', 'amountARS' => '123.45'], JSON_PRETTY_PRINT));
WP_CLI::success('Zona sintética local lista; no se modificaron zonas ajenas.');
