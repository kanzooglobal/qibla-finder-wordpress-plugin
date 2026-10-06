#!/usr/bin/env bash
# Update and compile the bundled translations in kanzoo-live-qibla-finder/languages/.
#
# 1. Merges the current .pot into every .po (new strings arrive untranslated, never fuzzy).
# 2. Fails if any .po has untranslated or fuzzy strings, or placeholders that do not match.
# 3. Compiles .mo, .l10n.php (WordPress 6.5+) and the block editor's .json files.
# 4. Runs the unit tests, which check every language again.
#
# Needs gettext (msgmerge, msgfmt) and WP-CLI:  WP_CLI="php wp-cli.phar" bin/update-translations.sh
set -euo pipefail
cd "$(dirname "$0")/.."

slug=kanzoo-live-qibla-finder
dir="$slug/languages"
wp_cli=${WP_CLI:-wp}

for po in "$dir"/*.po; do
	msgmerge --quiet --update --backup=none --no-fuzzy-matching "$po" "$dir/$slug.pot"
	msgattrib --no-obsolete -o "$po" "$po"
	stats=$(msgfmt --check --statistics -o /dev/null "$po" 2>&1)
	echo "$(basename "$po"): $stats"
	case "$stats" in
		*untranslated* | *fuzzy*)
			echo "Incomplete translation: $po" >&2
			exit 1
			;;
	esac
done

rm -f "$dir"/*.mo "$dir"/*.l10n.php "$dir"/*.json
$wp_cli i18n make-mo "$dir"
$wp_cli i18n make-php "$dir"
# --no-purge keeps the block editor strings in the .po files.
$wp_cli i18n make-json "$dir" --no-purge

# Placeholders, product terms and completeness of every language.
node tests/unit.js
