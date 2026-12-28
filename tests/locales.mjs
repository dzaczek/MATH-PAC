import assert from 'node:assert/strict';
import { displayCounters, locales, messageKeys, speechParts, template } from '../i18n.js';
import { packs } from '../locales/catalog.js';
import { riverQuestions } from '../river-logic.js';

const keys = messageKeys().sort();
const tokens = (s) => (s.match(/\{[^}]+\}/g) ?? []).sort();
const tags = Object.values(locales);
assert.equal(new Set(tags).size, tags.length);
for (const code of ['ar', 'ur']) {
  assert.equal(displayCounters('⭐ 1 / 12', code), '⭐ \u20661 / 12\u2069');
}
assert.equal(displayCounters('⭐ 1 / 12', 'pl'), '⭐ 1 / 12');
for (const sample of ['1。2！3？', '1। 2। 3?', '1۔ 2؟3۔', '1؟ 2. 3؟', '1. 2. 3?', '1\n2\n3']) {
  assert.deepEqual(speechParts(sample).map((part) => part[0]), ['1', '2', '3']);
}
for (const [code, tag] of Object.entries(locales)) {
  assert.equal(new Intl.Locale(tag).language, code);
  if (packs[code]) assert.deepEqual(Object.keys(packs[code][2]).sort(), keys, code);
  for (const key of keys) {
    const text = template(key, code);
    const label = code + ' ' + key;
    assert.ok(typeof text === 'string' && text.trim(), label);
    assert.doesNotMatch(text, /undefined|\uFFFD/, label);
    if (packs[code]) assert.deepEqual(tokens(text), tokens(template(key, 'en')), label);
    // Keep on-screen button names and arrow symbols recognisable in every script.
    for (const control of template(key, 'en').match(/\b[FG]\b|[↑↓←→⤒◎⚡]/g) ?? []) {
      assert.ok(text.includes(control), label + ' missing ' + control);
    }
  }
  for (let i = 0; i < 500; i++) {
    for (const q of riverQuestions(i, code, () => (i % 2 ? 0 : 0.999))) {
      const numbers = q.story.match(/\d+/g).map(Number);
      assert.deepEqual(numbers.sort(), [q.a, q.b].sort(), code + ' ' + q.story);
      assert.doesNotMatch(q.story, /[{}]/);
      const parts = speechParts(q.story);
      assert.ok(parts.length >= 2, code + ' missing story pause ' + q.story);
      const retry = template('riverRetry', code);
      assert.deepEqual(speechParts(retry + '\n' + q.story), [...speechParts(retry), ...parts]);
    }
  }
}
console.log(tags.length + ' languages, ' + keys.length + ' strings per language, 500 river stages each');
