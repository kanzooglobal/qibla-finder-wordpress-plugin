#!/usr/bin/env bash
# Build the installable plugin zip: dist/kanzoo-live-qibla-finder-<version>.zip
# Fails if the version in the plugin header, the VERSION constant and readme.txt disagree.
set -euo pipefail
cd "$(dirname "$0")/.."

slug=kanzoo-live-qibla-finder
main="$slug/$slug.php"

version=$(sed -n 's/^ \* Version: *//p' "$main" | tr -d '[:space:]')
stable=$(sed -n 's/^Stable tag: *//p' "$slug/readme.txt" | tr -d '[:space:]')

if [ -z "$version" ]; then
	echo "Version not found in $main" >&2
	exit 1
fi
if [ "$stable" != "$version" ]; then
	echo "readme.txt Stable tag ($stable) does not match the plugin Version ($version)" >&2
	exit 1
fi
if ! grep -Eq "^const VERSION += '$version';" "$main"; then
	echo "The VERSION constant in $main does not match the plugin Version ($version)" >&2
	exit 1
fi

mkdir -p dist
out="dist/$slug-$version.zip"
rm -f "$out"
zip -rqX "$out" "$slug" -x '*.DS_Store' '*/.git*'
echo "$out"
