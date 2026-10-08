/**
 * Browser tests: renders [qibla_finder] with tests/render-shortcode.php and drives it in
 * headless Chromium with simulated GPS and compass events.
 *
 * Requires PHP and Playwright (npm i -D playwright, or a global install on NODE_PATH):
 *   node tests/e2e.js
 *
 * These check the plugin's own logic. They do not replace testing on real phones,
 * whose sensors and permission prompts cannot be emulated faithfully.
 */
'use strict';

const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

let chromium;
try {
	({ chromium } = require('playwright'));
} catch (e) {
	console.error('Playwright is required: npm i -D playwright');
	process.exit(1);
}

const PLUGIN = path.join(__dirname, '..', 'kanzoo-live-qibla-finder');
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const NYC = { latitude: 40.7128, longitude: -74.006, accuracy: 20 };
// New York: Qibla 58.5° true, declination -12.5°, so a magnetic heading of 71° faces the Qibla.
const ALPHA_FACING_QIBLA = 360 - 71;

const finders = {};
function finderHtml(count, atts = '') {
	const key = count + '?' + atts;
	if (!finders[key]) {
		finders[key] = execFileSync('php', [path.join(__dirname, 'render-shortcode.php'), String(count), atts], { encoding: 'utf8' });
	}
	return finders[key];
}

const events = [];
const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://localhost');
	if (url.pathname === '/') {
		const charset = url.searchParams.get('charset') || 'utf-8';
		const scripts = ['compass', 'location', 'permissions', 'ui', 'qibla-finder']
			.map((f) => `<script defer src="/plugin/assets/js/${f}.js"></script>`).join('\n');
		res.writeHead(200, { 'Content-Type': `text/html; charset=${charset}` });
		res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/plugin/assets/css/qibla-finder.css"></head>
<body><a id="away" href="/other">away</a>${finderHtml(Number(url.searchParams.get('n') || 1), url.searchParams.get('atts') || '')}${scripts}</body></html>`);
	} else if (url.pathname === '/other') {
		res.writeHead(200, { 'Content-Type': 'text/html' });
		res.end('<p>other page</p>');
	} else if (url.pathname.startsWith('/wp-json/')) {
		let body = '';
		req.on('data', (c) => { body += c; });
		req.on('end', () => {
			events.push(JSON.parse(body).event);
			res.writeHead(204);
			res.end();
		});
	} else if (url.pathname.startsWith('/plugin/')) {
		const file = path.join(PLUGIN, path.normalize(url.pathname.slice('/plugin/'.length)).replace(/^(\.\.[/\\])+/, ''));
		// No charset on purpose: scripts then inherit the page encoding, the case that used to break.
		res.writeHead(200, { 'Content-Type': file.endsWith('.css') ? 'text/css' : 'text/javascript' });
		res.end(fs.readFileSync(file));
	} else {
		res.writeHead(404);
		res.end();
	}
});

let browser;
let base;

async function open(device, { query = '', geolocation = NYC, init, timing, userAgent } = {}) {
	const phone = device === 'android' || device === 'iphone';
	const ctx = await browser.newContext(phone ? {
		userAgent: userAgent || (device === 'android' ? ANDROID : IPHONE),
		isMobile: true,
		hasTouch: true,
		viewport: { width: 390, height: 844 },
		geolocation,
		permissions: ['geolocation']
	} : {});
	// Count location requests, so tests can prove none happen where none should.
	await ctx.addInitScript(() => {
		window.__geoCalls = 0;
		const geo = navigator.geolocation;
		const original = geo.getCurrentPosition.bind(geo);
		geo.getCurrentPosition = (...args) => {
			window.__geoCalls++;
			return window.__hangGps ? undefined : original(...args);
		};
	});
	if (timing) {
		// Shorter compass timings (KZQF.timing is read by compass.js).
		await ctx.addInitScript((t) => { window.KZQF = { timing: t }; }, timing);
	}
	if (init) {
		await ctx.addInitScript(init);
	}
	const page = await ctx.newPage();
	page.errors = [];
	page.on('pageerror', (e) => page.errors.push(e.message));
	await page.goto(base + '/' + query);
	await page.waitForFunction(() => document.querySelectorAll('.kzqf[data-kzqf-ready]').length > 0, null, { timeout: 5000 });
	return page;
}

const state = (page) => page.evaluate(() => {
	const root = document.querySelector('.kzqf');
	const q = (s) => root.querySelector(`[data-kzqf="${s}"]`);
	return {
		state: root.dataset.state,
		aligned: root.classList.contains('kzqf--aligned'),
		panel: [...root.querySelectorAll('[data-kzqf-panel]')].filter((p) => !p.hidden).map((p) => p.dataset.kzqfPanel).join(),
		guidance: q('guidance').textContent,
		bearing: q('bearing').textContent,
		heading: q('heading').textContent,
		warning: q('warning').hidden ? '' : q('warning').textContent,
		geoCalls: window.__geoCalls
	};
});

async function turnTo(page, alpha, beta = 0) {
	for (let i = 0; i < 25; i++) {
		await page.evaluate(([a, b]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: a, beta: b, gamma: 0, absolute: true })), [alpha, beta]);
		await page.waitForTimeout(20);
	}
}

const text = (page, name) => page.evaluate((n) => document.querySelector(`.kzqf [data-kzqf="${n}"]`).textContent, name);
const waitState = (page, wanted) => page.waitForFunction((w) => document.querySelector('.kzqf').dataset.state === w, wanted, { timeout: 10000 });

/** Safari has no absolute-orientation event; Chromium adds it to secure pages after init scripts run. */
const likeSafari = (page) => page.evaluate(() => { delete window.ondeviceorientationabsolute; });

async function startLive(page) {
	await page.click('[data-kzqf-action="start"]');
	await page.waitForFunction(() => document.querySelector('.kzqf').dataset.state === 'permission');
	await turnTo(page, ALPHA_FACING_QIBLA);
	assert.strictEqual((await state(page)).state, 'live');
}

const tests = {
	async 'desktop: mobile message, city calculator, never asks for location'() {
		events.length = 0;
		const page = await open('desktop');
		let s = await state(page);
		assert.strictEqual(s.state, 'desktop');
		assert.strictEqual(s.panel, 'desktop');
		await page.click('[data-kzqf-action="desktop-manual"]');
		assert.strictEqual((await state(page)).panel, 'manual');
		assert.strictEqual(await page.isVisible('.kzqf__panel--manual [data-kzqf-action="start"]'), false, 'no "Try GPS again" on desktop');
		await page.fill('[data-kzqf="manual-input"]', 'Chicago');
		await page.click('[data-kzqf="manual-submit"]');
		await page.waitForFunction(() => document.querySelector('.kzqf').dataset.state === 'fallback');
		s = await state(page);
		assert.strictEqual(s.bearing, '49°');
		assert.strictEqual(s.geoCalls, 0);
		await page.click('.kzqf__panel--result [data-kzqf-action="restart"]');
		assert.strictEqual((await state(page)).panel, 'desktop', 'Start again returns to the desktop message');
		await page.waitForTimeout(100);
		assert.deepStrictEqual(events.sort(), ['fallback', 'tool_start']);
	},

	async 'android: live compass, declination, guidance, alignment, tilt'() {
		const page = await open('android');
		assert.strictEqual((await state(page)).panel, 'idle');
		await page.click('[data-kzqf-action="start"]');
		await page.waitForFunction(() => document.querySelector('.kzqf').dataset.state === 'permission');
		await turnTo(page, 0);
		let s = await state(page);
		assert.strictEqual(s.state, 'live');
		assert.strictEqual(s.bearing, '58°');
		assert.strictEqual(s.heading, '348°', 'magnetic north is 347.5° true in New York');
		assert.strictEqual(s.guidance, 'Turn 71° right');
		await turnTo(page, ALPHA_FACING_QIBLA);
		s = await state(page);
		assert.ok(s.aligned, 'aligned when facing Qibla');
		assert.strictEqual(s.guidance, 'Hold steady');
		await turnTo(page, ALPHA_FACING_QIBLA - 30);
		s = await state(page);
		assert.ok(!s.aligned);
		assert.match(s.guidance, /^Turn (29|30)° left$/);
		await turnTo(page, ALPHA_FACING_QIBLA, 70);
		assert.strictEqual((await state(page)).warning, 'Hold your phone flat for an accurate reading.');
		assert.deepStrictEqual(page.errors, []);
	},

	async 'iphone: motion permission needs a second tap, then live compass'() {
		const page = await open('iphone', {
			init: () => {
				let calls = 0;
				DeviceOrientationEvent.requestPermission = () => (++calls === 1
					? Promise.reject(Object.assign(new Error('gesture'), { name: 'NotAllowedError' }))
					: Promise.resolve('granted'));
			}
		});
		// Safari has no absolute-orientation event. Chromium adds it after init scripts run on secure pages.
		assert.strictEqual(await page.evaluate(() => {
			delete window.ondeviceorientationabsolute;
			return 'ondeviceorientationabsolute' in window;
		}), false);
		await page.click('[data-kzqf-action="start"]');
		await page.waitForSelector('[data-kzqf-action="enable-compass"]:not([hidden])');
		assert.strictEqual((await state(page)).bearing, '58°');
		await page.click('[data-kzqf-action="enable-compass"]');
		for (let i = 0; i < 25; i++) {
			await page.evaluate(() => {
				const e = new Event('deviceorientation');
				Object.assign(e, { webkitCompassHeading: 71, webkitCompassAccuracy: 10, alpha: 0, beta: 0, gamma: 0 });
				window.dispatchEvent(e);
			});
			await page.waitForTimeout(20);
		}
		const s = await state(page);
		assert.strictEqual(s.state, 'live');
		assert.ok(s.aligned, 'webkitCompassHeading 71° magnetic = 58.5° true');
	},

	async 'compass resumes after back/forward cache (Chrome event order)'() {
		const page = await open('android');
		await startLive(page);
		await page.evaluate(() => {
			Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
			document.dispatchEvent(new Event('visibilitychange'));
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
			Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
			document.dispatchEvent(new Event('visibilitychange'));
		});
		await turnTo(page, ALPHA_FACING_QIBLA - 90);
		const s = await state(page);
		assert.strictEqual(s.heading, '149°', 'heading follows the phone after restore');
		assert.strictEqual(s.guidance, 'Turn 90° left');
	},

	async 'compass resumes after back/forward cache (pagehide first)'() {
		const page = await open('android');
		await startLive(page);
		await page.evaluate(() => {
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
			Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
			document.dispatchEvent(new Event('visibilitychange'));
			Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
			document.dispatchEvent(new Event('visibilitychange'));
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
		});
		await turnTo(page, ALPHA_FACING_QIBLA + 90);
		assert.strictEqual((await state(page)).heading, '329°');
	},

	async 'slow GPS: "Enter a city instead" appears and opens the manual form'() {
		const page = await open('android', { init: () => { window.__hangGps = true; } });
		await page.click('[data-kzqf-action="start"]');
		assert.strictEqual(await page.isVisible('[data-kzqf-action="manual"]'), false);
		await page.waitForSelector('[data-kzqf-action="manual"]:not([hidden])', { timeout: 7000 });
		await page.click('[data-kzqf-action="manual"]');
		const s = await state(page);
		assert.strictEqual(s.state, 'manual');
		assert.strictEqual(s.panel, 'manual');
	},

	async 'two finders on one page work independently'() {
		const page = await open('android', { query: '?n=2' });
		const ids = await page.evaluate(() => [...document.querySelectorAll('.kzqf[data-kzqf-ready]')].map((el) => el.id));
		assert.strictEqual(ids.length, 2);
		assert.notStrictEqual(ids[0], ids[1]);
		await page.click(`#${ids[1]} [data-kzqf-action="start"]`);
		await page.waitForFunction((id) => document.getElementById(id).dataset.state !== 'idle', ids[1]);
		assert.strictEqual(await page.evaluate((id) => document.getElementById(id).dataset.state, ids[0]), 'idle');
	},

	async 'shortcode options: custom title, hidden header'() {
		let page = await open('android', { query: '?atts=' + encodeURIComponent('title=Find the Qibla') });
		assert.strictEqual(await page.textContent('.kzqf__title'), 'Find the Qibla');
		assert.strictEqual(await page.getAttribute('.kzqf', 'aria-labelledby'), (await page.getAttribute('.kzqf', 'id')) + '-title');
		page = await open('android', { query: '?atts=' + encodeURIComponent('header=no') });
		assert.strictEqual(await page.locator('.kzqf__header').count(), 0);
		assert.strictEqual(await page.getAttribute('.kzqf', 'aria-label'), 'Qibla Finder');
		await startLive(page);
	},

	async 'slow compass: explains while waiting, then starts when readings arrive'() {
		const page = await open('android', { timing: { slowAfter: 300, giveUpAfter: 3000 } });
		await page.click('[data-kzqf-action="start"]');
		await waitState(page, 'permission');
		await page.waitForTimeout(600);
		assert.match(await text(page, 'busy-text'), /^Waiting for the compass/);
		await turnTo(page, ALPHA_FACING_QIBLA);
		assert.strictEqual((await state(page)).state, 'live');
	},

	async 'no readings at first: fallback keeps listening and switches to live later'() {
		const page = await open('android', { timing: { slowAfter: 200, giveUpAfter: 600 } });
		await page.click('[data-kzqf-action="start"]');
		await waitState(page, 'fallback');
		const reason = await text(page, 'fallback-reason');
		assert.ok(reason.includes('No compass readings were received') && reason.includes('will start by itself'), reason);
		await turnTo(page, ALPHA_FACING_QIBLA);
		const s = await state(page);
		assert.strictEqual(s.state, 'live', 'late readings start the live compass');
		assert.ok(s.aligned);
	},

	async 'orientation data without a compass heading: calibration hint, then explanation'() {
		const page = await open('android', { timing: { slowAfter: 300, giveUpAfter: 900 } });
		await page.click('[data-kzqf-action="start"]');
		await waitState(page, 'permission');
		const relative = setInterval(() => page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 10, beta: 0, gamma: 0, absolute: false }))).catch(() => {}), 50);
		try {
			await page.waitForTimeout(550);
			assert.match(await text(page, 'busy-text'), /has not given a direction yet/);
			await waitState(page, 'fallback');
			assert.match(await text(page, 'fallback-reason'), /did not report a compass direction/);
		} finally {
			clearInterval(relative);
		}
	},

	async 'readings that stop while live are re-subscribed'() {
		const page = await open('android', {
			timing: { stallAfter: 300 },
			init: () => {
				window.__subscriptions = 0;
				const add = window.addEventListener;
				window.addEventListener = function (type, ...rest) {
					if (type === 'deviceorientationabsolute') {
						window.__subscriptions++;
					}
					return add.call(this, type, ...rest);
				};
			}
		});
		await startLive(page);
		const before = await page.evaluate(() => window.__subscriptions);
		await page.waitForTimeout(1200);
		assert.ok(await page.evaluate(() => window.__subscriptions) > before, 're-subscribed after the readings stopped');
		// A 90 degree turn is animated smoothly, so give it time to settle.
		await turnTo(page, ALPHA_FACING_QIBLA - 90);
		await turnTo(page, ALPHA_FACING_QIBLA - 90);
		const s = await state(page);
		assert.strictEqual(s.state, 'live');
		assert.strictEqual(s.heading, '149°');
	},

	async 'iphone: location is requested only after the motion prompt is answered'() {
		const page = await open('iphone', {
			init: () => {
				DeviceOrientationEvent.requestPermission = () => new Promise((resolve) => setTimeout(() => resolve('granted'), 1200));
			}
		});
		await likeSafari(page);
		await page.click('[data-kzqf-action="start"]');
		await page.waitForTimeout(600);
		assert.strictEqual((await state(page)).geoCalls, 0, 'no location prompt while the motion prompt is open');
		await waitState(page, 'permission');
		assert.strictEqual((await state(page)).geoCalls, 1);
	},

	async 'iphone: a motion request that never answers shows the Enable button'() {
		const page = await open('iphone', {
			timing: { promptWait: 300, permissionWait: 600 },
			init: () => {
				DeviceOrientationEvent.requestPermission = () => new Promise(() => {});
			}
		});
		await likeSafari(page);
		await page.click('[data-kzqf-action="start"]');
		await page.waitForSelector('[data-kzqf-action="enable-compass"]:not([hidden])', { timeout: 5000 });
		assert.strictEqual((await state(page)).bearing, '58°');
	},

	async 'opened inside another app: the fallback suggests Safari or Chrome'() {
		const page = await open('android', { timing: { slowAfter: 100, giveUpAfter: 300 }, userAgent: ANDROID + ' [FB_IAB/FB4A;FBAV/450.0.0.0;]' });
		await page.click('[data-kzqf-action="start"]');
		await waitState(page, 'fallback');
		assert.match(await text(page, 'fallback-reason'), /open it in Safari or Chrome instead/);
	},

	async 'http page: explains that the compass needs https'() {
		const page = await open('android', { init: () => { Object.defineProperty(window, 'isSecureContext', { get: () => false }); } });
		await page.click('[data-kzqf-action="start"]');
		await waitState(page, 'manual');
		await page.fill('[data-kzqf="manual-input"]', 'Chicago');
		await page.click('[data-kzqf="manual-submit"]');
		await waitState(page, 'fallback');
		assert.match(await text(page, 'fallback-reason'), /secure https:\/\/ address/);
	},

	async 'diagnostics panel only with ?kzqf-debug=1'() {
		let page = await open('android');
		assert.strictEqual(await page.locator('.kzqf__debug').count(), 0);
		page = await open('android', { query: '?kzqf-debug=1' });
		await startLive(page);
		await page.waitForTimeout(600);
		const panel = await page.textContent('.kzqf__debug');
		assert.match(panel, /state: live/);
		assert.match(panel, /listening: deviceorientationabsolute \|/);
		assert.match(panel, /with heading: [1-9]/);
		assert.doesNotMatch(panel, /40\.71|-74\.0/, 'no coordinates in the diagnostics');
	},

	async 'works when the page is not UTF-8'() {
		const page = await open('android', { query: '?charset=windows-1252' });
		assert.deepStrictEqual(page.errors, []);
		await page.click('[data-kzqf-action="start"]');
		await page.waitForFunction(() => document.querySelector('.kzqf').dataset.state === 'permission');
	}
};

(async () => {
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	base = 'http://127.0.0.1:' + server.address().port;
	browser = await chromium.launch();
	let failed = 0;
	for (const [name, fn] of Object.entries(tests)) {
		try {
			await fn();
			console.log('ok   ' + name);
		} catch (e) {
			failed++;
			console.log('FAIL ' + name + '\n     ' + e.message.split('\n').join('\n     '));
		}
	}
	await browser.close();
	server.close();
	console.log(failed ? `${failed} failed` : `All ${Object.keys(tests).length} browser tests passed.`);
	process.exit(failed ? 1 : 0);
})();
