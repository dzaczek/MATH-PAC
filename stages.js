import { layout, names } from './worlds.js';
import { t } from './i18n.js';
import { landVariant } from './land-layout.js';
import { rescueIcon } from './animals.js';

export const stageCount = 500;
const journeyIcons = {
  river: '🛶',
  crane: '🏗️',
  grove: '🌲',
  tunnel: '🔦',
  chute: '🛝',
  mail: '✉️',
  fan: '🌀',
  flight: '🚀',
  loops: '🎢',
  frost: '🛷',
  train: '🚂',
  wings: '🪽',
};
export const modeIcons = {
  adventure: '🏝️',
  rail: '🚂',
  river: '🛶',
  monsters: '👾',
  orbit: '🚀',
  dive: '🐠',
  climb: '🧗',
  race: '🏎️',
  ice: '🛷',
  castle: '🏰',
  mine: '⛏️',
  cloud: '🪽',
  jungle: '🌴',
  aare: '🏞️',
  swiss: '🇨🇭',
  hungary: '🇭🇺',
  malbork: '🛡️',
  tiny: '🧸',
  mystery: '📚',
};
export const modes = Object.keys(modeIcons);

// The first two chapters introduce the controls in a fixed order. Shuffle each
// later chapter once with a local seed, so a saved stage always has the same route.
const campaign = [
  'adventure',
  'rail',
  'river',
  'monsters',
  'adventure',
  'orbit',
  'dive',
  'climb',
  'race',
  'castle',
  'rail',
  'ice',
  'mine',
  'cloud',
  'jungle',
  'aare',
  'swiss',
  'hungary',
  'malbork',
  'tiny',
];
const expeditions = {
  mystery: '🪜  📚  🛩️',
  tiny: '🪜  🦋  🚂',
  malbork: '🏰  🦅  🗝️',
  hungary: '🛶  🌉  🏰',
  swiss: '🎢  🎿  🎈',
  aare: '🏔️  🛶  🇨🇭',
  mine: '🛗  🛒  🛶',
  cloud: '🪽  🌈  ☁️',
  jungle: '🌴  🍃  🏛️',
};
let seed = 41;
while (campaign.length < stageCount) {
  // Preserve existing saved layouts beyond the introductory stages.
  const chapter = modes.filter((mode) => !expeditions[mode]);
  for (let i = chapter.length - 1; i > 0; i--) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [chapter[i], chapter[j]] = [chapter[j], chapter[i]];
  }
  if (chapter[0] === campaign.at(-1)) chapter.push(chapter.shift());
  campaign.push(...chapter);
}
// Replace only the first shuffled stage. Saved games beyond it retain their routes.
campaign[20] = 'mystery';
export const defaultMode = (index) => campaign[index] ?? 'adventure';

// The map and the game must agree about the terrain, transport and number range.
export function stagePlan(index, mode = defaultMode(index)) {
  const theme = index % names.length;
  const land = landVariant(index);
  const kind = mode !== 'adventure' ? mode : index === 0 ? 'sky' : land >= 0 ? 'land' : 'platform';
  const route = kind === 'platform' ? layout(index).journeys.map((s) => s.kind) : [];
  const tip =
    kind === 'land'
      ? ['gardenWalk', 'mountainWalk', 'jellyWalk'][land]
      : kind === 'platform'
        ? 'intro' + theme
        : kind + 'Intro';
  const ridge = kind === 'land' && index === 4;
  const icon = ridge ? '🏔️' : kind === 'sky' ? '🎈' : modeIcons[mode];
  const type = t(mode === 'adventure' || mode === 'rail' || mode === 'orbit' ? kind : kind + 'Choice');
  return {
    kind,
    mode,
    index,
    icon,
    type,
    name: t(kind === 'sky' ? 'skyTitle' : mode === 'adventure' ? names[theme] : mode + 'Title'),
    description: t(ridge ? 'iceIntro5' : tip),
    animal: rescueIcon(index),
    markers:
      expeditions[kind] ??
      (ridge
        ? '🛷  🚡  🪐'
        : kind === 'sky'
          ? '🦋  🎈  🌈'
          : kind === 'land'
            ? ['🌉', '🚡', '🍭'][land] + '  🚂  🚀'
            : kind === 'platform'
              ? route.map((s) => journeyIcons[s]).join('  ')
              : icon),
    features: route.map((s) => t(s)).join(' · '),
    objectives: Array.from({ length: 10 }, (_, i) => index * 10 + i + 1),
  };
}
