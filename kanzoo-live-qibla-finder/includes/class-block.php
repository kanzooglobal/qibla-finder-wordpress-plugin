<?php
/**
 * "Qibla Finder" block for the block editor.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the kanzoo/qibla-finder block. It is a dynamic block: the markup comes from the
 * same renderer as the [qibla_finder] shortcode, so both always behave the same.
 */
final class Block {

	public const NAME = 'kanzoo/qibla-finder';

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_action( 'init', array( self::class, 'register' ) );
	}

	/**
	 * Register the block from blocks/qibla-finder/block.json.
	 */
	public static function register(): void {
		$type = register_block_type(
			Plugin::path( 'blocks/qibla-finder' ),
			array( 'render_callback' => array( self::class, 'render' ) )
		);
		if ( ! $type instanceof \WP_Block_Type ) {
			return;
		}

		// Editor strings ship with the plugin (languages/*.json), not only in wp-content/languages.
		$handles = property_exists( $type, 'editor_script_handles' ) ? (array) $type->editor_script_handles : array( $type->editor_script );
		foreach ( array_filter( $handles ) as $handle ) {
			wp_set_script_translations( $handle, TEXT_DOMAIN, Plugin::path( 'languages' ) );
		}
	}

	/**
	 * Server-side render, used on the front end and for the editor preview.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	public static function render( array $attributes ): string {
		$finder = Shortcode::finder(
			array(
				'title'       => isset( $attributes['title'] ) ? sanitize_text_field( (string) $attributes['title'] ) : '',
				'show_header' => ! isset( $attributes['showHeader'] ) || (bool) $attributes['showHeader'],
			)
		);

		return '<div ' . get_block_wrapper_attributes() . '>' . $finder . '</div>';
	}
}
