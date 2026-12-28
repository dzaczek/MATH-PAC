import assert from 'node:assert/strict';
import { locales, messageKeys, template } from '../i18n.js';
import { packs } from '../locales/catalog.js';
import { riverQuestions } from '../river-logic.js';

const keys = messageKeys().sort();
const tokens = (s) => (s.match(/\{[^}]+\}/g) ?? []).sort();
const tags = Object.values(locales);
assert.equal(new Set(tags).size, tags.length);
for (const [code, tag] of Object.entries(locales)) {
  assert.equal(new Intl.Locale(tag).language, code);
  if (packs[code]) assert.deepEqual(Object.keys(packs[code][2]).sort(), keys, code);
  for (const key of keys) {
    const text = template(key, code);
    const label = code + ' ' + key;
    assert.ok(typeof text === 'string' && text.trim(), label);
    assert.doesNotMatch(text, /undefined|\uFFFD/, label);
    if (packs[code]) assert.deepEqual(tokens(text), tokens(template(key, 'en')), label);
  }
  for (let i = 0; i < 500; i++) {
    for (const q of riverQuestions(i, code, () => (i % 2 ? 0 : 0.999))) {
      const numbers = q.story.match(/\d+/g).map(Number);
      assert.deepEqual(numbers.sort(), [q.a, q.b].sort(), code + ' ' + q.story);
      assert.doesNotMatch(q.story, /[{}]/);
    }
  }
}
console.log(tags.length + ' languages, ' + keys.length + ' strings per language, 500 river stages each');
