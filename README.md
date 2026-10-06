# Live Qibla Finder — WordPress plugin by Kanzoo Global

A live Qibla compass for WordPress. Visitors tap **Find My Qibla**; the plugin gets their
location, calculates the great-circle bearing to the Kaaba in the browser, corrects the phone's
magnetic compass to true north with the World Magnetic Model, and guides them ("Turn 12° right")
until they face the Qibla. Add it to any page with the `[qibla_finder]` shortcode.

The user-facing documentation (features, settings, privacy, browser support, real-device test
checklist, changelog) is in [`kanzoo-live-qibla-finder/readme.txt`](kanzoo-live-qibla-finder/readme.txt).

## Repository layout

| Path | What it is |
|---|---|
| `kanzoo-live-qibla-finder/` | The plugin. This folder is what goes into the zip. |
| `tests/unit.js` | Math, magnetic model, city search and coordinate tests (plain Node). |
| `tests/e2e.js` | Browser tests in headless Chromium with simulated GPS and compass. |
| `tests/render-shortcode.php` | Renders the shortcode outside WordPress for the browser tests. |
| `tests/fixtures/` | NOAA WMM2025 coefficients and official test values. |
| `bin/build-zip.sh` | Builds `dist/kanzoo-live-qibla-finder-<version>.zip`. |

## Development

Requirements: PHP 8.0+, Node 18+, Composer (for the coding-standards check).

```sh
node tests/unit.js            # or: npm test
npm install                   # installs Playwright for the browser tests
npx playwright install chromium
npm run test:e2e
composer install && composer lint   # WordPress Coding Standards + PHP 8.0 compatibility
npm run build                 # -> dist/kanzoo-live-qibla-finder-<version>.zip
```

The browser tests check the plugin's own logic (state flow, declination, alignment, desktop mode,
back/forward cache, multiple finders, charset robustness). They do not replace testing on real
iPhone and Android devices; see the checklist in `readme.txt`.

## Releasing

1. Update the version in `kanzoo-live-qibla-finder/kanzoo-live-qibla-finder.php` (header **and**
   the `VERSION` constant) and `Stable tag` in `readme.txt`, then add a changelog entry.
2. Regenerate translations:
   `wp i18n make-pot kanzoo-live-qibla-finder kanzoo-live-qibla-finder/languages/kanzoo-live-qibla-finder.pot --skip-js`
3. Run the tests and `composer lint`, then `npm run build`. The build fails if the three version
   numbers disagree.

When NOAA publishes WMM2030 (late 2029), replace `WMM_COEF` in `assets/js/compass.js`, the
fixtures in `tests/fixtures/`, and `WMM_VALID_UNTIL` in the main plugin file.

## License

GPL-2.0-or-later. © Kanzoo Global.
