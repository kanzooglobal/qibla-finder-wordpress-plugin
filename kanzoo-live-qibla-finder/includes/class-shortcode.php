<?php
/**
 * [qibla_finder] shortcode, the shared finder renderer and conditional asset loading.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the shortcode, renders finders (for the shortcode and the block) and enqueues
 * assets only where a finder is used.
 */
final class Shortcode {

	public const TAG = 'qibla_finder';

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_shortcode( self::TAG, array( self::class, 'render' ) );
		// Registered on init so the block editor can use the stylesheet for its preview.
		add_action( 'init', array( self::class, 'register_assets' ) );
		add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue_early' ) );
	}

	/**
	 * Register the stylesheet and scripts. They are enqueued only where a finder is rendered.
	 */
	public static function register_assets(): void {
		$css = 'assets/css/qibla-finder.css';
		wp_register_style( 'kzqf', Plugin::url( $css ), array(), self::version( $css ) );

		$scripts = array(
			'kzqf-compass'     => array( 'assets/js/compass.js', array() ),
			'kzqf-location'    => array( 'assets/js/location.js', array() ),
			'kzqf-permissions' => array( 'assets/js/permissions.js', array() ),
			'kzqf-ui'          => array( 'assets/js/ui.js', array( 'kzqf-compass' ) ),
			'kzqf'             => array( 'assets/js/qibla-finder.js', array( 'kzqf-compass', 'kzqf-location', 'kzqf-permissions', 'kzqf-ui' ) ),
		);
		foreach ( $scripts as $handle => $script ) {
			wp_register_script(
				$handle,
				Plugin::url( $script[0] ),
				$script[1],
				self::version( $script[0] ),
				array(
					'in_footer' => true,
					'strategy'  => 'defer',
				)
			);
		}
	}

	/**
	 * Enqueue in the page head when the current post visibly contains the shortcode or block.
	 * Anything else (Elementor, widgets, template files) is covered by enqueueing in finder().
	 */
	public static function enqueue_early(): void {
		$post = get_post();
		if ( is_singular() && $post instanceof \WP_Post && ( has_shortcode( $post->post_content, self::TAG ) || has_block( Block::NAME, $post ) ) ) {
			self::enqueue();
		}
	}

	/**
	 * Enqueue the registered assets.
	 */
	private static function enqueue(): void {
		wp_enqueue_style( 'kzqf' );
		wp_enqueue_script( 'kzqf' );
	}

	/**
	 * Asset version: plugin version plus file modification time for cache busting.
	 *
	 * @param string $path Relative asset path.
	 */
	private static function version( string $path ): string {
		$mtime = @filemtime( Plugin::path( $path ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
		return VERSION . ( $mtime ? '.' . $mtime : '' );
	}

	/**
	 * Configuration passed to the browser through a data attribute (no global JS variables).
	 *
	 * @return array<string, mixed>
	 */
	private static function config(): array {
		$s = Settings::get();

		/**
		 * Heading reference reported by each browser heading source: 'magnetic' or 'true'.
		 * Declination is added only to sources marked 'magnetic', so it can never be applied twice.
		 * Override only if physical-device testing shows a platform reports true north.
		 *
		 * @param array{ios: string, absolute: string} $reference Reference per source.
		 */
		$reference = (array) apply_filters(
			'kzqf_heading_reference',
			array(
				'ios'      => 'magnetic',
				'absolute' => 'magnetic',
			)
		);
		foreach ( array( 'ios', 'absolute' ) as $source ) {
			$reference[ $source ] = ( isset( $reference[ $source ] ) && 'true' === $reference[ $source ] ) ? 'true' : 'magnetic';
		}

		return array(
			'kaaba'      => array(
				'lat' => (float) $s['kaaba_lat'],
				'lng' => (float) $s['kaaba_lng'],
			),
			'tolerance'  => (int) $s['tolerance'],
			'show'       => array(
				'heading'     => (bool) $s['show_heading'],
				'bearing'     => (bool) $s['show_bearing'],
				'calibration' => (bool) $s['show_calibration'],
			),
			'analytics'  => (bool) $s['analytics'],
			'restUrl'    => esc_url_raw( rest_url( Analytics::REST_NAMESPACE . '/event' ) ),
			'nominatim'  => (bool) $s['nominatim'],
			'language'   => str_replace( '_', '-', determine_locale() ),
			'headingRef' => array(
				'ios'      => $reference['ios'],
				'absolute' => $reference['absolute'],
			),
			'i18n'       => self::strings(),
		);
	}

	/**
	 * Translatable strings used by the JavaScript.
	 *
	 * @return array<string, string>
	 */
	private static function strings(): array {
		return array(
			/* translators: %d: degrees */
			'turnRight'        => __( 'Turn %d° right', 'kanzoo-live-qibla-finder' ),
			/* translators: %d: degrees */
			'turnLeft'         => __( 'Turn %d° left', 'kanzoo-live-qibla-finder' ),
			'aligned'          => __( 'You are facing Qibla', 'kanzoo-live-qibla-finder' ),
			'alignedLost'      => __( 'No longer facing Qibla', 'kanzoo-live-qibla-finder' ),
			'holdSteady'       => __( 'Hold steady', 'kanzoo-live-qibla-finder' ),
			/* translators: %d: degrees */
			'degrees'          => __( '%d°', 'kanzoo-live-qibla-finder' ),
			'locating'         => __( 'Finding your location…', 'kanzoo-live-qibla-finder' ),
			'locatingPrompt'   => __( 'Please allow location access when your browser asks.', 'kanzoo-live-qibla-finder' ),
			'calculating'      => __( 'Calculating Qibla direction…', 'kanzoo-live-qibla-finder' ),
			'startingCompass'  => __( 'Starting compass…', 'kanzoo-live-qibla-finder' ),
			'searching'        => __( 'Searching for your location…', 'kanzoo-live-qibla-finder' ),
			'liveReady'        => __( 'Live compass started. Hold your phone flat and follow the arrow.', 'kanzoo-live-qibla-finder' ),
			'fallbackReady'    => __( 'Qibla direction calculated. Live compass is not available.', 'kanzoo-live-qibla-finder' ),
			'errDenied'        => __( 'Location access was denied. You can allow it in your browser settings and try again, or enter your city below.', 'kanzoo-live-qibla-finder' ),
			'errUnavailable'   => __( 'Your location is currently unavailable. Enter your city below.', 'kanzoo-live-qibla-finder' ),
			'errTimeout'       => __( 'Finding your location took too long. Enter your city below or try again.', 'kanzoo-live-qibla-finder' ),
			'errInsecure'      => __( 'Location needs a secure (HTTPS) connection. Enter your city below.', 'kanzoo-live-qibla-finder' ),
			'errUnsupported'   => __( 'Your browser does not support location. Enter your city below.', 'kanzoo-live-qibla-finder' ),
			'errEmpty'         => __( 'Please enter a city or location.', 'kanzoo-live-qibla-finder' ),
			'errNotFound'      => __( 'We could not find that place. Try a nearby larger city, or type "City, Country".', 'kanzoo-live-qibla-finder' ),
			'errSearch'        => __( 'Place search is unavailable right now. Try a nearby larger city from the list.', 'kanzoo-live-qibla-finder' ),
			'errGeneric'       => __( 'Something went wrong. Please try again.', 'kanzoo-live-qibla-finder' ),
			'noSensor'         => __( 'Your device or browser does not provide compass readings.', 'kanzoo-live-qibla-finder' ),
			'sensorDenied'     => __( 'Motion and orientation access was denied. To use the live compass, reload the page and tap Allow. If you are not asked again, close and reopen your browser first.', 'kanzoo-live-qibla-finder' ),
			'desktopFallback'  => __( 'Use the direction below with a compass, or open this page on your phone for the live compass.', 'kanzoo-live-qibla-finder' ),
			'sensorNeedsTap'   => __( 'Tap "Enable live compass" to allow compass access.', 'kanzoo-live-qibla-finder' ),
			'noReadings'       => __( 'No compass readings were received from this device.', 'kanzoo-live-qibla-finder' ),
			'noHeading'        => __( 'Your phone did not report a compass direction. Moving it slowly in a figure-8 motion can help.', 'kanzoo-live-qibla-finder' ),
			'keepTrying'       => __( 'The live compass will start by itself if readings arrive.', 'kanzoo-live-qibla-finder' ),
			'compassSlow'      => __( 'Waiting for the compass… If nothing happens, move your phone slowly in a figure-8 motion.', 'kanzoo-live-qibla-finder' ),
			'compassCalibrate' => __( 'Your phone\'s compass has not given a direction yet. Move your phone slowly in a figure-8 motion.', 'kanzoo-live-qibla-finder' ),
			'sensorInsecure'   => __( 'The live compass only works when this page is opened with a secure https:// address.', 'kanzoo-live-qibla-finder' ),
			'inAppBrowser'     => __( 'If you opened this page inside another app, such as Facebook or Instagram, open it in Safari or Chrome instead.', 'kanzoo-live-qibla-finder' ),
			/* translators: %d: degrees */
			'fallbackTrue'     => __( 'Your Qibla direction is %d° from true north.', 'kanzoo-live-qibla-finder' ),
			/* translators: %d: degrees */
			'fallbackMagnetic' => __( 'On a magnetic compass (or a compass app set to magnetic north), align to about %d°.', 'kanzoo-live-qibla-finder' ),
			'usingGps'         => __( 'Using your current location.', 'kanzoo-live-qibla-finder' ),
			/* translators: %s: place name */
			'usingPlace'       => __( 'Using: %s', 'kanzoo-live-qibla-finder' ),
			/* translators: %d: kilometres */
			'lowAccuracy'      => __( 'Your location is approximate (about %d km). The direction is still close, but GPS gives the best result.', 'kanzoo-live-qibla-finder' ),
			'nearKaaba'        => __( 'You are very close to the Kaaba, so a compass direction may not be meaningful here.', 'kanzoo-live-qibla-finder' ),
			'tilted'           => __( 'Hold your phone flat for an accurate reading.', 'kanzoo-live-qibla-finder' ),
			'interference'     => __( 'Compass readings look unstable. Move away from metal objects and electronics, then move your phone in a figure-8 motion.', 'kanzoo-live-qibla-finder' ),
			'landscape'        => __( 'For best results, hold your phone upright in portrait mode, lying flat.', 'kanzoo-live-qibla-finder' ),
		);
	}

	/**
	 * Replace the dial's N/E/S/W letters with the translated compass points.
	 *
	 * @param string $svg Compass SVG markup.
	 */
	private static function localize_compass( string $svg ): string {
		$points = array(
			'N' => _x( 'N', 'compass point on the dial: north, one letter', 'kanzoo-live-qibla-finder' ),
			'E' => _x( 'E', 'compass point on the dial: east, one letter', 'kanzoo-live-qibla-finder' ),
			'S' => _x( 'S', 'compass point on the dial: south, one letter', 'kanzoo-live-qibla-finder' ),
			'W' => _x( 'W', 'compass point on the dial: west, one letter', 'kanzoo-live-qibla-finder' ),
		);
		foreach ( $points as $letter => $label ) {
			$svg = (string) preg_replace_callback(
				'#(<text class="kzqf-svg__cardinal[^"]*"[^>]*>)' . $letter . '(</text>)#',
				static function ( array $m ) use ( $label ): string {
					return $m[1] . esc_html( $label ) . $m[2];
				},
				$svg,
				1
			);
		}
		return $svg;
	}

	/**
	 * Render the shortcode: [qibla_finder title="..." header="no"].
	 *
	 * @param array<string, string>|string $atts Shortcode attributes ('' when none are given).
	 * @return string
	 */
	public static function render( $atts = array() ): string {
		$atts = shortcode_atts(
			array(
				'title'  => '',
				'header' => 'yes',
			),
			is_array( $atts ) ? $atts : array(),
			self::TAG
		);

		return self::finder(
			array(
				'title'       => sanitize_text_field( (string) $atts['title'] ),
				'show_header' => ! in_array( strtolower( trim( (string) $atts['header'] ) ), array( 'no', 'false', '0', 'off', 'hide' ), true ),
			)
		);
	}

	/**
	 * Render one finder. Used by the shortcode and the block.
	 *
	 * @param array{title?: string, show_header?: bool} $args Title override ('' = default) and whether to show the header.
	 * @return string
	 */
	public static function finder( array $args = array() ): string {
		// Every call renders a complete, independent finder (unique element IDs, one JS
		// controller per element). A "first call only" limit would let any earlier
		// do_shortcode()/the_content pass in the same request (SEO descriptions,
		// related posts, page builders) swallow the visible finder.
		if ( ! wp_script_is( 'kzqf', 'registered' ) ) {
			self::register_assets();
		}
		self::enqueue();

		$config      = self::config();
		$settings    = Settings::get();
		$uid         = wp_unique_id( 'kzqf-' );
		$title       = isset( $args['title'] ) && '' !== trim( (string) $args['title'] ) ? trim( (string) $args['title'] ) : __( 'Qibla Finder', 'kanzoo-live-qibla-finder' );
		$show_header = ! isset( $args['show_header'] ) || (bool) $args['show_header'];
		$svg_file    = Plugin::path( 'assets/images/compass.svg' );
		$svg         = is_readable( $svg_file ) ? self::localize_compass( (string) file_get_contents( $svg_file ) ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

		ob_start();
		include Plugin::path( 'templates/qibla-finder.php' );
		return (string) ob_get_clean();
	}
}
