import * as T from 'three';
import { t } from './i18n.js';
import { flags } from './checkpoints.js';

const $ = (id) => document.getElementById(id);
const direction = new T.Vector3(),
  screen = new T.Vector3();
const hint = $('hint'),
  pointer = $('direction');
const ride = $('ride'),
  rail = $('change-rail');
function action(button, key, label) {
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
function updateSigns(camera, course, hints) {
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
      hints && course.mistakes && course.express && course.engineValue < 10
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

export function updateNavigation(camera, course, p, target, hints) {
  const guide = course.guide(p, hints);
  document.body.classList.toggle('ridge-orbit', !!course.ridge && !!course.orbitView);
  action(ride, 'F', course.actionLabel);
  action(rail, 'G', course.switchLabel);
  if (hint.textContent !== guide) hint.textContent = guide;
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
    if (label.textContent !== guide) label.textContent = guide;
    label.classList.toggle('correct', !course.waiting);
    label.classList.toggle('retry', !!course.feedback && course.waiting);
    options.hidden = !course.waiting;
    if (course.waiting) updateSigns(camera, course, hints);
    return guide;
  }
  if (course.exploring || !hints || !target || course.finished || course.orbitView) return guide;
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
