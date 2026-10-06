/**
 * Live Qibla Finder - main controller.
 *
 * States: idle -> location -> calculating -> permission -> live | fallback, plus manual and error.
 * No coordinates or headings ever leave the browser; analytics send only an event name.
 */
(function (root) {
	'use strict';

	var KZQF = root.KZQF;
	if (!KZQF || !KZQF.compass || !KZQF.location || !KZQF.permissions || !KZQF.UI) {
		return;
	}

	var C = KZQF.compass;
	var L = KZQF.location;
	var P = KZQF.permissions;
	var doc = root.document;
	var reducedMotion = typeof root.matchMedia === 'function' ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;

	var ERROR_KEYS = {
		denied: 'errDenied',
		unavailable: 'errUnavailable',
		timeout: 'errTimeout',
		insecure: 'errInsecure',
		unsupported: 'errUnsupported'
	};

	/** Offer "Enter a city instead" if GPS has not answered after this long. */
	var SKIP_GPS_AFTER_MS = 5000;

	/**
	 * Desktop/laptop detection. Anything that looks like a phone or tablet keeps the
	 * normal Qibla Finder; only clearly non-mobile browsers get the "open on your phone" message.
	 * Width is deliberately not used: a narrow desktop window is still a desktop.
	 */
	function isDesktop() {
		var nav = root.navigator || {};
		var ua = nav.userAgent || '';

		// Chromium User-Agent Client Hints (Chrome, Edge, Samsung Internet, incl. DevTools device emulation).
		if (nav.userAgentData && nav.userAgentData.mobile === true) {
			return false;
		}
		if (/Android|iPhone|iPad|iPod|Mobi|Silk|Kindle|BlackBerry|BB10|Opera Mini|IEMobile|webOS/i.test(ua)) {
			return false;
		}
		// iPadOS 13+ Safari reports a Mac user agent but has a multi-touch screen.
		if (/Macintosh/i.test(ua) && nav.maxTouchPoints > 1) {
			return false;
		}
		// Touch-only devices (e.g. Android Chrome with "Desktop site" enabled).
		if (typeof root.matchMedia === 'function' && root.matchMedia('(pointer: coarse) and (hover: none)').matches) {
			return false;
		}
		return true;
	}

	function Finder(el, cfg) {
		this.el = el;
		this.cfg = cfg;
		this.desktop = false;
		this.ui = new KZQF.UI(el, cfg);
		this.state = 'idle';
		this.run = 0;
		this.loc = null;
		this.bearing = null;
		this.decl = 0;
		this.target = null;
		this.display = null;
		this.lastFrame = 0;
		this.raf = null;
		this.aligned = false;
		this.warnUntil = 0;
		this.tracked = {};
		this.orientation = null;
		this.orientationResult = null;
		this.searching = false;
		this.paused = false;
		this.frame = this.frame.bind(this);
		this.sensor = new C.Sensor({
			onReading: this.onReading.bind(this),
			onUnavailable: this.onSensorUnavailable.bind(this),
			timeout: 3000
		});
		this.bind();
	}

	Finder.prototype.t = function (key, value) {
		return this.ui.t(key, value);
	};

	Finder.prototype.setState = function (state) {
		this.state = state;
		this.ui.setState(state);
		this.ui.showSkip(false);
	};

	/* ---------------------------------------------------------------- */
	/* Events                                                            */
	/* ---------------------------------------------------------------- */

	Finder.prototype.bind = function () {
		var self = this;

		this.onClick = function (e) {
			var button = e.target.closest ? e.target.closest('[data-kzqf-action]') : null;
			if (!button || !self.el.contains(button)) {
				return;
			}
			var action = button.getAttribute('data-kzqf-action');
			if (self.desktop && (action === 'start' || action === 'enable-compass')) {
				// Desktop never requests location or sensor access.
				return;
			}
			if (action === 'start') {
				self.start();
			} else if (action === 'restart') {
				self.restart();
			} else if (action === 'change-location' || action === 'manual' || action === 'desktop-manual') {
				if (action === 'desktop-manual') {
					self.track('tool_start');
				}
				self.stopCompass();
				self.run++;
				self.showManual('');
			} else if (action === 'enable-compass') {
				self.requestOrientation(true);
				self.beginCompass();
			}
		};

		this.onSubmit = function (e) {
			if (e.target && e.target.getAttribute('data-kzqf') === 'manual-form') {
				e.preventDefault();
				self.submitManual();
			}
		};

		this.onVisibility = function () {
			if (doc.hidden) {
				self.pause();
			} else {
				self.resume();
			}
		};

		// Leaving the page may only freeze it in the back/forward cache, so pause instead of
		// stopping: the compass then resumes when the page is shown again. Browsers differ in
		// whether visibilitychange or pagehide fires first; pause() and resume() allow either order.
		this.onPageHide = function () {
			self.pause();
		};

		this.onPageShow = function (e) {
			if (e.persisted && !doc.hidden) {
				self.resume();
			}
		};

		this.el.addEventListener('click', this.onClick);
		this.el.addEventListener('submit', this.onSubmit);
		doc.addEventListener('visibilitychange', this.onVisibility);
		root.addEventListener('pagehide', this.onPageHide);
		root.addEventListener('pageshow', this.onPageShow);
	};

	/** Remove every listener (used when the element leaves the page, e.g. in the Elementor editor). */
	Finder.prototype.destroy = function () {
		this.stopCompass();
		this.el.removeEventListener('click', this.onClick);
		this.el.removeEventListener('submit', this.onSubmit);
		doc.removeEventListener('visibilitychange', this.onVisibility);
		root.removeEventListener('pagehide', this.onPageHide);
		root.removeEventListener('pageshow', this.onPageShow);
		this.el.removeAttribute('data-kzqf-ready');
	};

	/* ---------------------------------------------------------------- */
	/* Flow                                                              */
	/* ---------------------------------------------------------------- */

	/**
	 * Ask for iOS motion permission. Must run synchronously inside a tap/submit handler.
	 *
	 * @param {boolean} force Ask again even after 'needs-gesture'.
	 */
	Finder.prototype.requestOrientation = function (force) {
		var self = this;
		if (!P.orientationNeedsPermission()) {
			this.orientation = Promise.resolve('not-required');
			return;
		}
		if (this.orientationResult === 'granted' || this.orientationResult === 'denied') {
			return;
		}
		if (this.orientation && !force && this.orientationResult === null) {
			return;
		}
		this.orientationResult = null;
		this.orientation = P.requestOrientation().then(function (result) {
			self.orientationResult = result;
			return result;
		});
	};

	Finder.prototype.start = function () {
		var self = this;
		var run = ++this.run;

		this.track('tool_start');
		this.stopCompass();
		this.requestOrientation(false);
		this.setState('location');
		this.ui.busy(this.t('locating'));

		root.setTimeout(function () {
			if (run === self.run && self.state === 'location') {
				self.ui.showSkip(true);
			}
		}, SKIP_GPS_AFTER_MS);

		P.geolocationState().then(function (state) {
			if (run === self.run && self.state === 'location' && state === 'prompt') {
				self.ui.busy(self.t('locatingPrompt'));
			}
		});

		L.getPosition().then(function (pos) {
			if (run !== self.run) {
				return;
			}
			self.track('location_success');
			self.useLocation({ lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy, label: null });
		}, function (err) {
			if (run !== self.run) {
				return;
			}
			self.track('location_failure');
			self.showManual(self.t(ERROR_KEYS[err && err.code] || 'errUnavailable'));
		});
	};

	/**
	 * Desktop/laptop: show the mobile-use message, with a city calculator as a secondary option.
	 * No location or sensor access is ever requested.
	 */
	Finder.prototype.showDesktop = function () {
		this.desktop = true;
		this.el.classList.add('kzqf--desktop');
		this.run++;
		this.setState('desktop');
		this.ui.showPanel('desktop');
	};

	Finder.prototype.restart = function () {
		this.stopCompass();
		this.run++;
		if (this.desktop) {
			this.showDesktop();
			this.ui.focusAction('desktop-manual');
			return;
		}
		this.setState('idle');
		this.ui.showPanel('idle');
		this.ui.focusAction('start');
	};

	Finder.prototype.showManual = function (reason) {
		this.setState('manual');
		this.ui.fillCities(L.cityLabels());
		this.ui.showManual(reason);
	};

	Finder.prototype.submitManual = function () {
		var self = this;
		var input = this.ui.refs['manual-input'];
		var value = input ? input.value.trim() : '';

		if (!value) {
			this.ui.manualError(this.t('errEmpty'));
			return;
		}

		if (!this.desktop) {
			this.requestOrientation(false);
		}

		var found = L.parseCoordinates(value) || L.findCity(value);
		if (found) {
			this.ui.manualError(null);
			this.run++;
			this.useLocation(found);
			return;
		}

		if (!this.cfg.nominatim) {
			this.ui.manualError(this.t('errNotFound'));
			return;
		}
		if (this.searching) {
			return;
		}

		var run = this.run;
		this.searching = true;
		this.ui.setManualBusy(true);
		this.ui.announce(this.t('searching'));

		L.searchNominatim(value, this.cfg.language).then(function (result) {
			self.searching = false;
			self.ui.setManualBusy(false);
			if (run !== self.run || self.state !== 'manual') {
				return;
			}
			if (result) {
				self.ui.manualError(null);
				self.run++;
				self.useLocation(result);
			} else {
				self.ui.manualError(self.t('errNotFound'));
			}
		}, function () {
			self.searching = false;
			self.ui.setManualBusy(false);
			if (run === self.run && self.state === 'manual') {
				self.ui.manualError(self.t('errSearch'));
			}
		});
	};

	/** Calculate the Qibla for a location (coordinates are kept in memory only). */
	Finder.prototype.useLocation = function (loc) {
		var kaaba = this.cfg.kaaba;
		var notes = [];

		this.setState('calculating');
		this.ui.busy(this.t('calculating'));

		this.loc = loc;
		this.bearing = C.qiblaBearing(loc.lat, loc.lng, kaaba.lat, kaaba.lng);
		this.decl = C.declination(loc.lat, loc.lng);

		this.ui.setBearing(this.bearing);
		this.ui.setRotation(0, this.bearing);

		notes.push(loc.label ? this.t('usingPlace', loc.label) : this.t('usingGps'));
		if (loc.accuracy && loc.accuracy > 10000) {
			notes.push(this.t('lowAccuracy', Math.round(loc.accuracy / 1000)));
		}
		if (C.distanceKm(loc.lat, loc.lng, kaaba.lat, kaaba.lng) < 1) {
			notes.push(this.t('nearKaaba'));
		}
		this.ui.setLocation(notes.join(' '));

		this.beginCompass();
	};

	Finder.prototype.beginCompass = function () {
		var self = this;
		var run = this.run;

		if (this.bearing === null) {
			return;
		}
		if (this.desktop) {
			this.showFallback(this.t('desktopFallback'));
			return;
		}
		if (!C.Sensor.isSupported()) {
			this.showFallback(this.t('noSensor'));
			return;
		}
		if (!this.orientation && !P.orientationNeedsPermission()) {
			this.orientation = Promise.resolve('not-required');
		}
		if (!this.orientation) {
			// iOS and no tap-bound permission request happened yet.
			this.showPermissionNeeded();
			return;
		}

		this.setState('permission');
		this.ui.busy(this.t('startingCompass'));

		this.orientation.then(function (result) {
			if (run !== self.run || self.state !== 'permission') {
				return;
			}
			if (result === 'granted' || result === 'not-required') {
				self.target = null;
				self.display = null;
				self.sensor.start();
			} else if (result === 'needs-gesture') {
				self.showPermissionNeeded();
			} else {
				self.showFallback(self.t('sensorDenied'));
			}
		});
	};

	Finder.prototype.showPermissionNeeded = function () {
		this.stopCompass();
		this.setState('permission');
		this.ui.showResult('permission');
		this.ui.setFallback(this.t('sensorNeedsTap'), this.bearing, C.toMagneticBearing(this.bearing, this.decl));
		this.ui.announce(this.t('sensorNeedsTap'));
		this.ui.focusAction('enable-compass');
	};

	Finder.prototype.showFallback = function (reason) {
		this.stopCompass();
		this.setState('fallback');
		this.ui.showResult('fallback');
		this.ui.setFallback(reason, this.bearing, C.toMagneticBearing(this.bearing, this.decl));
		this.ui.announce(this.t('fallbackReady'));
		this.track('fallback');
	};

	/* ---------------------------------------------------------------- */
	/* Live compass                                                      */
	/* ---------------------------------------------------------------- */

	Finder.prototype.onReading = function (reading) {
		if (this.state === 'permission') {
			this.setState('live');
			this.ui.showResult('live');
			this.ui.announce(this.t('liveReady'));
			this.track('compass_start');
			this.startLoop();
		}
		if (this.state !== 'live') {
			return;
		}

		var ref = (this.cfg.headingRef && this.cfg.headingRef[reading.source]) || 'magnetic';
		this.target = C.toTrueHeading(reading.heading, ref, this.decl);
		this.updateWarning(reading);
	};

	Finder.prototype.updateWarning = function (reading) {
		var now = Date.now();
		var text = null;

		if (reading.tilted) {
			text = this.t('tilted');
		} else if (reading.unstable) {
			text = this.t('interference');
			if (this.cfg.show && this.cfg.show.calibration) {
				this.ui.openCalibration();
			}
		} else if (C.screenAngle() % 180 !== 0) {
			text = this.t('landscape');
		}

		if (text) {
			this.warnUntil = now + 2500;
			this.ui.setWarning(text);
		} else if (now > this.warnUntil) {
			this.ui.setWarning(null);
		}
	};

	Finder.prototype.onSensorUnavailable = function (reason) {
		if (this.state === 'permission' || this.state === 'live') {
			this.showFallback(this.t(reason === 'unsupported' ? 'noSensor' : 'noReadings'));
		}
	};

	Finder.prototype.startLoop = function () {
		if (this.raf === null) {
			this.lastFrame = 0;
			this.raf = root.requestAnimationFrame(this.frame);
		}
	};

	/** Stop the sensor and rendering while the page is hidden or cached; resume() restarts them. */
	Finder.prototype.pause = function () {
		if (!this.paused && this.sensor.isRunning()) {
			this.paused = true;
			this.sensor.stop();
			this.stopLoop();
		}
	};

	Finder.prototype.resume = function () {
		if (!this.paused) {
			return;
		}
		this.paused = false;
		if (this.state === 'live' || this.state === 'permission') {
			// Wait for a fresh reading instead of animating from the stale heading.
			this.target = null;
			this.display = null;
			this.sensor.start();
			if (this.state === 'live') {
				this.startLoop();
			}
		}
	};

	Finder.prototype.stopLoop = function () {
		if (this.raf !== null) {
			root.cancelAnimationFrame(this.raf);
			this.raf = null;
		}
	};

	Finder.prototype.frame = function (ts) {
		this.raf = root.requestAnimationFrame(this.frame);

		if (!this.el.isConnected) {
			this.destroy();
			return;
		}
		if (this.target === null) {
			return;
		}

		// Frame-rate independent circular smoothing.
		var dt = this.lastFrame ? Math.min(ts - this.lastFrame, 250) : 16;
		var tau = reducedMotion && reducedMotion.matches ? 60 : 150;
		this.lastFrame = ts;
		this.display = this.display === null ? this.target : C.smooth(this.display, this.target, 1 - Math.exp(-dt / tau));

		var d = C.diff(this.bearing, this.display);
		var tol = this.cfg.tolerance || 5;
		// Hysteresis so the aligned state does not flicker at the edge.
		var aligned = this.aligned ? Math.abs(d) <= tol + 2 : Math.abs(d) <= tol;

		this.ui.setRotation(-this.display, this.bearing);
		this.ui.setHeading(this.display);

		if (aligned !== this.aligned) {
			this.aligned = aligned;
			this.ui.setAligned(aligned);
			this.ui.announce(this.t(aligned ? 'aligned' : 'alignedLost'));
			if (aligned) {
				this.track('aligned');
				this.vibrate();
			}
		}
		this.ui.setGuidance(d, aligned);
	};

	Finder.prototype.vibrate = function () {
		if (reducedMotion && reducedMotion.matches) {
			return;
		}
		try {
			if (root.navigator && typeof root.navigator.vibrate === 'function') {
				root.navigator.vibrate(40);
			}
		} catch (e) {
			// Vibration is optional.
		}
	};

	Finder.prototype.stopCompass = function () {
		this.sensor.stop();
		this.stopLoop();
		this.paused = false;
		this.target = null;
		this.display = null;
		if (this.aligned) {
			this.aligned = false;
			this.ui.setAligned(false);
		}
	};

	/* ---------------------------------------------------------------- */
	/* Anonymous analytics: event name only, once per page view          */
	/* ---------------------------------------------------------------- */

	Finder.prototype.track = function (event) {
		if (!this.cfg.analytics || !this.cfg.restUrl || this.tracked[event] || typeof root.fetch !== 'function') {
			return;
		}
		this.tracked[event] = true;
		try {
			root.fetch(this.cfg.restUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ event: event }),
				credentials: 'omit',
				keepalive: true
			}).catch(function () {});
		} catch (e) {
			// Analytics must never affect the tool.
		}
	};

	/* ---------------------------------------------------------------- */
	/* Bootstrap                                                         */
	/* ---------------------------------------------------------------- */

	function init(scope) {
		var nodes = (scope || doc).querySelectorAll('.kzqf[data-kzqf-config]:not([data-kzqf-ready])');
		Array.prototype.forEach.call(nodes, function (node) {
			var cfg;
			try {
				cfg = JSON.parse(node.getAttribute('data-kzqf-config') || '');
			} catch (e) {
				cfg = null;
			}
			node.setAttribute('data-kzqf-ready', '1');
			if (!cfg || !cfg.kaaba || !cfg.i18n) {
				return;
			}
			var finder = new Finder(node, cfg);
			if (isDesktop()) {
				finder.showDesktop();
			}
		});
	}

	/** Elementor editor re-renders widgets without reloading the page. */
	function watchEditor() {
		if (typeof root.MutationObserver !== 'function' || !/[?&]elementor-preview=/.test(root.location.search)) {
			return;
		}
		var pending = null;
		new root.MutationObserver(function () {
			if (pending === null) {
				pending = root.setTimeout(function () {
					pending = null;
					init();
				}, 150);
			}
		}).observe(doc.body, { childList: true, subtree: true });
	}

	function boot() {
		init();
		watchEditor();
	}

	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
}(window));
