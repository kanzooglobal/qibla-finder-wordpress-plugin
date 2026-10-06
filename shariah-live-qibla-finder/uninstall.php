<?php
/**
 * Uninstall: remove settings, statistics table and scheduled events.
 *
 * @package ShariahBoard\LiveQiblaFinder
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/**
 * Remove plugin data for the current site.
 */
function slqf_uninstall_site(): void {
	global $wpdb;

	delete_option( 'slqf_settings' );
	delete_option( 'slqf_db_version' );
	wp_clear_scheduled_hook( 'slqf_prune_analytics' );

	$table = $wpdb->prefix . 'slqf_stats';
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.SchemaChange
	$wpdb->query( "DROP TABLE IF EXISTS {$table}" );
}

if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $slqf_site_id ) {
		switch_to_blog( (int) $slqf_site_id );
		slqf_uninstall_site();
		restore_current_blog();
	}
} else {
	slqf_uninstall_site();
}
