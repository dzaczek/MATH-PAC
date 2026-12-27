import { t, language, locales } from './i18n.js';
import { names } from './worlds.js';

const $ = (id) => document.getElementById(id);
export const icons = ['🌳', '🍄', '🏙️', '🐠', '❄️', '🪐', '🏴‍☠️', '🌋', '🍭', '🏰', '🦕'];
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
  mistakes: 0,
};
try {
  Object.assign(profile, JSON.parse(localStorage.getItem('pac-adventure-v1')));
} catch {}
export function save() {
  try {
    localStorage.setItem('pac-adventure-v1', JSON.stringify(profile));
  } catch {}
}
export { profile };
let narration = '',
  spoken,
  clip,
  queuedNumber;
export function quiet() {
  queuedNumber = null;
  if (clip) {
    clip.onended = null;
    clip.pause();
  }
  if (spoken) spoken.onend = null;
  window.speechSynthesis?.cancel();
}
export function read(text, lang = locales[language]) {
  quiet();
  if (profile.mute) return;
  if (!window.speechSynthesis) {
    $('voice-note').hidden = false;
    return;
  }
  spoken = new SpeechSynthesisUtterance(text);
  spoken.lang = lang;
  spoken.rate = 0.92;
  const local = speechSynthesis
    .getVoices()
    .find((v) => v.lang.replace('_', '-') === lang && v.localService);
  if (local) spoken.voice = local;
  spoken.onerror = (e) => {
    if (!['interrupted', 'canceled'].includes(e.error)) $('voice-note').hidden = false;
  };
  spoken.onend = (event) => {
    if (event.target !== spoken || !queuedNumber || profile.mute) return;
    const [value, lang] = queuedNumber;
    queuedNumber = null;
    playNumber(value, lang);
  };
  speechSynthesis.speak(spoken);
}
export function pronounce(value, lang) {
  if (profile.mute) return;
  if (window.speechSynthesis?.speaking) {
    queuedNumber = [value, lang];
    return;
  }
  playNumber(value, lang);
}
function playNumber(value, lang, after) {
  quiet();
  const fallback = () => {
    read(String(value), locales[lang]);
    if (after && spoken) spoken.onend = after;
  };
  if (value > 500) return fallback();
  clip = new Audio('assets/sounds/' + lang + '/' + value + '.mp3');
  clip.volume = 0.8;
  if (after) clip.onended = after;
  clip.play().catch((e) => {
    if (e.name !== 'AbortError' && value !== 'wrong') fallback();
  });
}
export function announceExit(value, lang, text) {
  narration = text;
  if (!profile.mute) playNumber(value, lang, () => read(text));
}
export function explain(text) {
  narration = text;
  read(text);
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
    read(narration);
  };
  $('voice').onclick = () => {
    profile.mute = !profile.mute;
    save();
    voiceLabel();
    if (profile.mute) quiet();
    else read(narration);
  };
}
export function task(index, assist = false) {
  const theme = index % names.length;
  const round = Math.floor(index / names.length);
  const step = assist ? 1 : Math.min(10, 1 + Math.floor(round / 3));
  const n = ((round % 4) + 3) * step,
    m = 2 * step;
  const answer = (art, question, visual, correct, clue) => ({
    art,
    question,
    visual,
    correct,
    clue,
    choices: [correct - step, correct + 2 * step, correct, correct + step],
  });
  const sum = (art, verb, goal) => {
    const a = step,
      b = 2 * step,
      c = 3 * step;
    return {
      art,
      question: verb + ' ' + t('sum', goal),
      visual: String(goal),
      goal,
      choices: [c, goal - b, a, goal - c, b, goal - a],
    };
  };
  switch (theme) {
    case 0:
      return sum('🚪', t('garden'), (8 + (round % 3)) * step);
    case 1:
      return answer(
        '🌉',
        t('bridge', step),
        [n, n + step, '?', n + 3 * step].join(' · '),
        n + 2 * step,
        t('add', step, n + step),
      );
    case 2:
      return answer('🛗', t('floor', n, m), n + ' + ' + m + ' = ?', n + m, t('add', m, n));
    case 3:
      return answer('🐬', t('fish', n + m, m), n + m + ' − ' + m + ' = ?', n, t('subtract', m, n + m));
    case 4:
      return {
        art: '🧊',
        question: t('even'),
        visual: '2 · 4 · 6 · …',
        even: true,
        choices: [n * 2 + 1, n * 2, n * 2 + 2, n * 2 + 3],
      };
    case 5:
      return answer(
        '🚀',
        t('rocket', step),
        [n + 2 * step, n + step, '?', n - step].join(' · '),
        n,
        t('subtract', step, n + step),
      );
    case 6:
      return sum('🪙', t('pay'), (9 + (round % 3)) * step);
    case 7:
      return answer('🐲', t('dragon', n + m, n), n + ' + ? = ' + (n + m), m, t('subtract', n, n + m));
    case 8:
      return answer('🍬', t('candy', 2 * n), 2 * n + ' ÷ 2 = ?', n, t('half', 2 * n));
    case 9:
      return sum('🔑', t('castle'), (10 + (round % 3)) * step);
    case 10:
      return answer('🦕', t('dino', n), n + ' + ' + n + ' = ?', 2 * n, t('add', n, n));
  }
}

export function lesson(index, done) {
  const theme = index % names.length;
  const q = task(index, profile.mistakes >= 2);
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
  $('quest-name').textContent =
    icons[theme] + '  ' + t(names[theme]) + '  ·  ' + t('stage') + ' ' + (index + 1);
  $('door').hidden = !q.goal || theme === 6;
  $('door-number').textContent = q.goal || '';
  $('illustration').hidden = !!q.goal && theme !== 6;
  $('illustration').textContent = q.art;
  function reset() {
    first = null;
    for (const button of choices.children) {
      button.disabled = false;
      button.classList.remove('chosen', 'clue');
    }
    $('undo').hidden = true;
    result.textContent = q.goal ? '? + ? = ' + q.goal : q.visual;
    message.textContent = q.question;
    explain(
      q.question +
        (q.visual.includes(' · ') && !q.even
          ? ' ' + q.visual.replaceAll(' · ', ', ').replace('?', t('missing'))
          : ''),
    );
  }
  function choose(button, value) {
    if (solved || button.disabled) return;
    const pair = q.goal || q.even;
    if (pair && first === null && (!q.even || value % 2 === 0)) {
      first = value;
      button.disabled = true;
      button.classList.add('chosen');
      $('undo').hidden = false;
      result.textContent = q.even ? value + ' ' + t('and') + ' ?' : value + ' + ? = ' + q.goal;
      message.textContent = q.even ? t('oneMore') : t('howMuch', value, q.goal);
      explain(message.textContent);
      return;
    }
    const ok = q.even ? value % 2 === 0 : q.goal ? value + first === q.goal : value === q.correct;
    if (!ok) {
      errors++;
      const hint = q.even
        ? t('evenHint')
        : q.goal
          ? t('wrongSum', first, value, first + value, q.goal)
          : q.clue;
      message.textContent = hint;
      if (errors >= 2)
        for (const b of choices.children) {
          const v = Number(b.textContent);
          b.classList.toggle(
            'clue',
            !b.disabled && (q.even ? v % 2 === 0 : q.goal ? v + first === q.goal : v === q.correct),
          );
        }
      explain(hint);
      return;
    }
    solved = true;
    button.classList.add('chosen');
    for (const b of choices.children) b.disabled = true;
    $('undo').hidden = true;
    const equation = q.even
      ? first + ' ' + t('and') + ' ' + value
      : q.goal
        ? first + ' + ' + value + ' = ' + q.goal
        : q.visual.replace('?', value);
    result.textContent = equation;
    profile.mistakes = errors;
    if (!profile.stars.includes(index)) profile.stars.push(index);
    save();
    panel.classList.add('solved');
    const praise = t('success' + theme);
    message.textContent = [t('bravo'), praise, t('wonStar')].join(' ');
    const spokenMath = equation
      .replace('+', t('plus'))
      .replace('−', t('minus'))
      .replace('÷', t('divide'))
      .replace('=', t('equals'))
      .replaceAll(' · ', ', ');
    explain([t('bravo'), spokenMath + '.', praise, t('enter') + '!'].join(' '));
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
    button.onclick = () => choose(button, value);
    choices.append(button);
  }
  $('undo').onclick = reset;
  $('enter').onclick = () => {
    if (!solved || panel.hidden) return;
    panel.hidden = true;
    done();
  };
  reset();
}

export function adventureMap(stage, preview) {
  const map = $('islands');
  const paint = () => {
    const chosen = Math.min(500, Math.max(1, Math.trunc(+stage.value) || 1)) - 1;
    const start = chosen - (chosen % names.length);
    $('page-name').textContent =
      t('pages') + ' ' + (start + 1) + ' – ' + Math.min(start + names.length, 500);
    $('prev').disabled = start === 0;
    $('next').disabled = start + names.length >= 500;
    map.replaceChildren();
    names.forEach((name, i) => {
      const index = start + i;
      if (index >= 500) return;
      const button = document.createElement('button');
      button.setAttribute('aria-pressed', String(index === chosen));
      const badge = profile.won.includes(index) ? '🏆' : profile.stars.includes(index) ? '⭐' : '';
      button.innerHTML =
        '<b>' + icons[i] + '</b><span>' + (index + 1) + '. ' + t(name) + ' ' + badge + '</span>';
      button.style.setProperty('--pos', i >= 4 && i < 8 ? 7 - i : i % 4);
      button.style.setProperty('--row', Math.floor(i / 4));
      button.onclick = () => select(index + 1);
      map.append(button);
    });
  };
  function select(value) {
    stage.value = value;
    preview();
    paint();
  }
  $('prev').onclick = () => select(Math.max(1, Number(stage.value) - names.length));
  $('next').onclick = () => select(Math.min(500, Number(stage.value) + names.length));
  $('mode').checked = profile.challenge;
  $('mode').onchange = (e) => {
    profile.challenge = e.target.checked;
    save();
  };
  stage.addEventListener('input', paint);
  $('score').textContent =
    '⭐ ' + profile.stars.length + '   🏆 ' + profile.won.length + '   💎 ' + profile.gems.length;
  const room = $('room');
  const decorate = () => {
    $('cottage').textContent =
      ['🏡 🌱', '🌷 🏡 🌳', '🌈 🏰 🌻', '🌴 🏖️ 🐚'][profile.home] + '  ' + friends[profile.friend];
    for (const [key, items] of [
      ['friend', friends],
      ['hat', [t('noHat'), '🎩', '👑', '🧢']],
      ['home', ['🌱', '🌷', '🏰', '🌴']],
    ]) {
      const row = $(key === 'home' ? 'home-style' : key);
      row.replaceChildren();
      items.forEach((item, i) => {
        const b = document.createElement('button');
        const unlockedFriend = i === 0 || profile.won.some((n) => n % names.length === i);
        if (key !== 'friend') b.disabled = profile.stars.length < i;
        else b.disabled = i === names.length ? !profile.gems.length : !unlockedFriend;
        b.textContent = b.disabled ? '🔒 ' + item : item;
        b.title =
          key === 'friend' ? (i === names.length ? t('chick') : t('unlock', t(names[i]))) : t('stars', i);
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
export function friendIcon() {
  return friends[profile.friend];
}
