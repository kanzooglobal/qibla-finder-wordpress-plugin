/**
 * Unit tests for the browser modules (compass math, World Magnetic Model, city search,
 * coordinate parsing). Plain Node, no dependencies:  node tests/unit.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const JS = path.join(ROOT, 'kanzoo-live-qibla-finder', 'assets', 'js');
const FIXTURES = path.join(__dirname, 'fixtures');

const win = { setTimeout, clearTimeout, screen: {}, navigator: {}, addEventListener() {}, removeEventListener() {} };
win.window = win;
vm.createContext(win);
['compass.js', 'location.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), win, { filename: f }));
const C = win.KZQF.compass;
const L = win.KZQF.location;

let passed = 0;
const failures = [];
function test(name, fn) {
	try {
		fn();
		passed++;
	} catch (e) {
		failures.push(name + '\n    ' + e.message);
	}
}
const near = (actual, expected, tol, msg) =>
	assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected} ±${tol}, got ${actual}`);

test('JavaScript files are plain ASCII (they must work whatever charset the server sends)', () => {
	fs.readdirSync(JS).forEach((f) => {
		const bad = fs.readFileSync(path.join(JS, f)).findIndex((b) => b > 0x7f);
		assert.strictEqual(bad, -1, `${f} has a non-ASCII byte at offset ${bad}`);
	});
});

test('embedded WMM2025 coefficients equal the NOAA WMM2025.COF file', () => {
	const cof = fs.readFileSync(path.join(FIXTURES, 'WMM2025.COF'), 'utf8').split('\n').slice(1)
		.map((l) => l.trim().split(/\s+/).map(Number)).filter((r) => r.length === 6 && r[0] < 99);
	const src = fs.readFileSync(path.join(JS, 'compass.js'), 'utf8');
	const embedded = JSON.parse(src.match(/WMM_COEF = (\[[\s\S]*?\]);/)[1]);
	assert.strictEqual(embedded.length, cof.length);
	cof.forEach((row, i) => assert.deepStrictEqual(embedded[i], row, `row ${i}`));
});

test('WMM2025 matches all NOAA test values (declination and inclination within 0.01°)', () => {
	const rows = fs.readFileSync(path.join(FIXTURES, 'WMM2025_TestValues.txt'), 'utf8').split('\n')
		.filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/).map(Number));
	assert.ok(rows.length >= 100);
	rows.forEach((r) => {
		const f = C.magneticField(r[2], r[3], r[1], r[0]);
		near(f.declination, r[4], 0.01, `declination at ${r[0]} ${r[2]},${r[3]}`);
		near(f.inclination, r[5], 0.01, `inclination at ${r[0]} ${r[2]},${r[3]}`);
	});
});

test('Qibla bearings for reference cities', () => {
	const K = [21.4225, 39.8262];
	[[40.7128, -74.006, 58.5], [41.8781, -87.6298, 48.7], [34.0522, -118.2437, 23.9], [51.5074, -0.1278, 119.0],
		[-6.2088, 106.8456, 295.2], [24.8607, 67.0011, 267.7]].forEach(([lat, lng, expected]) =>
		near(C.qiblaBearing(lat, lng, K[0], K[1]), expected, 0.1, `bearing from ${lat},${lng}`));
});

test('declination sign: east positive, true = magnetic + declination', () => {
	const d = new Date('2026-10-06T00:00:00Z');
	near(C.declination(47.6062, -122.3321, d), 14.9, 0.2, 'Seattle');
	near(C.declination(40.7128, -74.006, d), -12.5, 0.2, 'New York');
	near(C.toTrueHeading(71, 'magnetic', -12.5), 58.5, 1e-9, 'magnetic -> true');
	near(C.toTrueHeading(58.5, 'true', -12.5), 58.5, 1e-9, 'true source untouched');
	near(C.toMagneticBearing(58.5, -12.5), 71, 1e-9, 'true -> magnetic');
});

test('circular angle helpers', () => {
	assert.strictEqual(C.normalize(-10), 350);
	assert.strictEqual(C.normalize(720), 0);
	assert.strictEqual(C.diff(1, 359), 2);
	assert.strictEqual(C.diff(359, 1), -2);
	assert.strictEqual(C.smooth(359, 1, 0.5), 0);
});

test('device orientation event conventions', () => {
	assert.strictEqual(C.readEvent({ type: 'deviceorientationabsolute', alpha: 90, beta: 0, gamma: 0 }, 0).heading, 270);
	assert.strictEqual(C.readEvent({ type: 'deviceorientationabsolute', alpha: 90, beta: 0, gamma: 0 }, 90).heading, 0);
	assert.strictEqual(C.readEvent({ webkitCompassHeading: 42, beta: 0, gamma: 0 }, 0).heading, 42);
	assert.strictEqual(C.readEvent({ webkitCompassHeading: -1, alpha: 10, absolute: false }, 0), null);
	assert.strictEqual(C.readEvent({ type: 'deviceorientation', alpha: 10, absolute: false }, 0), null);
	assert.strictEqual(C.readEvent({ webkitCompassHeading: 0, beta: 70, gamma: 0 }, 0).tilted, true);
});

test('city list: 322 unique labels with valid coordinates', () => {
	const labels = L.cityLabels();
	assert.strictEqual(labels.length, 322);
	assert.strictEqual(new Set(labels).size, labels.length);
	labels.forEach((label) => {
		const c = L.findCity(label);
		assert.ok(c && c.label === label, `${label} finds itself`);
		assert.ok(Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180, label);
	});
});

test('city search', () => {
	const cases = {
		'Chicago': 'Chicago, IL, USA',
		'chicago, il': 'Chicago, IL, USA',
		'Chicago, Illinois, USA 60601': 'Chicago, IL, USA',
		'chic': 'Chicago, IL, USA',
		'NYC': 'New York, NY, USA',
		'New York City': 'New York, NY, USA',
		'New York, New York': 'New York, NY, USA',
		'LA': 'Los Angeles, CA, USA',
		'L.A.': 'Los Angeles, CA, USA',
		'SF': 'San Francisco, CA, USA',
		'Washington, D.C.': 'Washington, DC, USA',
		'Washington': 'Washington, DC, USA',
		'Spokane, Washington': 'Spokane, WA, USA',
		'Portland': 'Portland, OR, USA',
		'Portland, Oregon': 'Portland, OR, USA',
		'Portland ME': 'Portland, ME, USA',
		'Portland, Maine': 'Portland, ME, USA',
		'Charleston, West Virginia': 'Charleston, WV, USA',
		'Saint Louis': 'St. Louis, MO, USA',
		'St Louis': 'St. Louis, MO, USA',
		'Ft Worth': 'Fort Worth, TX, USA',
		'Springfield': 'Springfield, MO, USA',
		'Springfield, IL': 'Springfield, IL, USA',
		'Birmingham': 'Birmingham, UK',
		'Birmingham, Alabama': 'Birmingham, AL, USA',
		'London': 'London, UK',
		'London, England': 'London, UK',
		'London Canada': 'London, ON, Canada',
		'London, Ontario': 'London, ON, Canada',
		'Mecca': 'Makkah, Saudi Arabia',
		'Mecca, Saudi Arabia': 'Makkah, Saudi Arabia',
		'Medina': 'Madinah, Saudi Arabia',
		'Bombay': 'Mumbai, India',
		'Sao Paulo': 'Sao Paulo, Brazil',
		'São Paulo': 'Sao Paulo, Brazil',
		'Dubai, United Arab Emirates': 'Dubai, UAE',
		'Kuala Lumpur': 'Kuala Lumpur, Malaysia',
		'Cairo، Egypt': 'Cairo, Egypt',
		'Windsor, CA': null,
		'Paris, Texas': null,
		'Kansas City, KS': null,
		'a': null,
		'me': null,
		'Atlantis': null,
		'': null
	};
	Object.keys(cases).forEach((q) => {
		const r = L.findCity(q);
		assert.strictEqual(r ? r.label : null, cases[q], `findCity(${JSON.stringify(q)})`);
	});
});

test('coordinate parsing', () => {
	const cases = {
		'40.71, -74.01': [40.71, -74.01],
		'40.71 -74.01': [40.71, -74.01],
		'40.7128,-74.0060': [40.7128, -74.006],
		'40,-74': [40, -74],
		'40, 71': [40, 71],
		'40.71N 74.01W': [40.71, -74.01],
		'40.71° N, 74.01° W': [40.71, -74.01],
		'33.87 S 151.21 E': [-33.87, 151.21],
		'40,71 -74,01': [40.71, -74.01],
		'40,71; -74,01': [40.71, -74.01],
		'40,71': null,
		'91, 10': null,
		'10, 181': null,
		'Chicago': null
	};
	Object.keys(cases).forEach((q) => {
		const r = L.parseCoordinates(q);
		const got = r ? [r.lat, r.lng] : null;
		assert.deepStrictEqual(got, cases[q], `parseCoordinates(${JSON.stringify(q)})`);
	});
});

/* ---------------------------------------------------------------------- */
/* Bundled translations                                                    */
/* ---------------------------------------------------------------------- */

const LANG_DIR = path.join(ROOT, 'kanzoo-live-qibla-finder', 'languages');
const DOMAIN = 'kanzoo-live-qibla-finder';
const LOCALES = ['ar', 'bn_BD', 'fr_FR', 'id_ID', 'ms_MY', 'tr_TR', 'ur'];
// Product names and technical terms that must appear unchanged in every translation.
const PROTECTED = ['[qibla_finder]', 'Live Qibla Finder', 'GPS', 'HTTPS', 'OpenStreetMap', 'Nominatim',
	'nominatim.openstreetmap.org', 'Elementor', 'WordPress', 'Kanzoo Global', 'shariah-live-qibla-finder'];

/** Minimal .po reader: [{ctx, id, str}] (no plurals are used by this plugin). */
function readPo(file) {
	const entries = [];
	let cur = null;
	let field = null;
	const unquote = (s) => JSON.parse(s.replace(/\\(?!["\\nt])/g, '\\\\'));
	fs.readFileSync(file, 'utf8').split('\n').forEach((line) => {
		const m = line.match(/^(msgctxt|msgid|msgstr) (".*")$/);
		if (m) {
			if (m[1] !== 'msgstr' && (!cur || cur.str !== undefined)) {
				cur = { ctx: '' };
				entries.push(cur);
			}
			field = { msgctxt: 'ctx', msgid: 'id', msgstr: 'str' }[m[1]];
			cur[field] = unquote(m[2]);
		} else if (/^".*"$/.test(line) && cur) {
			cur[field] += unquote(line);
		} else if (!line.trim()) {
			field = null;
		}
	});
	return entries.filter((e) => e.id !== '');
}

const placeholders = (s) => (s.match(/%(\d+\$)?[sd]/g) || []).sort().join(' ');
const count = (s, sub) => s.split(sub).length - 1;

test('translations: every locale is complete, compiled, and keeps placeholders and product terms', () => {
	const pot = readPo(path.join(LANG_DIR, DOMAIN + '.pot'));
	assert.ok(pot.length > 100, 'POT has the plugin strings');
	const blockScriptHash = require('crypto').createHash('md5').update('blocks/qibla-finder/index.js').digest('hex');
	LOCALES.forEach((locale) => {
		const base = path.join(LANG_DIR, `${DOMAIN}-${locale}`);
		['.po', '.mo', '.l10n.php', `-${blockScriptHash}.json`].forEach((ext) =>
			assert.ok(fs.existsSync(base + ext), `${locale}: missing ${path.basename(base + ext)}`));
		const po = new Map(readPo(base + '.po').map((e) => [e.ctx + '\u0004' + e.id, e.str]));
		pot.forEach((src) => {
			const where = `${locale}: ${JSON.stringify(src.id.slice(0, 50))}`;
			const str = po.get(src.ctx + '\u0004' + src.id);
			assert.ok(str, `${where} is untranslated`);
			assert.strictEqual(placeholders(str), placeholders(src.id), `${where} placeholders`);
			assert.strictEqual(count(str, '\u203a'), count(src.id, '\u203a'), `${where} menu separators`);
			if (src.id.endsWith('\u2026')) {
				assert.ok(str.endsWith('\u2026'), `${where} keeps the ellipsis`);
			}
			PROTECTED.forEach((term) => {
				if (src.id.includes(term)) {
					assert.ok(str.includes(term), `${where} keeps "${term}"`);
				}
			});
		});
	});
});

if (failures.length) {
	console.error(`${failures.length} failed, ${passed} passed\n\n  ` + failures.join('\n\n  '));
	process.exit(1);
}
console.log(`All ${passed} unit test groups passed.`);
