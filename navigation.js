import * as T from 'three';
import { displayCounters, t } from './i18n.js';
import { flags } from './checkpoints.js';

const $ = (id) => document.getElementById(id);
const direction = new T.Vector3(),
  screen = new T.Vector3();
const hint = $('hint'),
  pointer = $('direction');
const ride = $('ride'),
  rail = $('change-rail');
const cue = $('action-cue');
// These pictograms stay the same across languages and keyboard layouts.
const icons = {
  plane: `<path fill="#fff9df" d="M2 17 50 3 26 39 20 25Z"/>
    <path fill="#69ccef" d="M20 25 50 3 14 21 12 36Z"/>
    <path fill="#355791" d="M12 36 20 25 22 31Z"/>`,
  wings: `<path fill="#79edff" d="M25 29Q22 12 3 6Q2 18 11 22Q9 30 18 32L25 29Z"/>
    <path fill="#fffdf3" d="M25 29Q20 21 9 18Q10 27 16 28Q16 35 25 32Z"/>
    <path fill="#79edff" d="M27 29Q30 12 49 6Q50 18 41 22Q43 30 34 32L27 29Z"/>
    <path fill="#fffdf3" d="M27 29Q32 21 43 18Q42 27 36 28Q36 35 27 32Z"/>
    <path fill="#ffb5df" d="m26 16 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>`,
  train: `<path fill="#ffb64b" d="M34 22v-9h-2V9h11v4h-2v9Z"/>
    <rect x="7" y="9" width="17" height="22" rx="2" fill="#42cbe4"/>
    <rect x="11" y="13" width="9" height="9" rx="1" fill="#fff"/>
    <path fill="#ff6069" d="M4 10V6h23v4ZM24 18h14q7 0 7 7v6H24Z"/>
    <path fill="#ffd347" d="M5 28h40l4 6H5Z"/>
    <circle cx="15" cy="33" r="6" fill="#ff7272"/><circle cx="34" cy="33" r="6" fill="#ff7272"/>
    <path stroke="#fff" stroke-width="3" d="M15 33h19"/>
    <path stroke="#fff" stroke-width="3.5" d="M37 5h-2m-5-3h-3"/>`,
};
function picture(name) {
  const icon = document.createElement('span');
  icon.className = 'action-picture';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = `<svg viewBox="0 0 52 42" stroke="#142549" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  return icon;
}
cue.onclick = () => (cue.dataset.key === 'G' ? rail : ride).click();

function showActionCue(camera, p, button, icon) {
  ride.classList.toggle('suggested', button === ride);
  rail.classList.toggle('suggested', button === rail);
  cue.hidden = !button;
  if (!button) return;
  const key = button.firstElementChild.textContent;
  if (cue.dataset.icon !== icon || cue.dataset.key !== key) {
    cue.dataset.icon = icon;
    cue.dataset.key = key;
    cue.replaceChildren(picture(icon), button.firstElementChild.cloneNode(true));
  }
  const label = button.lastElementChild.textContent;
  if (cue.getAttribute('aria-label') !== label) cue.setAttribute('aria-label', label);
  screen.copy(p).project(camera);
  const x = (1 + screen.x) * innerWidth / 2;
  const y = (1 - screen.y) * innerHeight / 2;
  const left = x + 140 < innerWidth ? x + 24 : x - 134;
  cue.style.left = Math.round(T.MathUtils.clamp(left, 6, innerWidth - 114)) + 'px';
  cue.style.top = Math.round(T.MathUtils.clamp(y - 88, 88, innerHeight - 80)) + 'px';
}

function action(button, key, label, icon) {
  const prompt = button.hidden && label;
  button.hidden = !label;
  if (!label) return;
  if (!button.firstElementChild) {
    const cap = document.createElement('kbd');
    cap.textContent = key;
    button.setAttribute('aria-keyshortcuts', key);
    button.append(cap, document.createTextNode(' '), document.createElement('span'));
  }
  const caption = button.lastElementChild;
  if (button.dataset.icon !== (icon || '')) {
    button.dataset.icon = icon || '';
    button.querySelector('.action-picture')?.remove();
    if (icon) caption.before(picture(icon));
  }
  if (caption.textContent !== label) caption.textContent = label;
  if (prompt && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    button.firstElementChild.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(3px) scale(.91)' },
        { transform: 'translateY(0)' },
      ],
      { delay: 400, duration: 720, iterations: 2 },
    );
  }
}

const markers = flags.map((step) => {
  const marker = document.createElement('i');
  marker.style.left = step * 10 + '%';
  marker.setAttribute('aria-hidden', 'true');
  $('progress-track').append(marker);
  return marker;
});
const options = $('rail-options');
const landmarks = { peaks: '🏔️', reef: '🐠', gorge: '🌉', jungle: '🌴' };
function updateSigns(camera, course, showDots) {
  const { choices } = course.question;
  if (options.childElementCount !== choices.length) {
    options.replaceChildren(
      ...choices.map((_, i) => {
        const button = document.createElement('button');
        button.dataset.track = i;
        button.innerHTML = '<b></b><small aria-hidden="true"></small>';
        return button;
      }),
    );
  }
  // Reserve space for neighboring signs even when perspective squeezes one side.
  const width = Math.min(
    innerWidth * 0.21,
    innerWidth / choices.length - 16,
    118,
    Math.max(60, innerHeight * 0.155),
  );
  const gap = width + 14;
  let left = gap / 2;
  for (const [i, number] of choices.entries()) {
    const button = options.children[i];
    const value = String(number);
    const place = course.branches?.[i].name ?? '';
    if (
      button.firstElementChild.textContent !== value ||
      button.dataset.kind !== document.body.dataset.kind ||
      button.dataset.place !== place
    ) {
      button.dataset.kind = document.body.dataset.kind;
      button.dataset.place = place;
      button.dataset.icon = landmarks[place] ?? '';
      button.firstElementChild.textContent = value;
      button.setAttribute(
        'aria-label',
        t(course.river ? 'channelOption' : 'railOption', i + 1, value) +
          (place ? ' · ' + t('rail_' + place) : ''),
      );
    }
    const counters = button.lastElementChild;
    const dots =
      showDots && course.mistakes && course.express && course.engineValue < 10
        ? '●'.repeat(Math.min(number, 5)) + (number > 5 ? '\n' + '●'.repeat(number - 5) : '')
        : '';
    if (counters.textContent !== dots) counters.textContent = dots;
    screen.copy(course.signs[i]);
    screen.y += 0.32;
    screen.project(camera);
    const right = innerWidth - gap * (choices.length - i - 0.5);
    const x = T.MathUtils.clamp((0.5 + 0.5 * screen.x) * innerWidth, left, right);
    button.style.width = width + 'px';
    button.style.left = x + 'px';
    const minTop = (innerHeight <= 500 ? 126 : 158) + (dots ? 16 : 0);
    button.style.top = Math.max(minTop, (0.5 - 0.5 * screen.y) * innerHeight) + 'px';
    left = x + gap;
  }
}

export function updateNavigation(camera, course, p, target, hints, countingPictures) {
  const guide = course.guide(p, hints);
  document.body.classList.toggle('ridge-orbit', !!course.ridge && !!course.orbitView);
  const prompt = course.actionPrompt;
  const tiny = course.kind === 'tiny';
  // Trains use G in Toyland and F at stations in the open worlds.
  const secondary = tiny && prompt === 'train';
  const primaryIcon = tiny ? (course.flying || course.riding ? null : 'wings') : prompt;
  const trainIcon = tiny && !course.riding && !course.transferring ? 'train' : null;
  action(ride, 'F', course.actionLabel, primaryIcon);
  action(rail, 'G', course.switchLabel, trainIcon);
  const button = secondary ? rail : ride;
  const help = hints && prompt && !button.hidden && !course.finished && !course.checkpoint;
  showActionCue(camera, p, help ? button : null, prompt);
  const caption = displayCounters(guide);
  if (hint.textContent !== caption) hint.textContent = caption;
  hint.hidden = (!hints && !course.orbitView) || !guide;
  pointer.hidden = true;
  $('switchboard').hidden = !course.choose;
  if (course.choose) {
    if (course.river) {
      document.body.classList.toggle('choosing-channel', course.waiting);
      const label = course.waiting ? t('lockLabel') : '⭐';
      const target = String(course.waiting ? course.lockNumber + ' / 3' : course.starCount);
      if ($('target-label').textContent !== label) $('target-label').textContent = label;
      if ($('target-disp').textContent !== target) $('target-disp').textContent = target;
    }
    hint.hidden = true;
    const label = $('rail-question');
    if (label.textContent !== caption) label.textContent = caption;
    label.classList.toggle('correct', !course.waiting);
    label.classList.toggle('retry', !!course.feedback && course.waiting);
    options.hidden = !course.waiting;
    if (course.waiting) updateSigns(camera, course, hints && countingPictures);
    return guide;
  }
  if (course.kind === 'mystery' || course.exploring || !hints || !target || course.finished || course.orbitView) return guide;
  screen.copy(target).project(camera);
  const visible =
    screen.z < 1 && screen.z > -1 && Math.abs(screen.x) < 0.85 && screen.y < 0.71 && screen.y > -0.74;
  if (visible || p.distanceTo(target) < 1.9) return guide;
  // A point behind the camera projects onto the opposite side. Compute the bearing
  // in view space instead, including when the player turns past a distant target.
  direction.subVectors(target, p).transformDirection(camera.matrixWorldInverse);
  const angle = Math.atan2(-direction.y, direction.x);
  pointer.hidden = false;
  pointer.style.color = course.exitOpen ? '#ffe57b' : '#82ffbb';
  pointer.style.transform = 'translate(-50%, -50%) rotate(' + angle + 'rad) translateX(26vmin)';
  return guide;
}

export function refreshHud(state, course, profile) {
  $('level-disp').textContent = state.levelIndex + 1;
  $('progress').value = state.currentObjIndex;
  markers.forEach((marker, i) => marker.classList.toggle('reached', state.currentObjIndex >= flags[i]));
  $('progress').setAttribute('aria-label', t('nums'));
  $('number-count').textContent = state.currentObjIndex + ' / 10';
  const targetLabel = course?.river
    ? 'lockLabel'
    : course?.monsters
      ? 'sizeLabel'
      : course?.express
        ? 'engine'
        : 'find';
  const next = state.objectives[state.currentObjIndex] ?? '–';
  $('target-label').textContent = t(targetLabel);
  $('target-disp').textContent = course?.exitOpen
    ? t('exit')
    : course?.monsters || course?.express
      ? course.engineValue
      : next;
  $('lives-disp').textContent =
    profile.challenge && !course?.sky && !course?.choose && !course?.monsters
      ? '♥'.repeat(Math.max(0, state.lives))
      : '';
  $('objective').classList.toggle('exit-ready', !!course?.exitOpen);
}
