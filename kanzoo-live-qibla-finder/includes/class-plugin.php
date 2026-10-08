<?php
/**
 * Plugin bootstrap.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Wires all plugin modules to WordPress hooks.
 */
final class Plugin {

	/**
	 * Whether boot() already ran.
	 *
	 * @var bool
	 */
	private static bool $booted = false;

	/**
	 * Register hooks for every module. Runs on plugins_loaded.
	 */
	public static function boot(): void {
		if ( self::$booted ) {
			return;
		}
		self::$booted = true;

		add_action( 'init', array( self::class, 'load_textdomain' ) );

		Settings::init();
		Analytics::init();
		Shortcode::init();
		Block::init();
		Compat::init();

		if ( is_admin() ) {
			Admin::init();
		}
	}

	/**
	 * Load translations from /languages.
	 */
	public static function load_textdomain(): void {
		load_plugin_textdomain( TEXT_DOMAIN, false, dirname( plugin_basename( PLUGIN_FILE ) ) . '/languages' );
	}

	/**
	 * Public URL of a plugin file.
	 *
	 * @param string $path Path relative to the plugin root.
	 */
	public static function url( string $path ): string {
		return plugins_url( $path, PLUGIN_FILE );
	}

	/**
	 * Absolute filesystem path of a plugin file.
	 *
	 * @param string $path Path relative to the plugin root.
	 */
	public static function path( string $path ): string {
		return plugin_dir_path( PLUGIN_FILE ) . ltrim( $path, '/' );
	}
}
