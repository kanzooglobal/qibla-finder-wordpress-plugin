<?php
/**
 * Qibla Finder markup.
 *
 * Available variables (from Shortcode::render): $config, $settings, $uid, $svg.
 *
 * @package ShariahBoard\LiveQiblaFinder
 */

defined( 'ABSPATH' ) || exit;
?>
<div class="slqf" id="<?php echo esc_attr( $uid ); ?>" data-slqf-config="<?php echo esc_attr( (string) wp_json_encode( $config ) ); ?>" data-state="idle">
	<div class="slqf__card">
		<header class="slqf__header">
			<h2 class="slqf__title"><?php esc_html_e( 'Qibla Finder', 'shariah-live-qibla-finder' ); ?></h2>
			<p class="slqf__lead"><?php esc_html_e( 'Find the direction of the Kaaba from your current location.', 'shariah-live-qibla-finder' ); ?></p>
		</header>

		<p class="slqf__status slqf-sr-only" role="status" aria-live="polite" aria-atomic="true" data-slqf="status"></p>

		<noscript><p class="slqf__alert"><?php esc_html_e( 'Please enable JavaScript to use the Qibla Finder.', 'shariah-live-qibla-finder' ); ?></p></noscript>

		<div class="slqf__panel slqf__panel--idle" data-slqf-panel="idle">
			<button type="button" class="slqf-btn slqf-btn--primary slqf-btn--large" data-slqf-action="start"><?php esc_html_e( 'Find My Qibla', 'shariah-live-qibla-finder' ); ?></button>
			<p class="slqf__note"><?php esc_html_e( 'Your location is used only to calculate the Qibla direction. This tool does not require an account and does not store your precise location.', 'shariah-live-qibla-finder' ); ?></p>
		</div>

		<div class="slqf__panel slqf__panel--desktop" data-slqf-panel="desktop" hidden>
			<span class="slqf__device-icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" focusable="false"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><line x1="10.5" y1="18.5" x2="13.5" y2="18.5"/></svg>
			</span>
			<h3 class="slqf__desktop-title"><?php esc_html_e( 'Open on your mobile phone', 'shariah-live-qibla-finder' ); ?></h3>
			<p class="slqf__desktop-text"><?php esc_html_e( 'For the best Qibla experience, please open this Qibla Finder on your mobile phone. Your phone\'s compass and location sensors are required to accurately determine the direction of the Qibla.', 'shariah-live-qibla-finder' ); ?></p>
			<p class="slqf__desktop-cta"><?php esc_html_e( 'Please open this page on your mobile device.', 'shariah-live-qibla-finder' ); ?></p>
		</div>

		<div class="slqf__panel slqf__panel--busy" data-slqf-panel="busy" hidden>
			<span class="slqf__spinner" aria-hidden="true"></span>
			<p class="slqf__busy-text" data-slqf="busy-text"></p>
		</div>

		<div class="slqf__panel slqf__panel--manual" data-slqf-panel="manual" hidden>
			<p class="slqf__alert" data-slqf="manual-reason"></p>
			<form class="slqf__form" data-slqf="manual-form" novalidate>
				<label class="slqf__label" for="<?php echo esc_attr( $uid ); ?>-place"><?php esc_html_e( 'Enter your city or location:', 'shariah-live-qibla-finder' ); ?></label>
				<input class="slqf__input" type="text" id="<?php echo esc_attr( $uid ); ?>-place" name="place" list="<?php echo esc_attr( $uid ); ?>-cities" maxlength="120" autocomplete="off" spellcheck="false" aria-describedby="<?php echo esc_attr( $uid ); ?>-place-help <?php echo esc_attr( $uid ); ?>-place-error" data-slqf="manual-input" />
				<datalist id="<?php echo esc_attr( $uid ); ?>-cities" data-slqf="cities"></datalist>
				<p class="slqf__help" id="<?php echo esc_attr( $uid ); ?>-place-help"><?php esc_html_e( 'For example: Chicago, IL or London, UK.', 'shariah-live-qibla-finder' ); ?></p>
				<p class="slqf__field-error" id="<?php echo esc_attr( $uid ); ?>-place-error" data-slqf="manual-error" hidden></p>
				<div class="slqf__actions">
					<button type="submit" class="slqf-btn slqf-btn--primary" data-slqf="manual-submit"><?php esc_html_e( 'Calculate Qibla', 'shariah-live-qibla-finder' ); ?></button>
					<button type="button" class="slqf-btn slqf-btn--secondary" data-slqf-action="start"><?php esc_html_e( 'Try GPS again', 'shariah-live-qibla-finder' ); ?></button>
				</div>
				<?php if ( ! empty( $settings['nominatim'] ) ) : ?>
					<p class="slqf__attribution">
						<?php esc_html_e( 'Places not in our list are looked up with OpenStreetMap Nominatim.', 'shariah-live-qibla-finder' ); ?>
						<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"><?php esc_html_e( '© OpenStreetMap contributors', 'shariah-live-qibla-finder' ); ?></a>
					</p>
				<?php endif; ?>
			</form>
		</div>

		<div class="slqf__panel slqf__panel--result" data-slqf-panel="result" hidden>
			<p class="slqf__aligned" data-slqf="aligned">
				<span class="slqf__check" aria-hidden="true">&#10003;</span>
				<?php esc_html_e( 'You are facing Qibla', 'shariah-live-qibla-finder' ); ?>
			</p>

			<div class="slqf__compass" data-slqf="compass" role="img" aria-label="<?php esc_attr_e( 'Compass showing the Qibla direction. The marker at the top shows where your phone is pointing.', 'shariah-live-qibla-finder' ); ?>">
				<?php echo $svg; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Static SVG file shipped with the plugin. ?>
			</div>

			<p class="slqf__guidance" data-slqf="guidance"></p>

			<dl class="slqf__readouts">
				<div class="slqf__readout" data-slqf="row-bearing">
					<dt><?php esc_html_e( 'Qibla', 'shariah-live-qibla-finder' ); ?></dt>
					<dd data-slqf="bearing"></dd>
				</div>
				<div class="slqf__readout" data-slqf="row-heading">
					<dt><?php esc_html_e( 'Heading', 'shariah-live-qibla-finder' ); ?></dt>
					<dd data-slqf="heading"></dd>
				</div>
			</dl>

			<p class="slqf__hint" data-slqf="hint"><?php esc_html_e( 'Hold your phone flat and follow the arrow.', 'shariah-live-qibla-finder' ); ?></p>
			<p class="slqf__warning" data-slqf="warning" hidden></p>

			<div class="slqf__fallback" data-slqf="fallback" hidden>
				<p class="slqf__fallback-title"><strong><?php esc_html_e( 'Live compass isn\'t available on this device.', 'shariah-live-qibla-finder' ); ?></strong> <span data-slqf="fallback-reason"></span></p>
				<p data-slqf="fallback-true"></p>
				<p data-slqf="fallback-magnetic"></p>
				<ol class="slqf__steps">
					<li><?php esc_html_e( 'Open your phone\'s built-in compass app (on iPhone, set it to True North in Settings › Compass).', 'shariah-live-qibla-finder' ); ?></li>
					<li><?php esc_html_e( 'Hold the phone flat and turn until the compass shows the number above.', 'shariah-live-qibla-finder' ); ?></li>
					<li><?php esc_html_e( 'The top of your phone now points toward the Qibla.', 'shariah-live-qibla-finder' ); ?></li>
				</ol>
			</div>

			<?php if ( ! empty( $settings['show_calibration'] ) ) : ?>
				<details class="slqf__calibration" data-slqf="calibration">
					<summary><?php esc_html_e( 'Compass not accurate?', 'shariah-live-qibla-finder' ); ?></summary>
					<ul>
						<li><?php esc_html_e( 'Move your phone slowly in a figure-8 motion a few times.', 'shariah-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Keep away from metal, magnets, cars and electronic devices.', 'shariah-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Remove magnetic phone cases or mounts.', 'shariah-live-qibla-finder' ); ?></li>
						<li><?php esc_html_e( 'Hold the phone flat, screen facing up.', 'shariah-live-qibla-finder' ); ?></li>
					</ul>
					<p><?php esc_html_e( 'Phone compasses are approximate. If in doubt, confirm with a second compass or a known Qibla direction such as a local mosque.', 'shariah-live-qibla-finder' ); ?></p>
				</details>
			<?php endif; ?>

			<p class="slqf__location" data-slqf="location"></p>

			<div class="slqf__actions">
				<button type="button" class="slqf-btn slqf-btn--primary" data-slqf-action="enable-compass" hidden><?php esc_html_e( 'Enable live compass', 'shariah-live-qibla-finder' ); ?></button>
				<button type="button" class="slqf-btn slqf-btn--secondary" data-slqf-action="change-location"><?php esc_html_e( 'Change location', 'shariah-live-qibla-finder' ); ?></button>
				<button type="button" class="slqf-btn slqf-btn--secondary" data-slqf-action="restart"><?php esc_html_e( 'Start again', 'shariah-live-qibla-finder' ); ?></button>
			</div>
		</div>

		<div class="slqf__panel slqf__panel--error" data-slqf-panel="error" hidden>
			<p class="slqf__alert" data-slqf="error-text"></p>
			<button type="button" class="slqf-btn slqf-btn--primary" data-slqf-action="restart"><?php esc_html_e( 'Try again', 'shariah-live-qibla-finder' ); ?></button>
		</div>
	</div>
</div>
