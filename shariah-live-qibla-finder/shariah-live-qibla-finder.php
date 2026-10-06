<?php
/**
 * Plugin Name:       Live Qibla Finder
 * Plugin URI:        https://shariahboard.org/
 * Description:       Live Qibla compass for the Shariah Board of America. Finds the direction of the Kaaba from the visitor's location using GPS and the device compass. Use the [qibla_finder] shortcode.
 * Version:           1.0.2
 * Requires at least: 6.0
 * Requires PHP:      8.0
 * Author:            Shariah Board of America
 * Author URI:        https://shariahboard.org/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       shariah-live-qibla-finder
 * Domain Path:       /languages
 *
 * @package ShariahBoard\LiveQiblaFinder
 */

namespace ShariahBoard\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

const VERSION     = '1.0.2';
const TEXT_DOMAIN = 'shariah-live-qibla-finder';
const PLUGIN_FILE = __FILE__;

require_once __DIR__ . '/includes/class-settings.php';
require_once __DIR__ . '/includes/class-analytics.php';
require_once __DIR__ . '/includes/class-shortcode.php';
require_once __DIR__ . '/includes/class-admin.php';
require_once __DIR__ . '/includes/class-plugin.php';

register_activation_hook( __FILE__, array( Analytics::class, 'activate' ) );
register_deactivation_hook( __FILE__, array( Analytics::class, 'deactivate' ) );

add_action( 'plugins_loaded', array( Plugin::class, 'boot' ) );
