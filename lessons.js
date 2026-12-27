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
  if (clip) { clip.onended=null; clip.pause(); }
  if (spoken) spoken.onend=null;
  window.speechSynthesis?.cancel();
}
export function read(text, lang = 'pl-PL') {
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
    read(String(value), { pl: 'pl-PL', en: 'en-US', fr: 'fr-FR', de: 'de-DE' }[lang]);
    if (after && spoken) spoken.onend=after;
  };
  if (value > 500) return fallback();
  clip = new Audio('assets/sounds/' + lang + '/' + value + '.mp3');
  clip.volume = 0.8;
  if(after) clip.onended=after;
  clip.play().catch((e) => {
    if (e.name !== 'AbortError' && value !== 'wrong') fallback();
  });
}
export function announceExit(value,lang,text){
  narration=text;
  if(!profile.mute) playNumber(value,lang,()=>read(text));
}
export function explain(text) {
  narration = text;
  read(text);
}
function voiceLabel() {
  $('voice').textContent = profile.mute ? '🔇 Włącz głos' : '🔊 Wycisz';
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
      question: verb + ' Znajdź dwie liczby, które po dodaniu dają ' + goal + '.',
      visual: String(goal),
      goal,
      choices: [c, goal - b, a, goal - c, b, goal - a],
    };
  };
  switch (theme) {
    case 0:
      return sum('🚪', 'Otwórz drzwi do ogrodu.', (8 + (round % 3)) * step);
    case 1:
      return answer(
        '🌉',
        'Napraw most. Jakiej liczby brakuje? Licz co ' + step + '.',
        [n, n + step, '?', n + 3 * step].join(' · '),
        n + 2 * step,
        'Dodaj ' + step + ' do ' + (n + step) + '.',
      );
    case 2:
      return answer(
        '🛗',
        'Uruchom windę. Jesteś na piętrze ' +
          n +
          '. Jedź w górę. Dodaj ' +
          m +
          '. Który przycisk wybierzesz?',
        n + ' + ' + m + ' = ?',
        n + m,
        'Zacznij od ' + n + ' i dodaj ' + m + '.',
      );
    case 3:
      return answer(
        '🐬',
        'Pomóż delfinowi. Na początku było ' + (n + m) + ' rybek. Odpłynęło ' + m + '. Ile zostało?',
        n + m + ' − ' + m + ' = ?',
        n,
        'Odejmij ' + m + ' od ' + (n + m) + '.',
      );
    case 4:
      return {
        art: '🧊',
        question: 'Przejdź po lodzie. Wybierz dwie liczby parzyste.',
        visual: '2 · 4 · 6 · …',
        even: true,
        choices: [n * 2 + 1, n * 2, n * 2 + 2, n * 2 + 3],
      };
    case 5:
      return answer(
        '🚀',
        'Odpal rakietę. Dokończ odliczanie. Odejmuj po ' + step + '.',
        [n + 2 * step, n + step, '?', n - step].join(' · '),
        n,
        'Odejmij ' + step + ' od ' + (n + step) + '.',
      );
    case 6:
      return sum('🪙', 'Zapłać dwiema monetami za rejs.', (9 + (round % 3)) * step);
    case 7:
      return answer(
        '🐲',
        'Nakarm smoka. Potrzebuje ' + (n + m) + ' jabłek. Ma już ' + n + '. Ilu jeszcze brakuje?',
        n + ' + ? = ' + (n + m),
        m,
        'Od ' + (n + m) + ' odejmij ' + n + '.',
      );
    case 8:
      return answer(
        '🍬',
        'Podziel ' + 2 * n + ' cukierków po równo na dwie osoby. Ile dostanie każda?',
        2 * n + ' ÷ 2 = ?',
        n,
        'Znajdź liczbę, która dodana do siebie daje ' + 2 * n + '.',
      );
    case 9:
      return sum('🔑', 'Otwórz bramę zamku.', (10 + (round % 3)) * step);
    case 10:
      return answer(
        '🦕',
        'Znajdź stado. Są dwie grupy po ' + n + ' dinozaurów. Ile jest razem?',
        n + ' + ' + n + ' = ?',
        2 * n,
        'Dodaj ' + n + ' do ' + n + '.',
      );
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
  $('quest-name').textContent = icons[theme] + '  ' + names[theme] + '  ·  Etap ' + (index + 1);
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
          ? ' ' + q.visual.replaceAll(' · ', ', ').replace('?', 'brakująca liczba')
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
      result.textContent = q.even ? value + ' i ?' : value + ' + ? = ' + q.goal;
      message.textContent = q.even
        ? 'Znajdź jeszcze jedną liczbę parzystą.'
        : 'Ile trzeba dodać do ' + value + ', żeby otrzymać ' + q.goal + '?';
      explain(message.textContent);
      return;
    }
    const ok = q.even ? value % 2 === 0 : q.goal ? value + first === q.goal : value === q.correct;
    if (!ok) {
      errors++;
      const hint = q.even
        ? 'Liczby parzyste kończą się na 0, 2, 4, 6 lub 8.'
        : q.goal
          ? first +
            ' plus ' +
            value +
            ' daje ' +
            (first + value) +
            '. Potrzebujesz ' +
            q.goal +
            '. Zmień drugą liczbę.'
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
      ? first + ' i ' + value
      : q.goal
        ? first + ' + ' + value + ' = ' + q.goal
        : q.visual.replace('?', value);
    result.textContent = equation;
    profile.mistakes = errors;
    if (!profile.stars.includes(index)) profile.stars.push(index);
    save();
    panel.classList.add('solved');
    const praise = [
      'Drzwi otwarte!',
      'Most naprawiony!',
      'Winda rusza!',
      'Delfin dziękuje!',
      'Lód wytrzymał!',
      'Rakieta startuje!',
      'Rejs opłacony!',
      'Smok najedzony!',
      'Każdy dostał tyle samo!',
      'Brama otwarta!',
      'Stado odnalezione!',
    ][theme];
    message.textContent = 'Brawo! ' + praise + ' Masz gwiazdkę za ten etap.';
    const spokenMath = equation
      .replace('+', 'plus')
      .replace('−', 'minus')
      .replace('÷', 'podzielone przez')
      .replace('=', 'to')
      .replaceAll(' · ', ', ');
    explain('Brawo! ' + spokenMath + '. ' + praise + ' Ruszaj na planszę!');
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
    $('page-name').textContent = 'Etapy ' + (start + 1) + ' – ' + Math.min(start + names.length, 500);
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
        '<b>' + icons[i] + '</b><span>' + (index + 1) + '. ' + name + ' ' + badge + '</span>';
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
      ['hat', ['Bez czapki', '🎩', '👑', '🧢']],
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
          key === 'friend'
            ? i === names.length
              ? 'Uratuj pisklaka'
              : 'Ukończ świat ' + names[i]
            : 'Zdobądź ' + i + ' gwiazdek';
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
}

export function win(index) {
  if (!profile.won.includes(index)) profile.won.push(index);
  save();
  const friend = friends[index % names.length];
  explain('Świetnie! Wszystkie liczby zebrane. Zdobywasz puchar!');
  return '🏆 Brawo! ' + friend;
}
export function friendIcon() {
  return friends[profile.friend];
}
