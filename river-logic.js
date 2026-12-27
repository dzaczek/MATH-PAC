// Pick a different family of stories on each visit to the river. Keep all
// operands, answers and distractors within ten, even on the last island.
const stories = [
  [
    5,
    '+',
    3,
    'Na liściu było {a} żabek. Wskoczyły jeszcze {b}. Ile jest teraz?',
    '{a} frogs sat on a leaf. {b} more jumped on. How many are there now?',
    '{a} Frösche saßen auf einem Blatt. {b} sprangen dazu. Wie viele sind es jetzt?',
    'Il y avait {a} grenouilles sur une feuille. {b} autres sont arrivées. Combien y en a-t-il ?',
  ],
  [
    7,
    '-',
    2,
    'W łódce było {a} kaczek. {b} odpłynęły. Ile zostało w łódce?',
    '{a} ducks were in the boat. {b} swam away. How many stayed in the boat?',
    '{a} Enten waren im Boot. {b} schwammen weg. Wie viele blieben im Boot?',
    'Il y avait {a} canards dans le bateau. {b} sont partis. Combien en reste-t-il ?',
  ],
  [
    3,
    '+',
    4,
    'Na plaży są {a} białe muszle i {b} różowe. Ile jest razem?',
    'There are {a} white shells and {b} pink shells. How many shells in all?',
    'Am Strand liegen {a} weiße und {b} rosa Muscheln. Wie viele sind es zusammen?',
    'Il y a {a} coquillages blancs et {b} roses. Combien en tout ?',
  ],
  [
    6,
    '-',
    3,
    'Na skale spało {a} fok. {b} wskoczyły do wody. Ile zostało na skale?',
    '{a} seals slept on a rock. {b} jumped into the water. How many stayed on the rock?',
    '{a} Robben schliefen auf einem Felsen. {b} sprangen ins Wasser. Wie viele blieben auf dem Felsen?',
    '{a} phoques dormaient sur un rocher. {b} ont sauté à l’eau. Combien en reste-t-il sur le rocher ?',
  ],
  [
    2,
    '+',
    2,
    'Do {a} żółwi przypłynęły jeszcze {b}. Ile żółwi jest razem?',
    '{a} turtles swam over to join {b} others. How many turtles are there now?',
    '{a} Schildkröten schwimmen zu {b} anderen. Wie viele sind es zusammen?',
    '{a} tortues rejoignent {b} autres tortues. Combien y a-t-il de tortues ?',
  ],
  [
    10,
    '-',
    4,
    'Na lodzie stało {a} pingwinów. {b} zjechały do wody. Ile zostało na lodzie?',
    '{a} penguins stood on the ice. {b} slid into the water. How many stayed on the ice?',
    '{a} Pinguine standen auf dem Eis. {b} rutschten ins Wasser. Wie viele blieben auf dem Eis?',
    '{a} manchots étaient sur la glace. {b} ont glissé dans l’eau. Combien en reste-t-il sur la glace ?',
  ],
  [
    6,
    '+',
    3,
    'W porcie było {a} łódek. Przypłynęły jeszcze {b}. Ile łódek jest teraz?',
    '{a} boats were in port. {b} more arrived. How many are there now?',
    '{a} Boote lagen im Hafen. {b} kamen dazu. Wie viele Boote sind es jetzt?',
    'Il y avait {a} bateaux au port. {b} autres arrivent. Combien y en a-t-il maintenant ?',
  ],
  [
    5,
    '-',
    3,
    'Na gałęzi siedziało {a} papug. {b} odleciały. Ile zostało?',
    '{a} parrots sat on a branch. {b} flew away. How many are left?',
    '{a} Papageien saßen auf einem Ast. {b} flogen weg. Wie viele blieben übrig?',
    '{a} perroquets étaient sur une branche. {b} se sont envolés. Combien en reste-t-il ?',
  ],
  [
    8,
    '+',
    2,
    'Do {a} rybek dołączyły jeszcze {b}. Ile rybek płynie razem?',
    'A group of {a} fish was joined by {b} more. How many fish are swimming together?',
    'Zu {a} Fischen kommen noch {b} dazu. Wie viele schwimmen zusammen?',
    'Un groupe de {a} poissons est rejoint par {b} autres. Combien nagent ensemble ?',
  ],
  [
    9,
    '-',
    2,
    'W koszu było {a} jabłek. Bóbr zjadł {b}. Ile zostało?',
    'There were {a} apples in a basket. A beaver ate {b}. How many are left?',
    'Im Korb waren {a} Äpfel. Ein Biber fraß {b}. Wie viele sind noch da?',
    'Il y avait {a} pommes dans le panier. Un castor en a mangé {b}. Combien en reste-t-il ?',
  ],
];
export function riverQuestions(level, language, random = Math.random) {
  const column = { pl: 3, en: 4, de: 5, fr: 6 }[language];
  // Three locks separated by long stretches of open water.
  return [0, 5, 2].map((i, lock) => {
    const n = 2 + lock;
    const story = stories[(i + 2 * ((level + 3) % 5)) % stories.length];
    const [base, op, other] = story;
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
      story: story[column].replace('{a}', a).replace('{b}', b),
    };
  });
}
