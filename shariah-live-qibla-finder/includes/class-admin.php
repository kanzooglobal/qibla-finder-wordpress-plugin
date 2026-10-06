<?php
/**
 * Admin page: settings and anonymous statistics.
 *
 * @package ShariahBoard\LiveQiblaFinder
 */

namespace ShariahBoard\LiveQiblaFinder;

defined( 'ABSPATH' ) || exit;

/**
 * Settings → Qibla Finder page.
 */
final class Admin {

	public const CAPABILITY   = 'manage_options';
	public const RESET_ACTION = 'slqf_reset_stats';

	/**
	 * Page hook suffix.
	 *
	 * @var string
	 */
	private static string $hook = '';

	/**
	 * Hook registration.
	 */
	public static function init(): void {
		add_action( 'admin_menu', array( self::class, 'menu' ) );
		add_action( 'admin_post_' . self::RESET_ACTION, array( self::class, 'handle_reset' ) );
		add_action( 'admin_enqueue_scripts', array( self::class, 'styles' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( PLUGIN_FILE ), array( self::class, 'action_links' ) );
	}

	/**
	 * Add the options page.
	 */
	public static function menu(): void {
		self::$hook = (string) add_options_page(
			__( 'Live Qibla Finder', 'shariah-live-qibla-finder' ),
			__( 'Qibla Finder', 'shariah-live-qibla-finder' ),
			self::CAPABILITY,
			Settings::PAGE,
			array( self::class, 'render' )
		);
	}

	/**
	 * Small stylesheet for the statistics cards, only on this page.
	 *
	 * @param string $hook Current admin page hook.
	 */
	public static function styles( string $hook ): void {
		if ( $hook !== self::$hook ) {
			return;
		}
		wp_add_inline_style(
			'common',
			'.slqf-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin:12px 0 8px}'
			. '.slqf-card{background:#fff;border:1px solid #dcdcde;border-radius:8px;padding:14px 16px}'
			. '.slqf-card__label{margin:0;color:#50575e;font-size:13px}'
			. '.slqf-card__value{margin:4px 0 2px;font-size:28px;font-weight:600;line-height:1.2;color:#1d2327}'
			. '.slqf-card__meta{margin:0;color:#646970;font-size:12px}'
			. '.slqf-breakdown{max-width:640px}'
		);
	}

	/**
	 * Settings link on the Plugins screen.
	 *
	 * @param array<int|string, string> $links Existing links.
	 * @return array<int|string, string>
	 */
	public static function action_links( array $links ): array {
		$url = admin_url( 'options-general.php?page=' . Settings::PAGE );
		array_unshift( $links, '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Settings', 'shariah-live-qibla-finder' ) . '</a>' );
		return $links;
	}

	/**
	 * Reset all counters (nonce + capability protected).
	 */
	public static function handle_reset(): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'shariah-live-qibla-finder' ), 403 );
		}
		check_admin_referer( self::RESET_ACTION );

		Analytics::reset();

		wp_safe_redirect( add_query_arg( array( 'page' => Settings::PAGE, 'slqf_reset' => '1' ), admin_url( 'options-general.php' ) ) );
		exit;
	}

	/**
	 * Render the page.
	 */
	public static function render(): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			return;
		}

		$settings = Settings::get();
		$week     = Analytics::totals( 7 );
		$month    = Analytics::totals( 30 );
		$all      = Analytics::totals();

		$metrics = array(
			'tool_start'       => __( 'Tool starts', 'shariah-live-qibla-finder' ),
			'location_success' => __( 'Location found', 'shariah-live-qibla-finder' ),
			'location_failure' => __( 'Location failed', 'shariah-live-qibla-finder' ),
			'compass_start'    => __( 'Live compass started', 'shariah-live-qibla-finder' ),
			'fallback'         => __( 'Fallback used', 'shariah-live-qibla-finder' ),
			'aligned'          => __( 'Qibla alignment reached', 'shariah-live-qibla-finder' ),
		);

		$breakdowns = array(
			__( 'Device', 'shariah-live-qibla-finder' )  => array(
				'device_mobile'  => __( 'Mobile', 'shariah-live-qibla-finder' ),
				'device_tablet'  => __( 'Tablet', 'shariah-live-qibla-finder' ),
				'device_desktop' => __( 'Desktop', 'shariah-live-qibla-finder' ),
			),
			__( 'Browser', 'shariah-live-qibla-finder' ) => array(
				'browser_safari'  => 'Safari',
				'browser_chrome'  => 'Chrome',
				'browser_samsung' => 'Samsung Internet',
				'browser_firefox' => 'Firefox',
				'browser_edge'    => 'Edge',
				'browser_other'   => __( 'Other', 'shariah-live-qibla-finder' ),
			),
		);
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'Live Qibla Finder', 'shariah-live-qibla-finder' ); ?></h1>
			<p>
				<?php
				printf(
					/* translators: %s: shortcode */
					esc_html__( 'Add the finder to any page with the %s shortcode (works in the block editor, Classic Editor and Elementor\'s Shortcode widget).', 'shariah-live-qibla-finder' ),
					'<code>[qibla_finder]</code>'
				);
				?>
			</p>

			<?php if ( isset( $_GET['slqf_reset'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification.Recommended ?>
				<div class="notice notice-success is-dismissible"><p><?php esc_html_e( 'Statistics were reset.', 'shariah-live-qibla-finder' ); ?></p></div>
			<?php endif; ?>

			<h2><?php esc_html_e( 'Anonymous statistics', 'shariah-live-qibla-finder' ); ?></h2>
			<?php if ( empty( $settings['analytics'] ) ) : ?>
				<div class="notice notice-info inline"><p><?php esc_html_e( 'Analytics are currently disabled. No new events are being counted.', 'shariah-live-qibla-finder' ); ?></p></div>
			<?php endif; ?>
			<p class="description">
				<?php
				printf(
					/* translators: %d: number of days */
					esc_html__( 'Aggregate daily counts only. No IP addresses, locations, headings or visitor identifiers are stored. Data older than %d days is deleted automatically.', 'shariah-live-qibla-finder' ),
					(int) $settings['retention_days']
				);
				?>
			</p>

			<div class="slqf-cards">
				<?php foreach ( $metrics as $key => $label ) : ?>
					<div class="slqf-card">
						<p class="slqf-card__label"><?php echo esc_html( $label ); ?></p>
						<p class="slqf-card__value"><?php echo esc_html( number_format_i18n( $month[ $key ] ?? 0 ) ); ?></p>
						<p class="slqf-card__meta">
							<?php
							printf(
								/* translators: 1: count for last 7 days, 2: count for all retained data */
								esc_html__( 'Last 30 days · 7 days: %1$s · all: %2$s', 'shariah-live-qibla-finder' ),
								esc_html( number_format_i18n( $week[ $key ] ?? 0 ) ),
								esc_html( number_format_i18n( $all[ $key ] ?? 0 ) )
							);
							?>
						</p>
					</div>
				<?php endforeach; ?>
			</div>

			<?php foreach ( $breakdowns as $title => $rows ) : ?>
				<table class="widefat striped slqf-breakdown" style="margin-top:12px">
					<thead>
						<tr>
							<th scope="col"><?php echo esc_html( $title ); ?></th>
							<th scope="col"><?php esc_html_e( 'Last 30 days', 'shariah-live-qibla-finder' ); ?></th>
							<th scope="col"><?php esc_html_e( 'All retained', 'shariah-live-qibla-finder' ); ?></th>
						</tr>
					</thead>
					<tbody>
						<?php foreach ( $rows as $key => $label ) : ?>
							<tr>
								<td><?php echo esc_html( $label ); ?></td>
								<td><?php echo esc_html( number_format_i18n( $month[ $key ] ?? 0 ) ); ?></td>
								<td><?php echo esc_html( number_format_i18n( $all[ $key ] ?? 0 ) ); ?></td>
							</tr>
						<?php endforeach; ?>
					</tbody>
				</table>
			<?php endforeach; ?>

			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin-top:12px">
				<input type="hidden" name="action" value="<?php echo esc_attr( self::RESET_ACTION ); ?>" />
				<?php wp_nonce_field( self::RESET_ACTION ); ?>
				<?php submit_button( __( 'Reset statistics', 'shariah-live-qibla-finder' ), 'delete', 'submit', false, array( 'onclick' => "return confirm('" . esc_js( __( 'Delete all Qibla Finder statistics?', 'shariah-live-qibla-finder' ) ) . "');" ) ); ?>
			</form>

			<hr />

			<form method="post" action="options.php">
				<?php
				settings_fields( Settings::GROUP );
				do_settings_sections( Settings::PAGE );
				submit_button();
				?>
			</form>
		</div>
		<?php
	}
}
