<?php
/**
 * [qibla_finder] shortcode and conditional asset loading.
 *
 * @package ShariahBoard\LiveQiblaFinder
 */

namespace ShariahBoard\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the shortcode and enqueues assets only where it is used.
 */
final class Shortcode {

	public const TAG = 'qibla_finder';

	/**
	 * Whether the finder was already rendered on this request (one instance per page).
	 *
	 * @var bool
	 */
	private static bool $rendered = false;

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_shortcode( self::TAG, array( self::class, 'render' ) );
		add_action( 'wp_enqueue_scripts', array( self::class, 'register_assets' ) );
	}

	/**
	 * Register assets everywhere, enqueue early only when the current post visibly contains the shortcode.
	 * Pages built with Elementor (or template files) are covered by enqueueing inside render().
	 */
	public static function register_assets(): void {
		$css = 'assets/css/qibla-finder.css';
		wp_register_style( 'slqf', Plugin::url( $css ), array(), self::version( $css ) );

		$scripts = array(
			'slqf-compass'     => array( 'assets/js/compass.js', array() ),
			'slqf-location'    => array( 'assets/js/location.js', array() ),
			'slqf-permissions' => array( 'assets/js/permissions.js', array() ),
			'slqf-ui'          => array( 'assets/js/ui.js', array( 'slqf-compass' ) ),
			'slqf'             => array( 'assets/js/qibla-finder.js', array( 'slqf-compass', 'slqf-location', 'slqf-permissions', 'slqf-ui' ) ),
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

		$post = get_post();
		if ( is_singular() && $post instanceof \WP_Post && has_shortcode( $post->post_content, self::TAG ) ) {
			self::enqueue();
		}
	}

	/**
	 * Enqueue the registered assets.
	 */
	private static function enqueue(): void {
		wp_enqueue_style( 'slqf' );
		wp_enqueue_script( 'slqf' );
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
			'slqf_heading_reference',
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
			'turnRight'          => __( 'Turn %d° right', 'shariah-live-qibla-finder' ),
			/* translators: %d: degrees */
			'turnLeft'           => __( 'Turn %d° left', 'shariah-live-qibla-finder' ),
			'aligned'            => __( 'You are facing Qibla', 'shariah-live-qibla-finder' ),
			'alignedLost'        => __( 'No longer facing Qibla', 'shariah-live-qibla-finder' ),
			'holdSteady'         => __( 'Hold steady', 'shariah-live-qibla-finder' ),
			/* translators: %d: degrees */
			'degrees'            => __( '%d°', 'shariah-live-qibla-finder' ),
			'locating'           => __( 'Finding your location…', 'shariah-live-qibla-finder' ),
			'locatingPrompt'     => __( 'Please allow location access when your browser asks.', 'shariah-live-qibla-finder' ),
			'calculating'        => __( 'Calculating Qibla direction…', 'shariah-live-qibla-finder' ),
			'startingCompass'    => __( 'Starting compass…', 'shariah-live-qibla-finder' ),
			'searching'          => __( 'Searching for your location…', 'shariah-live-qibla-finder' ),
			'liveReady'          => __( 'Live compass started. Hold your phone flat and follow the arrow.', 'shariah-live-qibla-finder' ),
			'fallbackReady'      => __( 'Qibla direction calculated. Live compass is not available.', 'shariah-live-qibla-finder' ),
			'errDenied'          => __( 'Location access was denied. You can allow it in your browser settings and try again, or enter your city below.', 'shariah-live-qibla-finder' ),
			'errUnavailable'     => __( 'Your location is currently unavailable. Enter your city below.', 'shariah-live-qibla-finder' ),
			'errTimeout'         => __( 'Finding your location took too long. Enter your city below or try again.', 'shariah-live-qibla-finder' ),
			'errInsecure'        => __( 'Location needs a secure (HTTPS) connection. Enter your city below.', 'shariah-live-qibla-finder' ),
			'errUnsupported'     => __( 'Your browser does not support location. Enter your city below.', 'shariah-live-qibla-finder' ),
			'errEmpty'           => __( 'Please enter a city or location.', 'shariah-live-qibla-finder' ),
			'errNotFound'        => __( 'We could not find that place. Try a nearby larger city, or type "City, Country".', 'shariah-live-qibla-finder' ),
			'errSearch'          => __( 'Place search is unavailable right now. Try a nearby larger city from the list.', 'shariah-live-qibla-finder' ),
			'errGeneric'         => __( 'Something went wrong. Please try again.', 'shariah-live-qibla-finder' ),
			'noSensor'           => __( 'Your device or browser does not provide compass readings.', 'shariah-live-qibla-finder' ),
			'sensorDenied'       => __( 'Motion and orientation access was denied. Reload the page and tap Allow to use the live compass.', 'shariah-live-qibla-finder' ),
			'sensorNeedsTap'     => __( 'Tap "Enable live compass" to allow compass access.', 'shariah-live-qibla-finder' ),
			'noReadings'         => __( 'No compass readings were received from this device.', 'shariah-live-qibla-finder' ),
			/* translators: %d: degrees */
			'fallbackTrue'       => __( 'Your Qibla direction is %d° from true north.', 'shariah-live-qibla-finder' ),
			/* translators: %d: degrees */
			'fallbackMagnetic'   => __( 'On a magnetic compass (or a compass app set to magnetic north), align to about %d°.', 'shariah-live-qibla-finder' ),
			'usingGps'           => __( 'Using your current location.', 'shariah-live-qibla-finder' ),
			/* translators: %s: place name */
			'usingPlace'         => __( 'Using: %s', 'shariah-live-qibla-finder' ),
			/* translators: %d: kilometres */
			'lowAccuracy'        => __( 'Your location is approximate (about %d km). The direction is still close, but GPS gives the best result.', 'shariah-live-qibla-finder' ),
			'nearKaaba'          => __( 'You are very close to the Kaaba, so a compass direction may not be meaningful here.', 'shariah-live-qibla-finder' ),
			'tilted'             => __( 'Hold your phone flat for an accurate reading.', 'shariah-live-qibla-finder' ),
			'interference'       => __( 'Compass readings look unstable. Move away from metal objects and electronics, then move your phone in a figure-8 motion.', 'shariah-live-qibla-finder' ),
			'landscape'          => __( 'For best results, hold your phone upright in portrait mode, lying flat.', 'shariah-live-qibla-finder' ),
		);
	}

	/**
	 * Render the shortcode.
	 *
	 * @return string
	 */
	public static function render(): string {
		if ( self::$rendered ) {
			return '<!-- Live Qibla Finder: only one finder is shown per page. -->';
		}
		self::$rendered = true;

		if ( ! wp_script_is( 'slqf', 'registered' ) ) {
			self::register_assets();
		}
		self::enqueue();

		$config   = self::config();
		$settings = Settings::get();
		$uid      = wp_unique_id( 'slqf-' );
		$svg_file = Plugin::path( 'assets/images/compass.svg' );
		$svg      = is_readable( $svg_file ) ? (string) file_get_contents( $svg_file ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

		ob_start();
		include Plugin::path( 'templates/qibla-finder.php' );
		return (string) ob_get_clean();
	}
}
