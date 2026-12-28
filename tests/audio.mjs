import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { locales, recordedThrough, recordingPath } from '../i18n.js';

assert.equal(recordedThrough, 500);
assert.equal(recordingPath(1, 'unknown'), null);
let count = 0;
for (const code of Object.keys(locales)) {
  const dir = new URL('../assets/sounds/' + code + '/', import.meta.url);
  const files = readdirSync(dir).filter((name) => name.endsWith('.mp3'));
  assert.equal(files.length, recordedThrough + 1, code + ' recording count');
  for (const invalid of [-1, 0, 1.5, 501, 5000]) assert.equal(recordingPath(invalid, code), null);
  for (let i = 0; i <= recordedThrough; i++) {
    const value = i || 'wrong';
    const path = recordingPath(value, code);
    assert.equal(path, 'assets/sounds/' + code + '/' + value + '.mp3');
    const data = readFileSync(new URL('../' + path, import.meta.url));
    // Catch empty downloads and HTML error pages saved with an MP3 extension.
    const mp3 = data[0] === 255 && (data[1] & 0xe6) === 0xe2;
    assert.ok(data.length > 256 && (mp3 || data.toString('ascii', 0, 3) === 'ID3'), path);
    count++;
  }
}
console.log(count + ' audio files across ' + Object.keys(locales).length + ' languages');
