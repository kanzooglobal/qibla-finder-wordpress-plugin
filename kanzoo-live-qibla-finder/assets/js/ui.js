/**
 * Live Qibla Finder - UI module.
 *
 * All DOM access for one finder instance. Text and attributes are only written
 * when they change, so the live compass loop stays cheap.
 */
(function (root) {
	'use strict';

	var KZQF = root.KZQF = root.KZQF || {};

	/** Whole degrees in [0, 359]. */
	function deg(value) {
		return Math.round(KZQF.compass.normalize(value)) % 360;
	}

	function UI(el, config) {
		var self = this;
		this.el = el;
		this.cfg = config;
		this.i18n = config.i18n || {};
		this.refs = {};
		this.rotation = { dial: null, qibla: null };

		[
			'status', 'busy-text', 'manual-reason', 'manual-form', 'manual-input', 'manual-error', 'manual-submit', 'cities',
			'aligned', 'guidance', 'bearing', 'heading', 'row-bearing', 'row-heading', 'hint', 'warning', 'fallback',
			'fallback-reason', 'fallback-true', 'fallback-magnetic', 'calibration', 'location', 'error-text'
		].forEach(function (name) {
			self.refs[name] = el.querySelector('[data-kzqf="' + name + '"]');
		});
		this.panels = Array.prototype.slice.call(el.querySelectorAll('[data-kzqf-panel]'));
		this.enableButton = el.querySelector('[data-kzqf-action="enable-compass"]');
		this.skipButton = el.querySelector('[data-kzqf-action="manual"]');
		this.dial = el.querySelector('.kzqf-svg__dial');
		this.qibla = el.querySelector('.kzqf-svg__qibla');
		this.announceTimer = null;
	}

	/** Translated string with %d / %s replaced. */
	UI.prototype.t = function (key, value) {
		var text = this.i18n[key] || '';
		return value === undefined ? text : text.replace(/%[ds]/, String(value));
	};

	UI.prototype.setText = function (el, text) {
		if (el && el.textContent !== text) {
			el.textContent = text;
		}
	};

	UI.prototype.toggle = function (el, visible) {
		if (el && el.hidden === visible) {
			el.hidden = !visible;
		}
	};

	/** Polite screen-reader announcement (re-announces identical text). */
	UI.prototype.announce = function (text) {
		var status = this.refs.status;
		if (!status) {
			return;
		}
		if (this.announceTimer) {
			root.clearTimeout(this.announceTimer);
		}
		status.textContent = '';
		this.announceTimer = root.setTimeout(function () {
			status.textContent = text;
		}, 60);
	};

	UI.prototype.setState = function (state) {
		this.el.setAttribute('data-state', state);
	};

	UI.prototype.showPanel = function (name) {
		this.panels.forEach(function (panel) {
			var visible = panel.getAttribute('data-kzqf-panel') === name;
			if (panel.hidden === visible) {
				panel.hidden = !visible;
			}
		});
	};

	UI.prototype.busy = function (text) {
		this.showPanel('busy');
		this.setText(this.refs['busy-text'], text);
		this.announce(text);
	};

	/** "Enter a city instead" while GPS is slow to answer. */
	UI.prototype.showSkip = function (visible) {
		this.toggle(this.skipButton, visible);
	};

	UI.prototype.fillCities = function (labels) {
		var list = this.refs.cities;
		if (!list || list.childElementCount) {
			return;
		}
		var fragment = root.document.createDocumentFragment();
		labels.forEach(function (label) {
			var option = root.document.createElement('option');
			option.value = label;
			fragment.appendChild(option);
		});
		list.appendChild(fragment);
	};

	UI.prototype.showManual = function (reason) {
		this.showPanel('manual');
		this.setText(this.refs['manual-reason'], reason || '');
		this.toggle(this.refs['manual-reason'], !!reason);
		this.manualError(null);
		if (reason) {
			this.announce(reason);
		}
		if (this.refs['manual-input']) {
			this.refs['manual-input'].focus();
		}
	};

	UI.prototype.manualError = function (text) {
		var input = this.refs['manual-input'];
		this.setText(this.refs['manual-error'], text || '');
		this.toggle(this.refs['manual-error'], !!text);
		if (input) {
			if (text) {
				input.setAttribute('aria-invalid', 'true');
			} else {
				input.removeAttribute('aria-invalid');
			}
		}
		if (text) {
			this.announce(text);
		}
	};

	UI.prototype.setManualBusy = function (busy) {
		var button = this.refs['manual-submit'];
		if (button) {
			button.disabled = busy;
			button.setAttribute('aria-busy', busy ? 'true' : 'false');
		}
	};

	/**
	 * Show the result panel.
	 *
	 * @param {string} mode 'live' | 'fallback' | 'permission'
	 */
	UI.prototype.showResult = function (mode) {
		var live = mode === 'live';
		var show = this.cfg.show || {};
		this.showPanel('result');
		this.toggle(this.refs.fallback, !live);
		this.toggle(this.refs.guidance, live);
		this.toggle(this.refs.hint, live);
		this.toggle(this.refs['row-heading'], live && show.heading !== false);
		this.toggle(this.refs['row-bearing'], show.bearing !== false);
		this.toggle(this.enableButton, mode === 'permission');
		if (!live) {
			this.setAligned(false);
			this.setWarning(null);
			this.setRotation(0, null);
		}
	};

	/** Rotate the dial (negative heading) and the Qibla marker (bearing) via SVG transforms. */
	UI.prototype.setRotation = function (dialAngle, qiblaAngle) {
		if (this.dial && dialAngle !== null && (this.rotation.dial === null || Math.abs(dialAngle - this.rotation.dial) > 0.05)) {
			this.rotation.dial = dialAngle;
			this.dial.setAttribute('transform', 'rotate(' + dialAngle.toFixed(2) + ' 120 120)');
		}
		if (this.qibla && qiblaAngle !== null && qiblaAngle !== this.rotation.qibla) {
			this.rotation.qibla = qiblaAngle;
			this.qibla.setAttribute('transform', 'rotate(' + qiblaAngle.toFixed(2) + ' 120 120)');
		}
	};

	UI.prototype.setBearing = function (bearing) {
		this.setText(this.refs.bearing, this.t('degrees', deg(bearing)));
	};

	UI.prototype.setHeading = function (heading) {
		this.setText(this.refs.heading, this.t('degrees', deg(heading)));
	};

	/** Turn guidance; diff > 0 means turn right (clockwise). */
	UI.prototype.setGuidance = function (diff, aligned) {
		var amount = Math.round(Math.abs(diff));
		var text;
		if (aligned) {
			text = this.t('holdSteady');
		} else if (diff > 0) {
			text = this.t('turnRight', amount);
		} else {
			text = this.t('turnLeft', amount);
		}
		this.setText(this.refs.guidance, text);
	};

	/** The badge keeps its space at all times (CSS visibility), so the compass never shifts. */
	UI.prototype.setAligned = function (aligned) {
		this.el.classList.toggle('kzqf--aligned', aligned);
	};

	UI.prototype.setWarning = function (text) {
		this.setText(this.refs.warning, text || '');
		this.toggle(this.refs.warning, !!text);
	};

	UI.prototype.openCalibration = function () {
		if (this.refs.calibration && !this.refs.calibration.open) {
			this.refs.calibration.open = true;
		}
	};

	/**
	 * Fallback text: true bearing always; magnetic bearing when the declination is significant.
	 */
	UI.prototype.setFallback = function (reason, trueBearing, magneticBearing) {
		this.setText(this.refs['fallback-reason'], reason || '');
		this.setText(this.refs['fallback-true'], this.t('fallbackTrue', deg(trueBearing)));
		var showMagnetic = magneticBearing !== null && deg(magneticBearing) !== deg(trueBearing);
		this.setText(this.refs['fallback-magnetic'], showMagnetic ? this.t('fallbackMagnetic', deg(magneticBearing)) : '');
		this.toggle(this.refs['fallback-magnetic'], showMagnetic);
	};

	UI.prototype.setLocation = function (text) {
		this.setText(this.refs.location, text || '');
	};

	UI.prototype.showError = function (text) {
		this.showPanel('error');
		this.setText(this.refs['error-text'], text);
		this.announce(text);
	};

	UI.prototype.focusAction = function (action) {
		var button = this.el.querySelector('[data-kzqf-action="' + action + '"]:not([hidden])');
		if (button && button.offsetParent !== null) {
			button.focus();
		}
	};

	KZQF.UI = UI;
}(window));
