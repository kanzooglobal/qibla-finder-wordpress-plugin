<?php
/**
 * Compatibility with performance plugins.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Keeps the finder's scripts out of "delay JavaScript until user interaction" features.
 *
 * When delayed, the first tap on "Find My Qibla" only loads the scripts and does nothing, and on
 * iPhone the tap those plugins replay afterwards is not accepted for the motion permission prompt.
 */
final class Compat {

	/** Matches the src of every finder script. */
	private const SCRIPT_PATH = 'kanzoo-live-qibla-finder/assets/js/';

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_filter( 'rocket_delay_js_exclusions', array( self::class, 'exclude_scripts' ) );      // WP Rocket.
		add_filter( 'perfmatters_delay_js_exclusions', array( self::class, 'exclude_scripts' ) ); // Perfmatters.
		add_filter( 'litespeed_optm_js_defer_exc', array( self::class, 'exclude_scripts' ) );     // LiteSpeed Cache (deferred and delayed JS).
	}

	/**
	 * Add the finder's script path to a plugin's exclusion list.
	 *
	 * @param mixed $patterns Existing exclusion patterns.
	 * @return array<int, string>
	 */
	public static function exclude_scripts( $patterns ): array {
		$patterns   = is_array( $patterns ) ? $patterns : array();
		$patterns[] = self::SCRIPT_PATH;
		return $patterns;
	}
}
