#!/usr/bin/env bash
# Regenerate languages/kanzoo-live-qibla-finder.pot with WP-CLI.
# block.json strings are added from WordPress's block-i18n.json schema (taken from a local
# WordPress install) so the command also works where wordpress.org cannot be reached.
#   WP_PATH=/path/to/wordpress bin/make-pot.sh
set -euo pipefail
cd "$(dirname "$0")/.."

slug=kanzoo-live-qibla-finder
pot="$slug/languages/$slug.pot"
wp_cli=${WP_CLI:-wp}
schema="${WP_PATH:?Set WP_PATH to a WordPress install}/wp-includes/block-i18n.json"

$wp_cli i18n make-pot "$slug" "$pot" --skip-block-json --slug="$slug" --domain="$slug" \
	--package-name="Live Qibla Finder" \
	--headers='{"Report-Msgid-Bugs-To":"https://github.com/kanzooglobal/qibla-finder-wordpress-plugin/issues","Last-Translator":"Kanzoo Global","Language-Team":"Kanzoo Global"}'

python3 -I - "$pot" "$slug/blocks/qibla-finder/block.json" "$schema" <<'PY'
import json, sys
import polib
pot_path, block_path, schema_path = sys.argv[1:4]
pot = polib.pofile(pot_path, wrapwidth=0)
block = json.load(open(block_path, encoding='utf-8'))
schema = json.load(open(schema_path, encoding='utf-8'))
for key, ctx in schema.items():
    if key not in block or not isinstance(ctx, (str, list)):
        continue
    ctx = ctx[0] if isinstance(ctx, list) else ctx
    values = block[key] if isinstance(block[key], list) else [block[key]]
    for value in values:
        if pot.find(value, msgctxt=ctx) is None:
            pot.append(polib.POEntry(msgctxt=ctx, msgid=value, occurrences=[('blocks/qibla-finder/block.json', '')]))
pot.save(pot_path)
print(f'{len(pot)} strings in {pot_path}')
PY
