<?php
/**
 * Plugin settings (WordPress Settings API).
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Stores, sanitizes and registers the plugin options.
 */
final class Settings {

	public const OPTION = 'kzqf_settings';
	public const GROUP  = 'kzqf_settings_group';
	public const PAGE   = 'kzqf';

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_action( 'admin_init', array( self::class, 'register' ) );
	}

	/**
	 * Default values.
	 *
	 * @return array<string, int|float>
	 */
	public static function defaults(): array {
		return array(
			'kaaba_lat'        => 21.4225,
			'kaaba_lng'        => 39.8262,
			'tolerance'        => 5,
			'show_heading'     => 1,
			'show_bearing'     => 1,
			'show_calibration' => 1,
			'analytics'        => 1,
			'retention_days'   => 90,
			'nominatim'        => 0,
		);
	}

	/**
	 * Current settings merged with defaults.
	 *
	 * @return array<string, int|float>
	 */
	public static function get(): array {
		$saved = get_option( self::OPTION, array() );
		return array_merge( self::defaults(), is_array( $saved ) ? $saved : array() );
	}

	/**
	 * Register the option, section and fields.
	 */
	public static function register(): void {
		register_setting(
			self::GROUP,
			self::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( self::class, 'sanitize' ),
				'default'           => self::defaults(),
			)
		);

		add_settings_section( 'kzqf_main', __( 'Qibla settings', 'kanzoo-live-qibla-finder' ), '__return_false', self::PAGE );
		add_settings_section( 'kzqf_privacy', __( 'Location search and analytics', 'kanzoo-live-qibla-finder' ), '__return_false', self::PAGE );

		$fields = array(
			'kaaba_lat'        => array(
				'kzqf_main',
				__( 'Kaaba latitude', 'kanzoo-live-qibla-finder' ),
				'number',
				array(
					'min'  => -90,
					'max'  => 90,
					'step' => '0.0001',
				),
			),
			'kaaba_lng'        => array(
				'kzqf_main',
				__( 'Kaaba longitude', 'kanzoo-live-qibla-finder' ),
				'number',
				array(
					'min'  => -180,
					'max'  => 180,
					'step' => '0.0001',
				),
			),
			'tolerance'        => array(
				'kzqf_main',
				__( 'Alignment tolerance (degrees)', 'kanzoo-live-qibla-finder' ),
				'number',
				array(
					'min'  => 1,
					'max'  => 20,
					'step' => '1',
				),
			),
			'show_heading'     => array( 'kzqf_main', __( 'Show current heading', 'kanzoo-live-qibla-finder' ), 'checkbox', array() ),
			'show_bearing'     => array( 'kzqf_main', __( 'Show Qibla bearing', 'kanzoo-live-qibla-finder' ), 'checkbox', array() ),
			'show_calibration' => array( 'kzqf_main', __( 'Show calibration guidance', 'kanzoo-live-qibla-finder' ), 'checkbox', array() ),
			'nominatim'        => array( 'kzqf_privacy', __( 'OpenStreetMap place search', 'kanzoo-live-qibla-finder' ), 'checkbox', array( 'desc' => __( 'When a typed place is not in the built-in city list, look it up with OpenStreetMap Nominatim. The typed text is sent from the visitor\'s browser to nominatim.openstreetmap.org. Off by default.', 'kanzoo-live-qibla-finder' ) ) ),
			'analytics'        => array( 'kzqf_privacy', __( 'Anonymous analytics', 'kanzoo-live-qibla-finder' ), 'checkbox', array( 'desc' => __( 'Daily aggregate counters only. No IP addresses, locations, headings or identifiers are stored.', 'kanzoo-live-qibla-finder' ) ) ),
			'retention_days'   => array(
				'kzqf_privacy',
				__( 'Analytics retention (days)', 'kanzoo-live-qibla-finder' ),
				'number',
				array(
					'min'  => 7,
					'max'  => 730,
					'step' => '1',
				),
			),
		);

		foreach ( $fields as $key => $field ) {
			add_settings_field(
				'kzqf_' . $key,
				$field[1],
				array( self::class, 'render_field' ),
				self::PAGE,
				$field[0],
				array_merge(
					$field[3],
					array(
						'key'       => $key,
						'type'      => $field[2],
						'label_for' => 'kzqf_' . $key,
					)
				)
			);
		}
	}

	/**
	 * Render one settings field.
	 *
	 * @param array<string, mixed> $args Field arguments.
	 */
	public static function render_field( array $args ): void {
		$settings = self::get();
		$key      = (string) $args['key'];
		$name     = self::OPTION . '[' . $key . ']';
		$id       = 'kzqf_' . $key;

		if ( 'checkbox' === $args['type'] ) {
			printf(
				'<input type="checkbox" id="%1$s" name="%2$s" value="1" %3$s />',
				esc_attr( $id ),
				esc_attr( $name ),
				checked( 1, (int) $settings[ $key ], false )
			);
		} else {
			printf(
				'<input type="number" class="small-text" id="%1$s" name="%2$s" value="%3$s" min="%4$s" max="%5$s" step="%6$s" />',
				esc_attr( $id ),
				esc_attr( $name ),
				esc_attr( (string) $settings[ $key ] ),
				esc_attr( (string) $args['min'] ),
				esc_attr( (string) $args['max'] ),
				esc_attr( (string) $args['step'] )
			);
		}

		if ( ! empty( $args['desc'] ) ) {
			printf( '<p class="description">%s</p>', esc_html( (string) $args['desc'] ) );
		}
	}

	/**
	 * Validate and sanitize submitted settings.
	 *
	 * @param mixed $input Raw submitted value.
	 * @return array<string, int|float>
	 */
	public static function sanitize( $input ): array {
		$input    = is_array( $input ) ? $input : array();
		$defaults = self::defaults();
		$current  = self::get();
		$clean    = array();

		$floats = array(
			'kaaba_lat' => array( -90.0, 90.0 ),
			'kaaba_lng' => array( -180.0, 180.0 ),
		);
		foreach ( $floats as $key => $range ) {
			$value = isset( $input[ $key ] ) ? filter_var( wp_unslash( $input[ $key ] ), FILTER_VALIDATE_FLOAT ) : false;
			if ( false === $value || $value < $range[0] || $value > $range[1] ) {
				add_settings_error( self::OPTION, 'kzqf_' . $key, __( 'Kaaba coordinates must be valid latitude/longitude values. The previous value was kept.', 'kanzoo-live-qibla-finder' ) );
				$value = $current[ $key ];
			}
			$clean[ $key ] = round( (float) $value, 6 );
		}

		$ints = array(
			'tolerance'      => array( 1, 20 ),
			'retention_days' => array( 7, 730 ),
		);
		foreach ( $ints as $key => $range ) {
			$value         = isset( $input[ $key ] ) ? absint( $input[ $key ] ) : $defaults[ $key ];
			$clean[ $key ] = min( $range[1], max( $range[0], $value ) );
		}

		foreach ( array( 'show_heading', 'show_bearing', 'show_calibration', 'analytics', 'nominatim' ) as $key ) {
			$clean[ $key ] = empty( $input[ $key ] ) ? 0 : 1;
		}

		return $clean;
	}
}
