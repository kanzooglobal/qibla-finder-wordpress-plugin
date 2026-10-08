# Live Qibla Finder — WordPress plugin by Kanzoo Global

A live Qibla compass for WordPress. Visitors tap **Find My Qibla**; the plugin gets their
location, calculates the great-circle bearing to the Kaaba in the browser, corrects the phone's
magnetic compass to true north with the World Magnetic Model, and guides them ("Turn 12° right")
until they face the Qibla. Add it with the **Qibla Finder** block or the `[qibla_finder]` shortcode.
Included languages: Arabic, Bengali, French, Indonesian, Malay, Turkish and Urdu.

The user-facing documentation (features, settings, privacy, browser support, real-device test
checklist, changelog) is in [`kanzoo-live-qibla-finder/readme.txt`](kanzoo-live-qibla-finder/readme.txt).

## Repository layout

| Path | What it is |
|---|---|
| `kanzoo-live-qibla-finder/` | The plugin. This folder is what goes into the zip. |
| `kanzoo-live-qibla-finder/blocks/qibla-finder/` | The block: `block.json` and a plain-JS editor script (no build step). It renders through the same PHP as the shortcode. |
| `kanzoo-live-qibla-finder/languages/` | `.pot` template, `.po` sources and compiled `.mo`, `.l10n.php` and block-editor `.json` files. |
| `tests/unit.js` | Math, magnetic model, city search and coordinate tests (plain Node). |
| `tests/e2e.js` | Browser tests in headless Chromium with simulated GPS and compass. |
| `tests/render-shortcode.php` | Renders the shortcode outside WordPress for the browser tests. |
| `tests/fixtures/` | NOAA WMM2025 coefficients and official test values. |
| `bin/build-zip.sh` | Builds `dist/kanzoo-live-qibla-finder-<version>.zip`. |
| `bin/make-pot.sh` | Regenerates the `.pot` (PHP, block JS and `block.json` strings). |
| `bin/update-translations.sh` | Merges the `.pot` into every `.po`, validates them and compiles all translation files. |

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
back/forward cache, slow or silent compass sensors, iPhone permission order, multiple finders,
charset robustness). They do not replace testing on real
iPhone and Android devices; see the checklist in `readme.txt`.

## Releasing

1. Update the version in `kanzoo-live-qibla-finder/kanzoo-live-qibla-finder.php` (header **and**
   the `VERSION` constant) and `Stable tag` in `readme.txt`, then add a changelog entry.
2. If any text changed, update the translations (see below).
3. Run the tests and `composer lint`, then `npm run build`. The build fails if the three version
   numbers disagree.

## Translations

Requirements: WP-CLI, gettext (`msgmerge`, `msgfmt`), Python 3 with `polib`, and a WordPress install
(for its `block-i18n.json`).

```sh
WP_PATH=/path/to/wordpress bin/make-pot.sh   # 1. extract strings into the .pot
# 2. translate new strings in kanzoo-live-qibla-finder/languages/*.po (Poedit, Loco Translate, ...)
bin/update-translations.sh                   # 3. merge, validate, compile .mo/.l10n.php/.json
```

`update-translations.sh` refuses to compile while any language has untranslated or fuzzy strings,
and the unit tests check every language for matching placeholders and unchanged product terms.
To add a language, copy the `.pot` to `languages/kanzoo-live-qibla-finder-<locale>.po`, translate it,
and add the locale to `LOCALES` in `tests/unit.js`.

The bundled translations were drafted with AI assistance and checked automatically; have a native
speaker review each language before relying on it.

## Magnetic model updates

When NOAA publishes WMM2030 (late 2029), replace `WMM_COEF` in `assets/js/compass.js`, the
fixtures in `tests/fixtures/`, and `WMM_VALID_UNTIL` in the main plugin file.

## License

GPL-2.0-or-later. © Kanzoo Global.
