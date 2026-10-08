/**
 * Live Qibla Finder - compass module.
 *
 * Angle math, great-circle Qibla bearing, magnetic declination (World Magnetic
 * Model 2025, computed locally) and the device-orientation heading sensor.
 *
 * Heading convention used everywhere in this plugin: degrees clockwise from
 * north for the direction the TOP of the screen points, phone lying flat.
 */
(function (root) {
	'use strict';

	var KZQF = root.KZQF = root.KZQF || {};
	var D2R = Math.PI / 180;
	var R2D = 180 / Math.PI;

	/* ------------------------------------------------------------------ */
	/* Angle math                                                          */
	/* ------------------------------------------------------------------ */

	/** Normalize any angle to [0, 360). */
	function normalize(angle) {
		var a = angle % 360;
		return a < 0 ? a + 360 : a + 0;
	}

	/** Signed shortest difference target - current in (-180, 180]. Positive = turn right (clockwise). */
	function diff(target, current) {
		var d = normalize(target - current);
		return d > 180 ? d - 360 : d;
	}

	/** Circular-aware exponential smoothing: 359 -> 1 moves through 0, never through 180. */
	function smooth(current, target, factor) {
		return normalize(current + diff(target, current) * factor);
	}

	/** Initial great-circle bearing from (lat, lng) to (toLat, toLng), degrees from true north. */
	function qiblaBearing(lat, lng, toLat, toLng) {
		var p1 = lat * D2R;
		var p2 = toLat * D2R;
		var dl = (toLng - lng) * D2R;
		var y = Math.sin(dl) * Math.cos(p2);
		var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
		return normalize(Math.atan2(y, x) * R2D);
	}

	/** Great-circle distance in kilometres (haversine). */
	function distanceKm(lat, lng, toLat, toLng) {
		var dp = (toLat - lat) * D2R;
		var dl = (toLng - lng) * D2R;
		var a = Math.sin(dp / 2) * Math.sin(dp / 2) +
			Math.cos(lat * D2R) * Math.cos(toLat * D2R) * Math.sin(dl / 2) * Math.sin(dl / 2);
		return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}

	/* ------------------------------------------------------------------ */
	/* World Magnetic Model 2025 (NOAA NCEI / BGS), epoch 2025.0,          */
	/* valid 2025.0-2030.0. Rows: [n, m, g, h, dg/dt, dh/dt] in nT, nT/yr. */
	/* ------------------------------------------------------------------ */

	var WMM_EPOCH = 2025.0;
	var WMM_MAX_N = 12;
	var WMM_COEF = [
		[1,0,-29351.8,0.0,12.0,0.0],[1,1,-1410.8,4545.4,9.7,-21.5],[2,0,-2556.6,0.0,-11.6,0.0],[2,1,2951.1,-3133.6,-5.2,-27.7],
		[2,2,1649.3,-815.1,-8.0,-12.1],[3,0,1361.0,0.0,-1.3,0.0],[3,1,-2404.1,-56.6,-4.2,4.0],[3,2,1243.8,237.5,0.4,-0.3],
		[3,3,453.6,-549.5,-15.6,-4.1],[4,0,895.0,0.0,-1.6,0.0],[4,1,799.5,278.6,-2.4,-1.1],[4,2,55.7,-133.9,-6.0,4.1],
		[4,3,-281.1,212.0,5.6,1.6],[4,4,12.1,-375.6,-7.0,-4.4],[5,0,-233.2,0.0,0.6,0.0],[5,1,368.9,45.4,1.4,-0.5],
		[5,2,187.2,220.2,0.0,2.2],[5,3,-138.7,-122.9,0.6,0.4],[5,4,-142.0,43.0,2.2,1.7],[5,5,20.9,106.1,0.9,1.9],
		[6,0,64.4,0.0,-0.2,0.0],[6,1,63.8,-18.4,-0.4,0.3],[6,2,76.9,16.8,0.9,-1.6],[6,3,-115.7,48.8,1.2,-0.4],
		[6,4,-40.9,-59.8,-0.9,0.9],[6,5,14.9,10.9,0.3,0.7],[6,6,-60.7,72.7,0.9,0.9],[7,0,79.5,0.0,-0.0,0.0],
		[7,1,-77.0,-48.9,-0.1,0.6],[7,2,-8.8,-14.4,-0.1,0.5],[7,3,59.3,-1.0,0.5,-0.8],[7,4,15.8,23.4,-0.1,0.0],
		[7,5,2.5,-7.4,-0.8,-1.0],[7,6,-11.1,-25.1,-0.8,0.6],[7,7,14.2,-2.3,0.8,-0.2],[8,0,23.2,0.0,-0.1,0.0],
		[8,1,10.8,7.1,0.2,-0.2],[8,2,-17.5,-12.6,0.0,0.5],[8,3,2.0,11.4,0.5,-0.4],[8,4,-21.7,-9.7,-0.1,0.4],
		[8,5,16.9,12.7,0.3,-0.5],[8,6,15.0,0.7,0.2,-0.6],[8,7,-16.8,-5.2,-0.0,0.3],[8,8,0.9,3.9,0.2,0.2],
		[9,0,4.6,0.0,-0.0,0.0],[9,1,7.8,-24.8,-0.1,-0.3],[9,2,3.0,12.2,0.1,0.3],[9,3,-0.2,8.3,0.3,-0.3],
		[9,4,-2.5,-3.3,-0.3,0.3],[9,5,-13.1,-5.2,0.0,0.2],[9,6,2.4,7.2,0.3,-0.1],[9,7,8.6,-0.6,-0.1,-0.2],
		[9,8,-8.7,0.8,0.1,0.4],[9,9,-12.9,10.0,-0.1,0.1],[10,0,-1.3,0.0,0.1,0.0],[10,1,-6.4,3.3,0.0,0.0],
		[10,2,0.2,0.0,0.1,-0.0],[10,3,2.0,2.4,0.1,-0.2],[10,4,-1.0,5.3,-0.0,0.1],[10,5,-0.6,-9.1,-0.3,-0.1],
		[10,6,-0.9,0.4,0.0,0.1],[10,7,1.5,-4.2,-0.1,0.0],[10,8,0.9,-3.8,-0.1,-0.1],[10,9,-2.7,0.9,-0.0,0.2],
		[10,10,-3.9,-9.1,-0.0,-0.0],[11,0,2.9,0.0,0.0,0.0],[11,1,-1.5,0.0,-0.0,-0.0],[11,2,-2.5,2.9,0.0,0.1],
		[11,3,2.4,-0.6,0.0,-0.0],[11,4,-0.6,0.2,0.0,0.1],[11,5,-0.1,0.5,-0.1,-0.0],[11,6,-0.6,-0.3,0.0,-0.0],
		[11,7,-0.1,-1.2,-0.0,0.1],[11,8,1.1,-1.7,-0.1,-0.0],[11,9,-1.0,-2.9,-0.1,0.0],[11,10,-0.2,-1.8,-0.1,0.0],
		[11,11,2.6,-2.3,-0.1,0.0],[12,0,-2.0,0.0,0.0,0.0],[12,1,-0.2,-1.3,0.0,-0.0],[12,2,0.3,0.7,-0.0,0.0],
		[12,3,1.2,1.0,-0.0,-0.1],[12,4,-1.3,-1.4,-0.0,0.1],[12,5,0.6,-0.0,-0.0,-0.0],[12,6,0.6,0.6,0.1,-0.0],
		[12,7,0.5,-0.1,-0.0,-0.0],[12,8,-0.1,0.8,0.0,0.0],[12,9,-0.4,0.1,0.0,-0.0],[12,10,-0.2,-1.0,-0.1,-0.0],
		[12,11,-1.3,0.1,-0.0,0.0],[12,12,-0.7,0.2,-0.1,-0.1]
	];

	/** Decimal year (UTC) for a Date. */
	function decimalYear(date) {
		var y = date.getUTCFullYear();
		var start = Date.UTC(y, 0, 1);
		var end = Date.UTC(y + 1, 0, 1);
		return y + (date.getTime() - start) / (end - start);
	}

	/**
	 * Main field at a geodetic position.
	 *
	 * @param {number} lat  Geodetic latitude, degrees.
	 * @param {number} lng  Longitude, degrees.
	 * @param {number} altKm Height above the WGS-84 ellipsoid, km.
	 * @param {number} year Decimal year.
	 * @return {{declination:number, inclination:number, x:number, y:number, z:number, valid:boolean}}
	 */
	function magneticField(lat, lng, altKm, year) {
		var dt = year - WMM_EPOCH;
		var a = 6378.137;
		var f = 1 / 298.257223563;
		var e2 = f * (2 - f);
		var re = 6371.2;
		var phi = lat * D2R;
		var lam = lng * D2R;
		var sinPhi = Math.sin(phi);
		var cosPhi = Math.cos(phi);
		var n, m;

		// Geodetic -> geocentric spherical coordinates.
		var rc = a / Math.sqrt(1 - e2 * sinPhi * sinPhi);
		var p = (rc + altKm) * cosPhi;
		var zc = (rc * (1 - e2) + altKm) * sinPhi;
		var r = Math.sqrt(p * p + zc * zc);
		var phiC = Math.asin(zc / r);
		var cosT = Math.sin(phiC); // cos(colatitude)
		var sinT = Math.max(Math.cos(phiC), 1e-10); // sin(colatitude), guarded at the poles

		// Schmidt semi-normalized associated Legendre functions and d/d(colatitude).
		var P = [[1]];
		var dP = [[0]];
		for (n = 1; n <= WMM_MAX_N; n++) {
			P[n] = [];
			dP[n] = [];
			for (m = 0; m <= n; m++) {
				if (m === n) {
					var k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
					P[n][n] = k * sinT * P[n - 1][n - 1];
					dP[n][n] = k * (cosT * P[n - 1][n - 1] + sinT * dP[n - 1][n - 1]);
				} else {
					var s1 = Math.sqrt(n * n - m * m);
					var s2 = Math.sqrt((n - 1) * (n - 1) - m * m);
					var p2 = n - 2 >= m ? P[n - 2][m] : 0;
					var dp2 = n - 2 >= m ? dP[n - 2][m] : 0;
					P[n][m] = ((2 * n - 1) * cosT * P[n - 1][m] - s2 * p2) / s1;
					dP[n][m] = ((2 * n - 1) * (cosT * dP[n - 1][m] - sinT * P[n - 1][m]) - s2 * dp2) / s1;
				}
			}
		}

		var cosL = [];
		var sinL = [];
		for (m = 0; m <= WMM_MAX_N; m++) {
			cosL[m] = Math.cos(m * lam);
			sinL[m] = Math.sin(m * lam);
		}

		var br = 0;
		var bt = 0;
		var bp = 0;
		var ratio = re / r;
		for (var i = 0; i < WMM_COEF.length; i++) {
			var c = WMM_COEF[i];
			n = c[0];
			m = c[1];
			var g = c[2] + dt * c[4];
			var h = c[3] + dt * c[5];
			var fn = Math.pow(ratio, n + 2);
			var gc = g * cosL[m] + h * sinL[m];
			br += (n + 1) * fn * gc * P[n][m];
			bt -= fn * gc * dP[n][m];
			bp += fn * m * (g * sinL[m] - h * cosL[m]) * P[n][m];
		}
		bp /= sinT;

		// Geocentric north/east/down -> geodetic.
		var xp = -bt;
		var zp = -br;
		var psi = phiC - phi;
		var x = xp * Math.cos(psi) - zp * Math.sin(psi);
		var z = xp * Math.sin(psi) + zp * Math.cos(psi);
		var y = bp;

		return {
			declination: Math.atan2(y, x) * R2D,
			inclination: Math.atan2(z, Math.sqrt(x * x + y * y)) * R2D,
			x: x,
			y: y,
			z: z,
			valid: dt >= 0 && dt <= 5
		};
	}

	/** Magnetic declination (degrees, east positive) at sea level for a date (default now). */
	function declination(lat, lng, date) {
		return magneticField(lat, lng, 0, decimalYear(date || new Date())).declination;
	}

	/**
	 * Convert a sensor heading to a true-north heading.
	 * Declination is applied in this single place, and only for sources that report
	 * magnetic north, so it can never be applied twice.
	 */
	function toTrueHeading(heading, reference, decl) {
		return reference === 'true' ? normalize(heading) : normalize(heading + decl);
	}

	/** Magnetic bearing for display on a magnetic compass. */
	function toMagneticBearing(trueBearing, decl) {
		return normalize(trueBearing - decl);
	}

	/* ------------------------------------------------------------------ */
	/* Orientation sensor                                                  */
	/* ------------------------------------------------------------------ */

	/** Current screen rotation in degrees (0, 90, 180, 270). */
	function screenAngle() {
		var so = root.screen && root.screen.orientation;
		if (so && typeof so.angle === 'number') {
			return normalize(so.angle);
		}
		if (typeof root.orientation === 'number') {
			return normalize(root.orientation);
		}
		return 0;
	}

	/**
	 * Convert one DeviceOrientation event to a raw heading for the top of the screen.
	 * Returns null for events without an absolute (north-referenced) heading.
	 *
	 * iOS Safari/Chrome: webkitCompassHeading, clockwise from magnetic north (device top, portrait).
	 * Android Chrome/Samsung: deviceorientationabsolute alpha, counter-clockwise from magnetic north.
	 * Firefox Android: deviceorientation with absolute === true, same alpha convention.
	 */
	function readEvent(e, angle) {
		var raw = null;
		var source = null;
		var accuracy = null;

		if (typeof e.webkitCompassHeading === 'number' && isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
			raw = e.webkitCompassHeading;
			source = 'ios';
			accuracy = typeof e.webkitCompassAccuracy === 'number' ? e.webkitCompassAccuracy : null;
		} else if ((e.absolute === true || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number' && isFinite(e.alpha)) {
			raw = 360 - e.alpha;
			source = 'absolute';
		}

		if (raw === null) {
			return null;
		}

		return {
			heading: normalize(raw + angle),
			source: source,
			accuracy: accuracy,
			tilted: typeof e.beta === 'number' && typeof e.gamma === 'number' && (Math.abs(e.beta) > 45 || Math.abs(e.gamma) > 45)
		};
	}

	/**
	 * Timings in milliseconds. KZQF.timing can override them (the browser tests use short ones).
	 * slowAfter: no heading yet, so tell the user what to do while still waiting.
	 * giveUpAfter: show the direction without the live compass, but keep listening for late readings.
	 * stallAfter: readings stopped while live, so quietly re-subscribe to the sensor events.
	 * promptWait / permissionWait: how long to wait for the iOS motion prompt before moving on.
	 */
	var TIMING = { slowAfter: 3000, giveUpAfter: 10000, stallAfter: 4000, promptWait: 8000, permissionWait: 8000 };

	function timing(name) {
		var t = KZQF.timing;
		return t && typeof t[name] === 'number' ? t[name] : TIMING[name];
	}

	function newStats() {
		return { started: 0, events: {}, withData: 0, valid: 0, firstValidMs: null, resubscribed: 0, last: null };
	}

	/**
	 * Heading sensor.
	 *
	 * Listens to deviceorientationabsolute (Android) and deviceorientation (iOS, Firefox) together and
	 * keeps whichever first delivers a north-referenced heading. Startup problems are reported through
	 * opts.onStatus: 'slow' (no sensor data) or 'no-heading' (orientation data but no compass heading,
	 * e.g. an uncalibrated iPhone compass or a relative-only sensor) after slowAfter, then
	 * 'gave-up-no-events' or 'gave-up-no-heading' after giveUpAfter. Giving up does not stop listening,
	 * so a late first reading still arrives through opts.onReading.
	 *
	 * @param {{onReading: function(Object), onStatus: function(string)}} opts
	 */
	function Sensor(opts) {
		this.opts = opts;
		this.names = [];
		this.timers = [];
		this.watchdog = null;
		this.received = false;
		this.lastReadingAt = 0;
		this.samples = [];
		this.stats = newStats();
		this.handler = this.handle.bind(this);
	}

	Sensor.isSupported = function () {
		return typeof root.DeviceOrientationEvent !== 'undefined';
	};

	Sensor.prototype.listen = function (names) {
		var self = this;
		names.forEach(function (name) {
			root.addEventListener(name, self.handler, false);
		});
		this.names = names;
	};

	Sensor.prototype.unlisten = function () {
		var self = this;
		this.names.forEach(function (name) {
			root.removeEventListener(name, self.handler, false);
		});
		this.names = [];
	};

	Sensor.prototype.start = function () {
		var self = this;
		this.stop();

		if (!Sensor.isSupported()) {
			this.opts.onStatus('unsupported');
			return;
		}

		this.received = false;
		this.stats = newStats();
		this.stats.started = Date.now();
		this.listen('ondeviceorientationabsolute' in root ? ['deviceorientationabsolute', 'deviceorientation'] : ['deviceorientation']);

		this.timers.push(root.setTimeout(function () {
			if (!self.received) {
				self.opts.onStatus(self.stats.withData ? 'no-heading' : 'slow');
			}
		}, timing('slowAfter')));
		this.timers.push(root.setTimeout(function () {
			if (!self.received) {
				self.opts.onStatus(self.stats.withData ? 'gave-up-no-heading' : 'gave-up-no-events');
			}
		}, timing('giveUpAfter')));
		this.watchdog = root.setInterval(function () {
			self.checkStall();
		}, Math.min(1000, timing('stallAfter') / 2));
	};

	Sensor.prototype.stop = function () {
		this.unlisten();
		this.timers.forEach(function (timer) {
			root.clearTimeout(timer);
		});
		this.timers = [];
		if (this.watchdog) {
			root.clearInterval(this.watchdog);
			this.watchdog = null;
		}
		this.samples = [];
	};

	Sensor.prototype.isRunning = function () {
		return this.names.length > 0;
	};

	/** Readings stopped after the compass was working (a paused or throttled sensor): re-subscribe. */
	Sensor.prototype.checkStall = function () {
		if (this.received && this.names.length && Date.now() - this.lastReadingAt > timing('stallAfter')) {
			var names = this.names;
			this.unlisten();
			this.listen(names);
			this.lastReadingAt = Date.now();
			this.stats.resubscribed++;
		}
	};

	Sensor.prototype.handle = function (e) {
		var stats = this.stats;
		var self = this;
		stats.events[e.type] = (stats.events[e.type] || 0) + 1;
		// Chrome sends one event with empty values when the device has no orientation sensor.
		if (typeof e.alpha === 'number' || typeof e.webkitCompassHeading === 'number') {
			stats.withData++;
		}
		stats.last = {
			type: e.type,
			alpha: e.alpha,
			beta: e.beta,
			gamma: e.gamma,
			absolute: e.absolute,
			compassHeading: e.webkitCompassHeading,
			compassAccuracy: e.webkitCompassAccuracy
		};

		var reading = readEvent(e, screenAngle());
		if (!reading) {
			return;
		}
		stats.valid++;
		this.lastReadingAt = Date.now();

		if (!this.received) {
			this.received = true;
			stats.firstValidMs = this.lastReadingAt - stats.started;
			// Keep only the event type that delivers headings, so no reading is processed twice.
			this.names.forEach(function (name) {
				if (name !== e.type) {
					root.removeEventListener(name, self.handler, false);
				}
			});
			this.names = [e.type];
		}

		reading.unstable = this.isUnstable(reading.heading) ||
			(reading.source === 'ios' && reading.accuracy !== null && (reading.accuracy < 0 || reading.accuracy > 25));
		this.opts.onReading(reading);
	};

	/** Circular spread of the last readings; large spread suggests interference or calibration need. */
	Sensor.prototype.isUnstable = function (heading) {
		var s = this.samples;
		s.push(heading);
		if (s.length > 15) {
			s.shift();
		}
		if (s.length < 10) {
			return false;
		}
		var sx = 0;
		var sy = 0;
		for (var i = 0; i < s.length; i++) {
			sx += Math.cos(s[i] * D2R);
			sy += Math.sin(s[i] * D2R);
		}
		return Math.sqrt(sx * sx + sy * sy) / s.length < 0.5;
	};

	KZQF.compass = {
		normalize: normalize,
		diff: diff,
		smooth: smooth,
		qiblaBearing: qiblaBearing,
		distanceKm: distanceKm,
		decimalYear: decimalYear,
		magneticField: magneticField,
		declination: declination,
		toTrueHeading: toTrueHeading,
		toMagneticBearing: toMagneticBearing,
		screenAngle: screenAngle,
		readEvent: readEvent,
		Sensor: Sensor,
		timing: timing,
		WMM_EPOCH: WMM_EPOCH
	};
}(window));
