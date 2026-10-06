<?php
/**
 * Renders [qibla_finder] outside WordPress for the browser tests, using minimal stubs
 * for the WordPress functions the shortcode needs.
 *
 * Usage: php tests/render-shortcode.php [count] [query]
 *   count: number of finders (default 1)
 *   query: shortcode attributes as a URL query, e.g. 'title=Find+the+Qibla&header=no'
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
	function _x( $text ) {
		return $text;
	}
	function __( $text ) {
		return $text;
	}
	function esc_html( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES );
	}
	function esc_html__( $text ) {
		return esc_html( $text );
	}
	function sanitize_text_field( $text ) {
		return trim( wp_strip_all_tags( (string) $text ) );
	}
	function wp_strip_all_tags( $text ) {
		return strip_tags( $text ); // phpcs:ignore WordPress.WP.AlternativeFunctions.strip_tags_strip_tags
	}
	function shortcode_atts( $pairs, $atts ) {
		return array_merge( $pairs, array_intersect_key( (array) $atts, $pairs ) );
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
	require $dir . 'class-block.php';

	$count = max( 1, (int) ( $argv[1] ?? 1 ) );
	$atts  = array();
	parse_str( $argv[2] ?? '', $atts );
	for ( $n = 0; $n < $count; $n++ ) {
		echo \KanzooGlobal\LiveQiblaFinder\Shortcode::render( $atts ), "\n";
	}
}
