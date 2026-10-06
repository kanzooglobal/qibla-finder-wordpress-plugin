<?php
/**
 * Renders [qibla_finder] outside WordPress for the browser tests, using minimal stubs
 * for the WordPress functions the shortcode needs.
 *
 * Usage: php tests/render-shortcode.php [count]   (count = number of finders, default 1)
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder {
	const VERSION         = 'test';
	const TEXT_DOMAIN     = 'kanzoo-live-qibla-finder';
	const PLUGIN_FILE     = __DIR__ . '/../kanzoo-live-qibla-finder/kanzoo-live-qibla-finder.php';
	const WMM_VALID_UNTIL = 2030;
}

namespace {
	define( 'ABSPATH', __DIR__ . '/' );

	function add_action() {}
	function add_filter() {}
	function add_shortcode() {}
	function apply_filters( $tag, $value ) {
		return $value;
	}
	function get_option( $name, $fallback = false ) {
		return $fallback;
	}
	function __( $text ) {
		return $text;
	}
	function esc_html_e( $text ) {
		echo htmlspecialchars( $text, ENT_QUOTES );
	}
	function esc_attr_e( $text ) {
		echo htmlspecialchars( $text, ENT_QUOTES );
	}
	function esc_attr( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES );
	}
	function esc_url_raw( $url ) {
		return $url;
	}
	function rest_url( $path ) {
		return '/wp-json/' . $path;
	}
	function determine_locale() {
		return 'en_US';
	}
	function wp_unique_id( $prefix ) {
		static $i = 0;
		return $prefix . ( ++$i );
	}
	function wp_json_encode( $value ) {
		return json_encode( $value );
	}
	function plugins_url( $path ) {
		return '/plugin/' . $path;
	}
	function plugin_dir_path( $file ) {
		return dirname( $file ) . '/';
	}
	function wp_script_is() {
		return true;
	}
	function wp_enqueue_style() {}
	function wp_enqueue_script() {}

	$dir = __DIR__ . '/../kanzoo-live-qibla-finder/includes/';
	require $dir . 'class-settings.php';
	require $dir . 'class-analytics.php';
	require $dir . 'class-plugin.php';
	require $dir . 'class-shortcode.php';

	$count = max( 1, (int) ( $argv[1] ?? 1 ) );
	for ( $n = 0; $n < $count; $n++ ) {
		echo \KanzooGlobal\LiveQiblaFinder\Shortcode::render(), "\n";
	}
}
