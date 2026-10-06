<?php
/**
 * Uninstall: remove settings, statistics table and scheduled events.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/**
 * Remove plugin data for the current site.
 */
function kzqf_uninstall_site(): void {
	global $wpdb;

	delete_option( 'kzqf_settings' );
	delete_option( 'kzqf_db_version' );
	delete_option( 'kzqf_legacy_migrated' );
	wp_clear_scheduled_hook( 'kzqf_prune_analytics' );

	$table = $wpdb->prefix . 'kzqf_stats';
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.SchemaChange
	$wpdb->query( "DROP TABLE IF EXISTS {$table}" );
}

if ( is_multisite() ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $kzqf_site_id ) {
		switch_to_blog( (int) $kzqf_site_id );
		kzqf_uninstall_site();
		restore_current_blog();
	}
} else {
	kzqf_uninstall_site();
}
