<?php
/**
 * Plugin Name:       Live Qibla Finder
 * Plugin URI:        https://github.com/kanzooglobal/qibla-finder-wordpress-plugin
 * Description:       Live Qibla compass by Kanzoo Global. Finds the direction of the Kaaba from the visitor's location using GPS and the device compass. Add the Qibla Finder block or the [qibla_finder] shortcode.
 * Version:           1.2.0
 * Requires at least: 6.0
 * Requires PHP:      8.0
 * Author:            Kanzoo Global
 * Author URI:        https://github.com/kanzooglobal
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       kanzoo-live-qibla-finder
 * Domain Path:       /languages
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

const VERSION     = '1.2.0';
const TEXT_DOMAIN = 'kanzoo-live-qibla-finder';
const PLUGIN_FILE = __FILE__;

/** The bundled World Magnetic Model (WMM2025, assets/js/compass.js) is valid until the start of this year. */
const WMM_VALID_UNTIL = 2030;

require_once __DIR__ . '/includes/class-settings.php';
require_once __DIR__ . '/includes/class-analytics.php';
require_once __DIR__ . '/includes/class-shortcode.php';
require_once __DIR__ . '/includes/class-block.php';
require_once __DIR__ . '/includes/class-admin.php';
require_once __DIR__ . '/includes/class-plugin.php';

register_activation_hook( __FILE__, array( Analytics::class, 'activate' ) );
register_deactivation_hook( __FILE__, array( Analytics::class, 'deactivate' ) );

add_action( 'plugins_loaded', array( Plugin::class, 'boot' ) );
