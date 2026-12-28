#!/bin/bash
# Fill missing sound files for all game languages or named languages, e.g. ./getsound.sh mr lv
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Keep the language list and retry phrases in sync with the game.
node --input-type=module - "$@" > "$work/requests" <<'JS'
import { existsSync } from 'node:fs';
import { locales, recordedThrough, recordingPath, template } from './i18n.js';
const codes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(locales);
for (const code of codes) {
  if (!Object.hasOwn(locales, code)) throw Error('Unknown language: ' + code);
  const retry = { pl: 'Błąd', en: 'Wrong', de: 'Fehler', fr: 'Erreur' }[code] ?? template('riverRetry', code);
  for (let i = 0; i <= recordedThrough; i++) {
    const file = recordingPath(i || 'wrong', code);
    if (!existsSync(file)) console.log([code, i || retry, file].join('\t'));
  }
}
JS

while IFS=$'\t' read -r lang text file; do
    echo "$file"
    mkdir -p "$(dirname "$file")"
    type=$(curl -fsS -A 'Mozilla/5.0' --get 'https://translate.google.com/translate_tts' \
        --data-urlencode 'ie=UTF-8' --data-urlencode 'client=tw-ob' \
        --data-urlencode "tl=$lang" --data-urlencode "q=$text" \
        --output "$work/clip" --write-out '%{content_type}')
    if [[ "$type" != audio/mpeg* || ! -s "$work/clip" ]]; then
        echo "Invalid audio for $file" >&2
        exit 1
    fi
    mv "$work/clip" "$file"
    sleep 1
done < "$work/requests"
