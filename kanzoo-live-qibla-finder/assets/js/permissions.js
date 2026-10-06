/**
 * Live Qibla Finder - permissions module.
 *
 * Nothing here runs on page load: every request is started from a user tap.
 */
(function (root) {
	'use strict';

	var KZQF = root.KZQF = root.KZQF || {};

	/** True when the browser requires an explicit motion/orientation permission (iOS 13+). */
	function orientationNeedsPermission() {
		return typeof root.DeviceOrientationEvent !== 'undefined' &&
			typeof root.DeviceOrientationEvent.requestPermission === 'function';
	}

	/**
	 * Request motion/orientation access. MUST be called synchronously inside a tap/click
	 * handler, otherwise iOS rejects it.
	 *
	 * Resolves 'granted' | 'denied' | 'not-required' | 'needs-gesture'.
	 */
	function requestOrientation() {
		if (!orientationNeedsPermission()) {
			return Promise.resolve('not-required');
		}
		var request;
		try {
			request = root.DeviceOrientationEvent.requestPermission();
		} catch (e) {
			return Promise.resolve('needs-gesture');
		}
		return Promise.resolve(request).then(function (state) {
			return state === 'granted' ? 'granted' : 'denied';
		}, function (err) {
			// NotAllowedError without a prompt means the call was not tied to a user gesture.
			return err && err.name === 'NotAllowedError' ? 'needs-gesture' : 'denied';
		});
	}

	/**
	 * Current geolocation permission state, when the Permissions API is available.
	 * Resolves 'granted' | 'prompt' | 'denied' | 'unknown'. Never triggers a prompt.
	 */
	function geolocationState() {
		if (!root.navigator || !root.navigator.permissions || typeof root.navigator.permissions.query !== 'function') {
			return Promise.resolve('unknown');
		}
		try {
			return root.navigator.permissions.query({ name: 'geolocation' }).then(function (status) {
				return status && status.state ? status.state : 'unknown';
			}, function () {
				return 'unknown';
			});
		} catch (e) {
			return Promise.resolve('unknown');
		}
	}

	KZQF.permissions = {
		orientationNeedsPermission: orientationNeedsPermission,
		requestOrientation: requestOrientation,
		geolocationState: geolocationState
	};
}(window));
