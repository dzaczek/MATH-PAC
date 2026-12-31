import { animalIcons, animalName } from './animals.js';
import { t, language, locales, recordingPath, speechParts, template } from './i18n.js';
import { names } from './worlds.js';
import { defaultMode, stageCount, stagePlan, modes, modeIcons } from './stages.js';

const $ = (id) => document.getElementById(id);
const friends = ['🐶', '🦊', '🐦', '🐬', '🐧', '👽', '🦜', '🐲', '🐰', '🦉', '🦖', '🐥'];
const profile = {
  gems: [],
  stars: [],
  won: [],
  friend: 0,
  hat: 0,
  home: 0,
  mute: false,
  challenge: false,
  countingPictures: false,
  mistakes: 0,
};
try {
  Object.assign(profile, JSON.parse(localStorage.getItem('pac-adventure-v1')));
} catch {}
// Older versions applied a rocket override to every subsequent stage.
delete profile.rocketMode;
export function save() {
  try {
    localStorage.setItem('pac-adventure-v1', JSON.stringify(profile));
  } catch {}
}
// Older saves awarded a chick for every rescue.
if (!profile.animals) profile.animals = profile.gems.length ? ['🐥'] : [];
export { profile };
let narration = '',
  slowNarration = false,
  pauseTimer,
  spoken,
  clip,
  queuedNumber;
export function quiet() {
  clearTimeout(pauseTimer);
  queuedNumber = null;
  if (clip) {
    clip.onended = clip.onerror = null;
    clip.pause();
    clip = null;
  }
  if (spoken) spoken.onend = null;
  spoken = null;
  window.speechSynthesis?.cancel();
}
export function read(text, lang = locales[language], slow = false, repeatQuestion = '') {
  quiet();
  if (profile.mute) return;
  if (!window.speechSynthesis) {
    $('voice-note').hidden = false;
    return;
  }
  const sentences = slow ? speechParts(text) : [text];
  if (!sentences.length) return;
  // Give the child time to think. Replay only the question, once, without the
  // stage introduction, error feedback or clue. quiet() cancels either pause.
  const repeatAt = sentences.length;
  if (repeatQuestion) sentences.push(...speechParts(repeatQuestion));
  const voices = speechSynthesis.getVoices().filter((v) => v.localService);
  const local =
    voices.find((v) => v.lang.replace('_', '-') === lang) ??
    voices.find((v) => v.lang.split(/[-_]/)[0] === lang.split('-')[0]);
  function speakPart(index) {
    if (profile.mute) return;
    const part = new SpeechSynthesisUtterance(sentences[index]);
    spoken = part;
    part.lang = lang;
    part.rate = slow ? 0.72 : 0.92;
    if (local) part.voice = local;
    part.onerror = (e) => {
      if (part !== spoken || ['interrupted', 'canceled'].includes(e.error)) return;
      $('voice-note').hidden = false;
      playQueuedNumber();
    };
    part.onend = () => {
      if (part !== spoken || profile.mute) return;
      if (index + 1 < sentences.length) {
        pauseTimer = setTimeout(() => speakPart(index + 1), index + 1 === repeatAt ? 3200 : 950);
        return;
      }
      playQueuedNumber();
    };
    speechSynthesis.speak(part);
  }
  speakPart(0);
}
function playQueuedNumber() {
  if (!queuedNumber || profile.mute) return;
  const [value, code] = queuedNumber;
  queuedNumber = null;
  playNumber(value, code);
}
export function pronounce(value, lang) {
  if (profile.mute) return;
  if (window.speechSynthesis?.speaking) {
    queuedNumber = [value, lang];
    return;
  }
  playNumber(value, lang);
}
export function voiceBusy() {
  return !!clip || !!window.speechSynthesis?.speaking;
}
function playNumber(value, lang, after) {
  quiet();
  const path = recordingPath(value, lang);
  const fallback = () => {
    const text = value === 'wrong' ? template('riverRetry', lang) : String(value);
    read(text, locales[lang]);
    if (after && spoken) spoken.onend = after;
  };
  if (!path) return fallback();
  const audio = new Audio(path);
  clip = audio;
  audio.volume = 0.8;
  audio.onended = () => {
    if (clip !== audio) return;
    clip = null;
    after?.();
  };
  // A late error from a cancelled clip must not interrupt the next instruction.
  audio.onerror = () => {
    if (clip === audio && !profile.mute) fallback();
  };
  audio.play().catch((e) => {
    if (e.name !== 'AbortError') audio.onerror?.();
  });
}
export function announceExit(value, lang, text) {
  slowNarration = false;
  narration = text;
  if (!profile.mute) playNumber(value, lang, () => read(text));
}
export function explain(text, slow = false, repeatQuestion = '') {
  narration = repeatQuestion || text;
  slowNarration = slow;
  read(text, locales[language], slow, repeatQuestion);
}
export function voiceLabel() {
  $('voice').textContent = profile.mute ? t('unmute') : t('mute');
}
export function setupVoice() {
  window.speechSynthesis?.getVoices();
  voiceLabel();
  $('repeat').onclick = () => {
    profile.mute = false;
    save();
    voiceLabel();
    read(narration, locales[language], slowNarration);
  };
  $('voice').onclick = () => {
    profile.mute = !profile.mute;
    save();
    voiceLabel();
    if (profile.mute) quiet();
    else read(narration, locales[language], slowNarration);
  };
}
function story(art, key, a, b, plus, clue) {
  const correct = plus ? a + b : a - b;
  return {
    art,
    a,
    b,
    plus,
    question: t(key, a, b),
    visual: a + (plus ? ' + ' : ' − ') + b + ' = ?',
    correct,
    choices: [correct - 1, correct, correct + 1],
    clue: clue ?? t(plus ? 'add' : 'subtract', b, a),
  };
}

export function task(index, assist = false, theme = index % names.length) {
  const round = Math.floor(index / names.length);
  const a = assist ? 5 : 5 + (round % 3),
    b = assist ? 2 : 2 + (round % 2);
  const sum = (art, verb, goal) => ({
    art,
    question: t(verb) + ' ' + t('sum', goal),
    visual: String(goal),
    goal,
    choices: [3, goal - 2, 1, goal - 3, 2, goal - 1],
  });
  const goal = assist ? 8 : 8 + (round % 3);
  switch (theme) {
    case 0:
      return sum('🚪', 'garden', goal);
    case 1:
      return story('🪵', 'bridge', a, b, true);
    case 2:
      return story('🛗', 'floor', a - 2, b, true, t('floorHint', a - 2, b));
    case 3:
      return story('🐟', 'fish', a, b, false);
    case 4:
      return story('🐧', 'ice', assist ? 5 : 10 - (round % 4), b, false);
    case 5:
      return story('⭐', 'rocket', a, b, false);
    case 6:
      return sum('🪙', 'pay', assist ? 8 : 8 + ((round + 1) % 3));
    case 7:
      return story('🍎', 'dragon', a + b, a, false, t('missingHint'));
    case 8:
      return story('🍬', 'candy', a, b, false);
    case 9:
      return sum('🔑', 'castle', assist ? 8 : 8 + ((round + 2) % 3));
    case 10:
      return story('🦕', 'dino', a, b, true);
  }
}

const storyIcons = {
  river: '🦆',
  grove: '🍎',
  crane: '📦',
  tunnel: '💡',
  chute: '🧒',
  mail: '✉️',
  fan: '🍃',
  flight: '🔋',
  loops: '🧒',
  frost: '🛷',
  train: '👤',
  wings: '🐦',
  lock: '🔑',
  treasure: '💎',
  torch: '🔥',
  ore: '💎',
  lantern: '💡',
  book: '📕',
  roomStars: '⭐',
};
export function journeyTask(index, kind) {
  const plus = ['crane', 'tunnel', 'fan', 'loops', 'flight', 'wings', 'lock', 'torch', 'ore', 'book'].includes(
    kind,
  );
  const seed = index + Object.keys(storyIcons).indexOf(kind);
  return story(
    storyIcons[kind],
    kind + 'Task',
    5 + (seed % (plus ? 3 : 6)),
    2 + (Math.floor(seed / 3) % 2),
    plus,
  );
}

function illustration(q, theme) {
  const row = $('illustration');
  // The single coin is part of the two-number puzzle, not a counting aid.
  row.hidden = q.goal ? theme !== 6 : !profile.countingPictures;
  row.classList.toggle('counters', !q.goal);
  if (row.hidden) {
    row.replaceChildren();
    return;
  }
  if (q.goal) {
    row.textContent = q.art;
    return;
  }
  const pieces = [];
  for (let i = 0; i < q.a + (q.plus ? q.b : 0); i++) {
    if (q.plus && i === q.a) pieces.push(document.createTextNode(' + '));
    const item = document.createElement('span');
    item.textContent = q.art;
    if (!q.plus && i >= q.correct) item.className = 'taken';
    pieces.push(item);
  }
  row.replaceChildren(...pieces);
}

export function lesson(index, done, checkpoint = null, plan = stagePlan(index)) {
  const theme =
    { dive: 3, ice: 4, orbit: 5, climb: 2, castle: 9, race: 1 }[plan.mode] ?? index % names.length;
  const rescuePenguin = index === 4 && plan.kind === 'land' && checkpoint === 'frost';
  const q =
    checkpoint && !rescuePenguin
      ? journeyTask(index, checkpoint)
      : task(index, profile.mistakes >= 2, theme);
  const action = t(checkpoint ? 'onward' : 'enter');
  $('enter').querySelector('span').textContent = action;
  const panel = $('lesson'),
    choices = $('answers'),
    result = $('equation'),
    message = $('prompt');
  let first = null,
    errors = 0,
    solved = false;
  panel.hidden = false;
  panel.classList.remove('solved');
  $('enter').hidden = true;
  $('undo').hidden = true;
  $('quest-name').textContent = plan.icon + '  ' + plan.name + '  ·  ' + t('stage') + ' ' + (index + 1);
  $('door').hidden = !q.goal || theme === 6;
  $('door-number').textContent = q.goal || '';
  illustration(q, theme);
  const clue = $('clue-text');
  clue.textContent = q.clue || '';
  clue.hidden = !q.clue;
  const tracks = $('switch-track');
  tracks.hidden = true;
  const narration = [q.question, q.clue].filter(Boolean).join('\n');
  function reset() {
    first = null;
    for (const button of choices.children) {
      button.disabled = false;
      button.classList.remove('chosen', 'clue');
    }
    $('undo').hidden = true;
    result.textContent = q.goal ? '? + ? = ' + q.goal : q.visual;
    message.textContent = q.question;
    explain(narration, true, q.question);
  }
  function choose(button, value) {
    if (solved || button.disabled) return;
    if (q.goal && first === null) {
      first = value;
      button.disabled = true;
      button.classList.add('chosen');
      $('undo').hidden = false;
      result.textContent = value + ' + ? = ' + q.goal;
      message.textContent = t('howMuch', value, q.goal);
      explain(message.textContent, true, message.textContent);
      return;
    }
    const ok = q.goal ? value + first === q.goal : value === q.correct;
    if (!ok) {
      errors++;
      message.textContent = q.goal ? t('wrongSum', first, value, first + value, q.goal) : q.question;
      if (!q.goal) {
        clue.textContent = profile.countingPictures
          ? t(q.plus ? 'countAll' : 'countLeft')
          : t('riverRetry') + ' ' + q.clue;
      }
      if (profile.countingPictures && errors >= 2)
        for (const b of choices.children) {
          const v = Number(b.textContent);
          b.classList.toggle('clue', !b.disabled && (q.goal ? v + first === q.goal : v === q.correct));
        }
      const question = q.goal ? t('howMuch', first, q.goal) : q.question;
      const feedback = q.goal ? [message.textContent, question] : [question, clue.textContent];
      explain(feedback.join('\n'), true, question);
      return;
    }
    solved = true;
    button.classList.add('chosen');
    for (const b of choices.children) b.disabled = true;
    $('undo').hidden = true;
    const equation = q.goal ? first + ' + ' + value + ' = ' + q.goal : q.visual.replace('?', value);
    result.textContent = equation;
    profile.mistakes = errors;
    if (!checkpoint && !profile.stars.includes(index)) profile.stars.push(index);
    save();
    panel.classList.add('solved');
    clue.hidden = true;
    const praise = checkpoint ? t('unlocked') : t('success' + theme);
    message.textContent = [t('bravo'), praise, checkpoint ? '' : t('wonStar')].join(' ');
    const spokenMath = equation.replace('+', t('plus')).replace('−', t('minus')).replace('=', t('equals'));
    if (checkpoint === 'train') {
      message.textContent = t('bravo') + ' ' + t('switchTrack');
      explain([t('bravo'), spokenMath + '.', t('switchTrack'), t('blueRail'), t('goldRail')].join(' '));
      tracks.hidden = false;
      for (const button of tracks.children) {
        button.onclick = () => {
          if (panel.hidden) return;
          panel.hidden = true;
          done(Number(button.dataset.branch));
        };
      }
      tracks.firstElementChild.focus({ preventScroll: true });
      return;
    }
    explain([t('bravo'), spokenMath + '.', praise, action + '!'].join(' '));
    $('enter').hidden = false;
    $('enter').focus({ preventScroll: true });
  }
  choices.replaceChildren();
  const order = [...q.choices];
  const shift = Math.floor(Math.random() * order.length);
  order.push(...order.splice(0, shift));
  for (const value of order) {
    const button = document.createElement('button');
    button.textContent = value;
    if (q.goal) {
      button.dataset.item = theme === 6 ? '🪙' : '🔑';
      button.setAttribute('aria-label', String(value));
    }
    button.onclick = () => choose(button, value);
    choices.append(button);
  }
  $('undo').onclick = reset;
  $('enter').onclick = () => {
    if (!solved || panel.hidden || checkpoint === 'train') return;
    panel.hidden = true;
    done();
  };
  reset();
}

export function selectedMode() {
  return document.querySelector('input[name="route-mode"]:checked').value;
}
const modeKeys = { adventure: 'journey', rail: 'train', orbit: 'rocket' };
const modeLabel = (mode) => t(({ rail: 'train', orbit: 'rocket' }[mode] ?? mode) + 'Choice');
export function adventureMap(stage) {
  const selector = document.querySelector('.route-modes');
  const radios = modes.map((mode) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'route-mode';
    input.value = mode;
    input.id = (modeKeys[mode] ?? mode) + '-mode';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = modeIcons[mode];
    label.append(input, icon);
    selector.append(label);
    return input;
  });
  const selectedIndex = () => Math.min(stageCount, Math.max(1, Math.trunc(+stage.value) || 1)) - 1;
  function resetMode() {
    const mode = defaultMode(selectedIndex());
    radios.find((input) => input.value === mode).checked = true;
  }
  const map = $('islands');
  const paint = () => {
    const chosen = selectedIndex();
    const plan = stagePlan(chosen, selectedMode());
    for (const input of radios) {
      const label = modeLabel(input.value);
      input.parentElement.title = label;
      input.setAttribute('aria-label', label);
    }
    $('mode-name').textContent = modeLabel(plan.mode);
    $('mode').closest('label').hidden = ['rail', 'river', 'monsters', 'sky'].includes(plan.kind);
    $('stage-name').textContent = plan.name;
    $('route-kind').textContent = plan.type;
    $('route-icons').textContent = plan.markers;
    $('route-icons').title = plan.features || plan.type;
    $('stage-tip').textContent = plan.description;
    $('stage-pet').textContent = plan.animal + ' ' + animalName(plan.animal);
    const monsters = plan.kind === 'monsters';
    const size = Math.max(1, chosen * 10);
    $('range-label').textContent = t(monsters ? 'sizeLabel' : plan.kind === 'river' ? 'lockLabel' : 'nums');
    $('range').textContent =
      plan.kind === 'river'
        ? '1 – 3'
        : monsters
          ? size + ' → ' + (size + plan.objectives.length)
          : plan.objectives[0] + ' – ' + plan.objectives.at(-1);
    const start = chosen - (chosen % names.length);
    const pageRange = document.createElement('bdi');
    pageRange.dir = 'ltr';
    pageRange.textContent = (start + 1) + ' – ' + Math.min(start + names.length, stageCount);
    $('page-name').replaceChildren(t('pages') + ' ', pageRange);
    $('prev').disabled = start === 0;
    $('next').disabled = start + names.length >= stageCount;
    const hadFocus = map.contains(document.activeElement);
    map.replaceChildren();
    names.forEach((_, i) => {
      const index = start + i;
      if (index >= stageCount) return;
      const island = index === chosen ? plan : stagePlan(index);
      const button = document.createElement('button');
      button.dataset.mode = island.kind === 'sky' ? 'sky' : island.mode;
      button.setAttribute('aria-pressed', String(index === chosen));
      button.setAttribute('aria-label', [t('stage'), index + 1, island.name, island.type].join(' '));
      const badge = profile.won.includes(index) ? '🏆' : profile.stars.includes(index) ? '⭐' : '';
      const image = document.createElement('b');
      const modeBadge = document.createElement('i');
      modeBadge.textContent = island.icon;
      modeBadge.title = island.type;
      const caption = document.createElement('span');
      caption.dir = document.documentElement.dir;
      caption.textContent = index + 1 + '. ' + island.name + (badge ? ' ' + badge : '');
      button.append(image, modeBadge, caption);
      button.style.setProperty('--pos', i >= 4 && i < 8 ? 7 - i : i % 4);
      button.style.setProperty('--row', Math.floor(i / 4));
      button.onclick = () => select(index + 1);
      map.append(button);
    });
    if (hadFocus) map.children[chosen - start]?.focus({ preventScroll: true });
  };
  function select(value) {
    stage.value = value;
    resetMode();
    paint();
  }
  $('prev').onclick = () => select(Math.max(1, Number(stage.value) - names.length));
  $('next').onclick = () => select(Math.min(stageCount, Number(stage.value) + names.length));
  resetMode();
  for (const input of radios) input.onchange = paint;
  for (const [id, key] of [
    ['mode', 'challenge'],
    ['counting-pictures', 'countingPictures'],
  ]) {
    const input = $(id);
    input.checked = profile[key];
    input.onchange = () => {
      profile[key] = input.checked;
      save();
    };
  }
  stage.addEventListener('input', () => {
    resetMode();
    paint();
  });
  stage.addEventListener('change', () =>
    select(Math.min(stageCount, Math.max(1, Math.trunc(+stage.value) || 1))),
  );
  $('score').textContent =
    '⭐ ' + profile.stars.length + '   🏆 ' + profile.won.length + '   💎 ' + profile.gems.length;
  const room = $('room');
  const decorate = () => {
    $('cottage').textContent =
      ['🏡 🌱', '🌷 🏡 🌳', '🌈 🏰 🌻', '🌴 🏖️ 🐚'][profile.home] + '  ' + friends[profile.friend];
    $('rescued-count').textContent = t('collectionCount', profile.animals.length, animalIcons.length);
    $('rescued-list').replaceChildren(
      ...animalIcons.map((icon, i) => {
        const span = document.createElement('span');
        const found = profile.animals.includes(icon);
        span.textContent = found ? icon : '?';
        span.title = found ? animalName(icon) : t('stage') + ' ' + (i + 1);
        span.setAttribute('aria-label', span.title);
        return span;
      }),
    );
    for (const [key, items] of [
      ['friend', friends],
      ['hat', [t('noHat'), '🎩', '👑', '🧢']],
      ['home', ['🌱', '🌷', '🏰', '🌴']],
    ]) {
      const row = $(key === 'home' ? 'home-style' : key);
      row.replaceChildren();
      items.forEach((item, i) => {
        const b = document.createElement('button');
        const unlockedFriend =
          profile.animals.includes(item) || i === 0 || profile.won.some((n) => n % names.length === i);
        if (key !== 'friend') b.disabled = profile.stars.length < i;
        else b.disabled = !unlockedFriend;
        b.textContent = b.disabled ? '🔒 ' + item : item;
        b.title =
          key === 'friend'
            ? i === names.length
              ? t('chick')
              : t('unlock', stagePlan(i).name)
            : t('stars', i);
        b.setAttribute('aria-pressed', String(i === profile[key]));
        b.onclick = () => {
          profile[key] = i;
          save();
          decorate();
        };
        row.append(b);
      });
    }
  };
  $('collection').onclick = () => {
    decorate();
    room.showModal();
  };
  $('close-room').onclick = () => room.close();
  paint();
  return paint;
}

export function win(index) {
  if (!profile.won.includes(index)) profile.won.push(index);
  save();
  const friend = friends[index % names.length];
  explain(t('win'));
  return '🏆 ' + t('bravo') + ' ' + friend;
}
export function teamIcons() {
  return [...new Set([friends[profile.friend], ...profile.animals])];
}
