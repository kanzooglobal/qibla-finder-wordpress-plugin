<?php
/**
 * Qibla Finder markup.
 *
 * Available variables (from Shortcode::finder): $config, $settings, $uid, $svg, $title, $show_header.
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

defined( 'ABSPATH' ) || exit;
?>
<div class="kzqf" id="<?php echo esc_attr( $uid ); ?>" role="region" <?php echo $show_header ? 'aria-labelledby="' . esc_attr( $uid ) . '-title"' : 'aria-label="' . esc_attr( $title ) . '"'; ?> data-kzqf-config="<?php echo esc_attr( (string) wp_json_encode( $config ) ); ?>" data-state="idle">
	<div class="kzqf__card">
		<?php if ( $show_header ) : ?>
			<header class="kzqf__header">
				<h2 class="kzqf__title" id="<?php echo esc_attr( $uid ); ?>-title"><?php echo esc_html( $title ); ?></h2>
				<p class="kzqf__lead"><?php esc_html_e( 'Find the direction of the Kaaba from your current location.', 'kanzoo-live-qibla-finder' ); ?></p>
			</header>
		<?php endif; ?>

		<p class="kzqf__status kzqf-sr-only" role="status" aria-live="polite" aria-atomic="true" data-kzqf="status"></p>

		<noscript><p class="kzqf__alert"><?php esc_html_e( 'Please enable JavaScript to use the Qibla Finder.', 'kanzoo-live-qibla-finder' ); ?></p></noscript>

		<div class="kzqf__panel kzqf__panel--idle" data-kzqf-panel="idle">
			<button type="button" class="kzqf-btn kzqf-btn--primary kzqf-btn--large" data-kzqf-action="start"><?php esc_html_e( 'Find My Qibla', 'kanzoo-live-qibla-finder' ); ?></button>
			<p class="kzqf__note"><?php esc_html_e( 'Your location is used only to calculate the Qibla direction. This tool does not require an account and does not store your precise location.', 'kanzoo-live-qibla-finder' ); ?></p>
		</div>

		<div class="kzqf__panel kzqf__panel--desktop" data-kzqf-panel="desktop" hidden>
			<span class="kzqf__device-icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" focusable="false"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><line x1="10.5" y1="18.5" x2="13.5" y2="18.5"/></svg>
			</span>
			<h3 class="kzqf__desktop-title"><?php esc_html_e( 'Open on your mobile phone', 'kanzoo-live-qibla-finder' ); ?></h3>
			<p class="kzqf__desktop-text"><?php esc_html_e( 'For the best Qibla experience, please open this Qibla Finder on your mobile phone. Your phone\'s compass and location sensors are required to accurately determine the direction of the Qibla.', 'kanzoo-live-qibla-finder' ); ?></p>
			<p class="kzqf__desktop-cta"><?php esc_html_e( 'Please open this page on your mobile device.', 'kanzoo-live-qibla-finder' ); ?></p>
			<div class="kzqf__actions">
				<button type="button" class="kzqf-btn kzqf-btn--secondary" data-kzqf-action="desktop-manual"><?php esc_html_e( 'Calculate the direction for a city instead', 'kanzoo-live-qibla-finder' ); ?></button>
			</div>
		</div>

		<div class="kzqf__panel kzqf__panel--busy" data-kzqf-panel="busy" hidden>
			<span class="kzqf__spinner" aria-hidden="true"></span>
			<p class="kzqf__busy-text" data-kzqf="busy-text"></p>
			<button type="button" class="kzqf-btn kzqf-btn--secondary" data-kzqf-action="manual" hidden><?php esc_html_e( 'Enter a city instead', 'kanzoo-live-qibla-finder' ); ?></button>
		</div>

		<div class="kzqf__panel kzqf__panel--manual" data-kzqf-panel="manual" hidden>
			<p class="kzqf__alert" data-kzqf="manual-reason"></p>
			<form class="kzqf__form" data-kzqf="manual-form" novalidate>
				<label class="kzqf__label" for="<?php echo esc_attr( $uid ); ?>-place"><?php esc_html_e( 'Enter your city or location:', 'kanzoo-live-qibla-finder' ); ?></label>
				<input class="kzqf__input" type="text" id="<?php echo esc_attr( $uid ); ?>-place" name="place" list="<?php echo esc_attr( $uid ); ?>-cities" maxlength="120" autocomplete="off" spellcheck="false" aria-describedby="<?php echo esc_attr( $uid ); ?>-place-help <?php echo esc_attr( $uid ); ?>-place-error" data-kzqf="manual-input" />
				<datalist id="<?php echo esc_attr( $uid ); ?>-cities" data-kzqf="cities"></datalist>
				<p class="kzqf__help" id="<?php echo esc_attr( $uid ); ?>-place-help"><?php esc_html_e( 'For example: Chicago, IL or London, UK.', 'kanzoo-live-qibla-finder' ); ?></p>
				<p class="kzqf__field-error" id="<?php echo esc_attr( $uid ); ?>-place-error" data-kzqf="manual-error" hidden></p>
				<div class="kzqf__actions">
					<button type="submit" class="kzqf-btn kzqf-btn--primary" data-kzqf="manual-submit"><?php esc_html_e( 'Calculate Qibla', 'kanzoo-live-qibla-finder' ); ?></button>
					<button type="button" class="kzqf-btn kzqf-btn--secondary" data-kzqf-action="start"><?php esc_html_e( 'Try GPS again', 'kanzoo-live-qibla-finder' ); ?></button>
				</div>
				<?php if ( ! empty( $settings['nominatim'] ) ) : ?>
					<p class="kzqf__attribution">
						<?php esc_html_e( 'Places not in our list are looked up with OpenStreetMap Nominatim.', 'kanzoo-live-qibla-finder' ); ?>
						<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"><?php esc_html_e( '© OpenStreetMap contributors', 'kanzoo-live-qibla-finder' ); ?></a>
					</p>
				<?php endif; ?>
			</form>
		</div>

		<div class="kzqf__panel kzqf__panel--result" data-kzqf-panel="result" hidden>
			<p class="kzqf__aligned" data-kzqf="aligned">
				<span class="kzqf__check" aria-hidden="true">&#10003;</span>
				<?php esc_html_e( 'You are facing Qibla', 'kanzoo-live-qibla-finder' ); ?>
			</p>

			<div class="kzqf__compass" data-kzqf="compass" role="img" aria-label="<?php esc_attr_e( 'Compass showing the Qibla direction. The marker at the top shows where your phone is pointing.', 'kanzoo-live-qibla-finder' ); ?>">
				<?php echo $svg; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Static SVG file shipped with the plugin. ?>
			</div>

			<p class="kzqf__guidance" data-kzqf="guidance"></p>

			<dl class="kzqf__readouts">
				<div class="kzqf__readout" data-kzqf="row-bearing">
					<dt><?php esc_html_e( 'Qibla', 'kanzoo-live-qibla-finder' ); ?></dt>
					<dd data-kzqf="bearing"></dd>
				</div>
				<div class="kzqf__readout" data-kzqf="row-heading">
					<dt><?php esc_html_e( 'Heading', 'kanzoo-live-qibla-finder' ); ?></dt>
					<dd data-kzqf="heading"></dd>
				</div>
			</dl>

			<p class="kzqf__hint" data-kzqf="hint"><?php esc_html_e( 'Hold your phone flat and follow the arrow.', 'kanzoo-live-qibla-finder' ); ?></p>
			<p class="kzqf__warning" data-kzqf="warning" hidden></p>

			<div class="kzqf__fallback" data-kzqf="fallback" hidden>
				<p class="kzqf__fallback-title"><strong><?php esc_html_e( 'Live compass isn\'t available on this device.', 'kanzoo-live-qibla-finder' ); ?></strong> <span data-kzqf="fallback-reason"></span></p>
				<p data-kzqf="fallback-true"></p>
				<p data-kzqf="fallback-magnetic"></p>
				<ol class="kzqf__steps">
					<li><?php esc_html_e( 'Open your phone\'s built-in compass app (on iPhone, set it to True North in Settings › Compass).', 'kanzoo-live-qibla-finder' ); ?></li>
					<li><?php esc_html_e( 'Hold the phone flat and turn until the compass shows the number above.', 'kanzoo-live-qibla-finder' ); ?></li>
					<li><?php esc_html_e( 'The top of your phone now points toward the Qibla.', 'kanzoo-live-qibla-finder' ); ?></li>
				</ol>
			</div>

			<?php if ( ! empty( $settings['show_calibration'] ) ) : ?>
				<details class="kzqf__calibration" data-kzqf="calibration">
					<summary><?php esc_html_e( 'Compass not accurate?', 'kanzoo-live-qibla-finder' ); ?></summary>
					<ul>
						<li><?php esc_html_e( 'Move your phone slowly in a figure-8 motion a few times.', 'kanzoo-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Keep away from metal, magnets, cars and electronic devices.', 'kanzoo-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Remove magnetic phone cases or mounts.', 'kanzoo-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Hold the phone flat, screen facing up.', 'kanzoo-live-qibla-finder' ); ?></li>
					</ul>
					<p><?php esc_html_e( 'Phone compasses are approximate. If in doubt, confirm with a second compass or a known Qibla direction such as a local mosque.', 'kanzoo-live-qibla-finder' ); ?></p>
				</details>
			<?php endif; ?>

			<p class="kzqf__location" data-kzqf="location"></p>

			<div class="kzqf__actions">
				<button type="button" class="kzqf-btn kzqf-btn--primary" data-kzqf-action="enable-compass" hidden><?php esc_html_e( 'Enable live compass', 'kanzoo-live-qibla-finder' ); ?></button>
				<button type="button" class="kzqf-btn kzqf-btn--secondary" data-kzqf-action="change-location"><?php esc_html_e( 'Change location', 'kanzoo-live-qibla-finder' ); ?></button>
				<button type="button" class="kzqf-btn kzqf-btn--secondary" data-kzqf-action="restart"><?php esc_html_e( 'Start again', 'kanzoo-live-qibla-finder' ); ?></button>
			</div>
		</div>

		<div class="kzqf__panel kzqf__panel--error" data-kzqf-panel="error" hidden>
			<p class="kzqf__alert" data-kzqf="error-text"></p>
			<button type="button" class="kzqf-btn kzqf-btn--primary" data-kzqf-action="restart"><?php esc_html_e( 'Try again', 'kanzoo-live-qibla-finder' ); ?></button>
		</div>
	</div>
</div>
