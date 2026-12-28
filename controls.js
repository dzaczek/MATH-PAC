import { t } from './i18n.js';
const $ = (id) => document.getElementById(id);
const directions = {
  KeyW: 'w',
  ArrowUp: 'w',
  KeyA: 'a',
  ArrowLeft: 'a',
  KeyS: 's',
  ArrowDown: 's',
  KeyD: 'd',
  ArrowRight: 'd',
  Space: 'glide',
};

// Track input sources separately so lifting a finger never cancels a held key.
export function setupControls({
  playing,
  launch,
  turn,
  interact,
  railInput,
  toggleHints,
  help,
  recover,
  quiet,
}) {
  const keys = { w: false, a: false, s: false, d: false, glide: false };
  const held = new Map();
  const dialog = $('pause-menu');
  const tools = $('tools');
  const inputs = Array.from(document.querySelectorAll('#mobile-controls button'));
  let jump = false;
  function change(source, key) {
    if (key) launch?.();
    if (key) held.set(source, key);
    else held.delete(source);
    if (key === 'glide') jump = true;
    const active = new Set(held.values());
    for (const k of Object.keys(keys)) keys[k] = active.has(k);
    for (const b of inputs) b.classList.toggle('active', !!keys[b.dataset.key]);
  }
  function reset() {
    held.clear();
    change();
    jump = false;
  }
  function pause() {
    if (!playing() || dialog.open) return;
    reset();
    quiet();
    const { name, instructions, hints, lastNumber, useFlag } = help();
    $('recover').textContent =
      '↩ ' + (useFlag ? t('backToFlag') : lastNumber ? t('backToNumber', lastNumber) : t('backToStart'));
    $('pause-title').textContent = name;
    $('pause-help').textContent = instructions;
    $('toggle-hints').checked = hints;
    $('pause-tools').append(tools);
    dialog.showModal();
  }
  $('pause').onclick = pause;
  $('recover').onclick = () => {
    if (!dialog.open) return;
    recover();
    dialog.close();
  };
  $('resume').onclick = () => dialog.close();
  dialog.onclose = () => {
    document.body.insertBefore(tools, $('lesson'));
    reset();
    document.activeElement?.blur();
  };
  $('toggle-hints').onchange = toggleHints;
  $('objective').onclick = () => $('repeat').click();
  const canAct = () => playing() && !dialog.open;
  const options = $('rail-options');
  options.onclick = (event) => {
    const button = event.target.closest('button[data-track]');
    if (button && canAct()) railInput(Number(button.dataset.track));
  };
  function switchKey(code, key) {
    if ($('switchboard').hidden || options.hidden) return false;
    const count = options.childElementCount;
    if (/^(Digit|Numpad)[1-4]$/.test(code)) {
      railInput(Number(code.at(-1)) - 1);
      return true;
    }
    if (key !== 'a' && key !== 'd') return false;
    const step = key === 'a' ? -1 : 1;
    if (count === 2) railInput(step < 0 ? 0 : 1);
    else {
      const current = document.activeElement;
      const start = step < 0 ? count - 1 : 0;
      const index = options.contains(current)
        ? (Number(current.dataset.track) + step + count) % count
        : start;
      options.children[index].focus({ preventScroll: true });
    }
    return true;
  }
  function activate(alt) {
    if (!canAct()) return;
    const button = $(alt ? 'change-rail' : 'ride');
    const cap = button.firstElementChild;
    if (!button.hidden && cap) {
      for (const animation of cap.getAnimations()) animation.cancel();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      cap.animate(
        [{ background: '#70ffd4', transform: reduced ? 'none' : 'translateY(3px) scale(.88)' }, {}],
        { duration: 300, easing: 'ease-out' },
      );
    }
    interact(alt);
  }
  $('ride').onclick = () => activate(false);
  $('change-rail').onclick = () => activate(true);
  window.addEventListener('keydown', (e) => {
    if (!canAct() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      return;
    const key = directions[e.code];
    if (key) e.preventDefault();
    if (e.repeat) return;
    if (switchKey(e.code, key)) return;
    if (key) change(e.code, key);
    if (e.code === 'KeyQ' || e.code === 'KeyE') turn(e.code === 'KeyQ' ? -1 : 1);
    if (e.code === 'KeyF' || e.code === 'KeyG') activate(e.code === 'KeyG');
    if (e.code === 'KeyH') toggleHints();
  });
  window.addEventListener('keyup', (e) => {
    if (held.has(e.code)) change(e.code);
  });
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  const mapping = {
    jump: ['glide', 'jumpKey'],
    left: ['a', 'left'],
    right: ['d', 'right'],
    up: ['w', 'up'],
    down: ['s', 'down'],
  };
  for (const button of inputs) {
    const [key, label] = mapping[button.id.slice(4)];
    button.dataset.key = key;
    button.dataset.label = label;
    button.setAttribute('aria-label', t(label));
    button.onpointerdown = (e) => {
      if (!canAct()) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      change(e.pointerId, key);
    };
    button.onlostpointercapture = button.onpointercancel = button.onpointerup = (e) => change(e.pointerId);
  }
  return {
    keys,
    reset,
    takeJump() {
      const result = jump;
      jump = false;
      return result;
    },
    get paused() {
      return dialog.open;
    },
  };
}
