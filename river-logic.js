import { template } from './i18n.js';

// Pick a different family of stories on each visit to the river. Keep all
// operands, answers and distractors within ten, even on the last island.
const stories = [
  [5, '+', 3],
  [7, '-', 2],
  [3, '+', 4],
  [6, '-', 3],
  [2, '+', 2],
  [10, '-', 4],
  [6, '+', 3],
  [5, '-', 3],
  [8, '+', 2],
  [9, '-', 2],
];
export function riverQuestions(level, language, random = Math.random) {
  // Three locks separated by long stretches of open water.
  return [0, 5, 2].map((i, lock) => {
    const n = 2 + lock;
    const index = (i + 2 * ((level + 3) % 5)) % stories.length;
    const [base, op, other] = stories[index];
    // Keep Polish plurals correct. The second operand is always 2–4.
    // The first river retains the authored examples, including 10 penguins.
    const min = base < 5 ? 2 : 5;
    const max = base < 5 ? 4 : op === '+' ? 8 : 10;
    const a = level === 2 ? base : min + Math.floor(random() * (max - min + 1));
    const maxB = op === '+' ? Math.min(4, 10 - a) : 4;
    const b = level === 2 ? other : 2 + Math.floor(random() * (maxB - 1));
    const answer = op === '+' ? a + b : a - b;
    const start = Math.max(1, Math.min(11 - n, answer - Math.floor(random() * n)));
    const choices = Array.from({ length: n }, (_, k) => start + k);
    for (let k = n - 1; k > 0; k--) {
      const j = Math.floor(random() * (k + 1));
      [choices[j], choices[k]] = [choices[k], choices[j]];
    }
    return {
      stop: lock * 4,
      a,
      op,
      b,
      answer,
      choices,
      story: template('riverStory' + index, language)
        .replace('{a}', a)
        .replace('{b}', b),
    };
  });
}
