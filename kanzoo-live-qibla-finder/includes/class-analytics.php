<?php
/**
 * Anonymous aggregate analytics.
 *
 * Stores daily counters only: (day, metric) => count. No IP address, user ID,
 * coordinates, headings, user agent string or any per-visitor record is stored.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

namespace KanzooGlobal\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Daily aggregate counters, public increment endpoint and retention pruning.
 */
final class Analytics {

	public const DB_VERSION     = '1';
	public const DB_OPTION      = 'kzqf_db_version';
	public const CRON_HOOK      = 'kzqf_prune_analytics';
	public const REST_NAMESPACE = 'kzqf/v1';

	/** Set once the 1.0.x (slqf_) settings and statistics have been imported. */
	public const MIGRATED_OPTION = 'kzqf_legacy_migrated';

	/** Upper bound per metric per day, limits counter inflation by scripted abuse. */
	public const DAILY_CAP = 50000;

	/**
	 * Events the browser may report.
	 */
	public const EVENTS = array( 'tool_start', 'location_success', 'location_failure', 'compass_start', 'fallback', 'aligned' );

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_action( 'init', array( self::class, 'maybe_install' ) );
		add_action( 'rest_api_init', array( self::class, 'register_routes' ) );
		add_action( self::CRON_HOOK, array( self::class, 'prune' ) );
	}

	/**
	 * Counter table name.
	 */
	public static function table(): string {
		global $wpdb;
		return $wpdb->prefix . 'kzqf_stats';
	}

	/**
	 * Activation: create the table and schedule pruning.
	 */
	public static function activate(): void {
		self::install();
	}

	/**
	 * Deactivation: stop the pruning schedule. Data is kept until uninstall.
	 */
	public static function deactivate(): void {
		wp_clear_scheduled_hook( self::CRON_HOOK );
	}

	/**
	 * Create/upgrade the table when needed (covers multisite sites and updates).
	 */
	public static function maybe_install(): void {
		if ( get_option( self::DB_OPTION ) !== self::DB_VERSION ) {
			self::install();
		} elseif ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', self::CRON_HOOK );
		}
	}

	/**
	 * Create the counter table and schedule pruning.
	 */
	private static function install(): void {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$table   = self::table();
		$charset = $wpdb->get_charset_collate();

		dbDelta(
			"CREATE TABLE {$table} (
				day date NOT NULL,
				metric varchar(40) NOT NULL,
				count bigint(20) unsigned NOT NULL DEFAULT 0,
				PRIMARY KEY  (day,metric)
			) {$charset};"
		);

		// Autoloaded: maybe_install() reads it on every request.
		update_option( self::DB_OPTION, self::DB_VERSION, true );

		self::migrate_legacy();

		if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', self::CRON_HOOK );
		}
	}

	/**
	 * One-time import from the 1.0.x release (plugin folder "shariah-live-qibla-finder",
	 * slqf_ prefix). Data is copied, not moved, so deleting the old plugin afterwards
	 * (its uninstaller drops its own option and table) never touches this plugin's data.
	 */
	private static function migrate_legacy(): void {
		global $wpdb;

		if ( get_option( self::MIGRATED_OPTION ) ) {
			return;
		}

		$legacy_settings = get_option( 'slqf_settings' );
		if ( is_array( $legacy_settings ) && false === get_option( Settings::OPTION ) ) {
			add_option( Settings::OPTION, array_intersect_key( $legacy_settings, Settings::defaults() ) );
		}

		$legacy_table = $wpdb->prefix . 'slqf_stats';
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $legacy_table ) ) ) === $legacy_table ) {
			$table = self::table();
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			$wpdb->query( "INSERT IGNORE INTO {$table} (day, metric, count) SELECT day, metric, count FROM {$legacy_table}" );
		}

		update_option( self::MIGRATED_OPTION, 1, false );
	}

	/**
	 * Register the public increment endpoint.
	 */
	public static function register_routes(): void {
		register_rest_route(
			self::REST_NAMESPACE,
			'/event',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'handle_event' ),
				// Public by design: anonymous visitors report aggregate events. Input is a strict whitelist.
				'permission_callback' => '__return_true',
				'args'                => array(
					'event' => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => self::EVENTS,
					),
				),
			)
		);
	}

	/**
	 * Increment a counter for the reported event.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function handle_event( \WP_REST_Request $request ): \WP_REST_Response {
		$settings = Settings::get();

		if ( empty( $settings['analytics'] ) ) {
			return new \WP_REST_Response( null, 204 );
		}

		// Reject browser requests coming from other sites.
		$origin = $request->get_header( 'origin' );
		if ( $origin && wp_parse_url( $origin, PHP_URL_HOST ) !== wp_parse_url( home_url(), PHP_URL_HOST ) ) {
			return new \WP_REST_Response( null, 403 );
		}

		$event = (string) $request->get_param( 'event' );
		self::increment( $event );

		if ( 'tool_start' === $event ) {
			$agent = (string) $request->get_header( 'user_agent' );
			self::increment( 'device_' . self::device_category( $agent ) );
			self::increment( 'browser_' . self::browser_category( $agent ) );
		}

		$response = new \WP_REST_Response( null, 204 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Atomically increment today's counter for a metric.
	 *
	 * @param string $metric Metric key.
	 */
	public static function increment( string $metric ): void {
		global $wpdb;
		$table = self::table();

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->query(
			$wpdb->prepare(
				// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- $table is the plugin's own table name.
				"INSERT INTO {$table} (day, metric, count) VALUES (%s, %s, 1) ON DUPLICATE KEY UPDATE count = IF(count < %d, count + 1, count)",
				current_time( 'Y-m-d' ),
				substr( sanitize_key( $metric ), 0, 40 ),
				self::DAILY_CAP
			)
		);
	}

	/**
	 * Coarse device category derived from the user agent (never stored).
	 *
	 * @param string $agent User agent.
	 */
	public static function device_category( string $agent ): string {
		if ( preg_match( '/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i', $agent ) ) {
			return 'tablet';
		}
		if ( preg_match( '/Mobi|iPhone|iPod|Android/i', $agent ) ) {
			return 'mobile';
		}
		return 'desktop';
	}

	/**
	 * Coarse browser category derived from the user agent (never stored).
	 *
	 * @param string $agent User agent.
	 */
	public static function browser_category( string $agent ): string {
		$map = array(
			'samsung' => '/SamsungBrowser/i',
			'edge'    => '/Edg(e|A|iOS)?\//i',
			'firefox' => '/Firefox|FxiOS/i',
			'chrome'  => '/Chrome|CriOS/i',
			'safari'  => '/Safari/i',
		);
		foreach ( $map as $name => $pattern ) {
			if ( preg_match( $pattern, $agent ) ) {
				return $name;
			}
		}
		return 'other';
	}

	/**
	 * Sum counters per metric for the last N days (0 = everything retained).
	 *
	 * @param int $days Number of days including today.
	 * @return array<string, int>
	 */
	public static function totals( int $days = 0 ): array {
		global $wpdb;
		$table = self::table();

		if ( $days > 0 ) {
			$since = gmdate( 'Y-m-d', strtotime( current_time( 'Y-m-d' ) . ' -' . ( $days - 1 ) . ' days' ) );
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			$rows = $wpdb->get_results( $wpdb->prepare( "SELECT metric, SUM(count) AS total FROM {$table} WHERE day >= %s GROUP BY metric", $since ), ARRAY_A );
		} else {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			$rows = $wpdb->get_results( "SELECT metric, SUM(count) AS total FROM {$table} GROUP BY metric", ARRAY_A );
		}

		$totals = array();
		foreach ( (array) $rows as $row ) {
			$totals[ $row['metric'] ] = (int) $row['total'];
		}
		return $totals;
	}

	/**
	 * Delete counters older than the retention period.
	 */
	public static function prune(): void {
		global $wpdb;
		$table  = self::table();
		$days   = (int) Settings::get()['retention_days'];
		$cutoff = gmdate( 'Y-m-d', strtotime( current_time( 'Y-m-d' ) . ' -' . $days . ' days' ) );

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$wpdb->query( $wpdb->prepare( "DELETE FROM {$table} WHERE day < %s", $cutoff ) );
	}

	/**
	 * Delete all counters.
	 */
	public static function reset(): void {
		global $wpdb;
		$table = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$wpdb->query( "DELETE FROM {$table}" );
	}
}
