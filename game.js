import { buildStage } from './modes.js';
import { flags } from './checkpoints.js';
import { playCue } from './effects-audio.js';
import { Hero } from './hero.js';
import { stagePlan, stageCount as STAGES } from './stages.js';
import { setupControls } from './controls.js';
import { updateNavigation, refreshHud } from './navigation.js';
import { animalName } from './animals.js';
import { victory } from './finale.js';
import { createRig } from './camera.js';
import { showAtlas } from './atlas.js';
import { Jewel } from './jewels.js';
import { SkyMedal } from './sky-pilot.js';
import { displayCounters, language, localize, t } from './i18n.js';
import {
  adventureMap,
  selectedMode,
  voiceLabel,
  voiceBusy,
  setupVoice,
  lesson,
  announceExit,
  explain,
  pronounce,
  profile,
  win,
  quiet,
  teamIcons,
  save,
} from './lessons.js';
import * as THREE from 'three';

let ending = null;
let rig, closeAtlas;
const pickups = [];
let inLesson = false,
  lastGuide = '',
  guideTime = 0;
let plan,
  course,
  controls,
  keys,
  collecting = false;
// ==========================================================================
// ⚙️ GŁÓWNA KONFIGURACJA
// ==========================================================================

const ENABLE_BONUSES = false;
const BONUS_TIME_SECONDS = 65;
const IS_MOBILE =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
  window.innerWidth < 800;

// 📺 KONFIGURACJA FILMÓW
// ==========================================================================
const BONUS_PLAYLISTS = {
  pl: [
    'wzb0uolNv5c', // Film 1
    '80KaHCW4E2I', // Film 2
    'Ul-o7mbzCGY', // Film 3
  ],
  en: ['Xw3-3jQQMBk', 'Xw3-3jQQMBk', 'Xw3-3jQQMBk'],
  de: ['JPJC9xKaCEk', 'JPJC9xKaCEk', 'JPJC9xKaCEk'],
  fr: ['06m0AXuZcOU', 'Iau0CbwSiKE', 'K9jKEf3vO8c'],
};

// ==========================================================================
// 🧩 KONFIGURACJA POZIOMÓW (TWOJA NOWA LISTA)
// ==========================================================================

const saveKey = 'math-pac-stage';
const stageInput = document.getElementById('stage');
try {
  stageInput.value = localStorage.getItem(saveKey) || 1;
} catch {}
// A direct preview can open a specific island without changing a saved game.
const previewStage = Number(new URLSearchParams(location.search).get('stage'));
if (Number.isInteger(previewStage) && previewStage >= 1 && previewStage <= STAGES) {
  stageInput.value = String(previewStage);
}
function selectedStage() {
  return Math.max(1, Math.min(STAGES, Math.trunc(Number(stageInput.value)) || 1));
}
localize(language, false);
const paintMap = adventureMap(stageInput);
document.getElementById('language').onchange = (event) => {
  localize(event.target.value);
  paintMap();
  voiceLabel();
};
document.getElementById('play').onclick = () => window.startGame(language);
setupVoice();
document.getElementById('home').onclick = () => {
  quiet();
  location.reload();
};

const BASE_CAMERA_POS = { x: 0, y: 14, z: 14 }; // Pozycja wyjściowa

// ==========================================================================
// 🎮 ZMIENNE GLOBALNE
// ==========================================================================

let scene, camera, renderer;
let pacman;
let clock; // Zegar do Delta Time
let audioContext = null; // Kontekst audio dla mobile
const numbersOnBoard = [];

// YOUTUBE & TIMERY
let ytPlayer = null;
let isPlayerReady = false;

let timerRetry = null;
let timerCountdown = null;
let timerEnd = null;

const gameState = {
  active: false,
  bonusActive: false,
  levelIndex: 0,
  objectives: [],
  currentObjIndex: 0,
  lives: 5,
  lang: 'pl',
  hintsEnabled: true,
  currentVideoIndex: 0,
  currentVideoTime: 0,
  cameraZoom: 1.0, // 1.0 = standard, >1 = oddalenie, <1 = przybliżenie
};

const getCurrentTarget = () => gameState.objectives[gameState.currentObjIndex];

// Obsługa zoomowania z zewnątrz (np. pinch gesture)
window.updateGameZoom = (delta) => {
  gameState.cameraZoom = Math.max(0.5, Math.min(2.0, gameState.cameraZoom + delta));
};

// ==========================================================================
// 🛠️ INICJALIZACJA YOUTUBE
// ==========================================================================

function loadYouTubeAPI() {
  window.onYouTubeIframeAPIReady = function () {
    console.log('✅ YouTube API loaded.');
    ytPlayer = new YT.Player('player', {
      height: '100%',
      width: '100%',
      videoId: 'wzb0uolNv5c',
      playerVars: {
        autoplay: 0,
        controls: 0,
        rel: 0,
        origin: window.location.origin,
        start: 0,
      },
      events: {
        onReady: () => {
          isPlayerReady = true;
        },
        onError: (e) => {
          console.error('❌ Błąd playera YouTube: ' + e.data);
          if (gameState.bonusActive) endBonus(true);
        },
      },
    });
  };

  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  const firstScriptTag = document.getElementsByTagName('script')[0];
  firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
}

// ==========================================================================
// 🎮 INICJALIZACJA GRY
// ==========================================================================
function explainRoute(text) {
  const question = course.river && course.waiting ? course.question.story : '';
  explain(text, !!question, question);
}

function init() {
  if (ENABLE_BONUSES) loadYouTubeAPI();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x202025);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  // Ustawiamy pozycję startową
  camera.position.set(BASE_CAMERA_POS.x, BASE_CAMERA_POS.y, BASE_CAMERA_POS.z);
  camera.lookAt(0, 0, 0);

  // Optymalizacja dla mobile: wyłączamy antyaliasing jeśli mobile
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !IS_MOBILE });

  // Cienie są bardzo kosztowne na mobile - wyłączamy je lub upraszczamy
  renderer.shadowMap.enabled = !IS_MOBILE;
  if (!IS_MOBILE) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  renderer.setSize(window.innerWidth, window.innerHeight);
  // Limit PixelRatio dla wydajności (max 2.0 dla Retina, więcej nie trzeba)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  document.body.appendChild(renderer.domElement);

  clock = new THREE.Clock(); // Inicjalizacja zegara

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(8, 12, 8);
  dirLight.castShadow = true;
  const shadowSize = IS_MOBILE ? 512 : 1024;
  dirLight.shadow.mapSize.set(shadowSize, shadowSize);
  scene.add(dirLight, dirLight.target);
  Object.assign(dirLight.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.2, far: 48 });
  dirLight.shadow.camera.updateProjectionMatrix();
  dirLight.shadow.normalBias = 0.035;
  dirLight.shadow.bias = -0.0002;
  dirLight.shadow.radius = 3;
  dirLight.intensity = 1.65;
  scene.add(new THREE.HemisphereLight(0xfff8ec, 0x8097cd, 1.08));
  closeAtlas = showAtlas(renderer);
  rig = createRig(renderer, camera, dirLight, window.updateGameZoom);

  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (gameState.active) renderer.setSize(innerWidth, innerHeight);
  });
  document.getElementById('loading-msg').hidden = true;
  document.getElementById('lang-menu').hidden = false;
  controls = setupControls({
    playing: () => gameState.active && !inLesson && !gameState.bonusActive && !ending,
    launch: () => course.launch?.(),
    turn: (sign) => {
      if (!course.rocket && !course.frameCamera && !course.monsters && !course.express) rig.turn(sign);
    },
    railInput: (track) => {
      if (!course.choose || !course.waiting) return false;
      const feedback = course.choose(track);
      if (feedback) {
        document.activeElement?.blur();
        lastGuide = feedback;
        explainRoute(course.describe(feedback));
        if (!course.waiting) playCue(audioContext, profile.mute, course.river ? 'bubble' : 'switch');
        pacman.reaction = course.waiting ? -0.4 : 0.45;
      }
      return true;
    },
    interact: (switchTrack) => course.interact?.(pacman.pivot.position, switchTrack),
    toggleHints: () => {
      gameState.hintsEnabled = !gameState.hintsEnabled;
      highlightTarget();
      if (!controls.paused) showFeedback(t(gameState.hintsEnabled ? 'hintsOn' : 'hintsOff'), '#ffe792');
    },
    recover: () => {
      controls.reset();
      course.recover(pacman.pivot.position);
      if (course.monsters) {
        gameState.currentObjIndex = course.steps;
        updateHud();
      }
      rig.reset();
      gameState.cameraZoom = 1;
      updateCamera(1);
      const advice =
        course.choose || course.monsters
          ? course.describe(course.guide(pacman.pivot.position, true))
          : course.exitOpen
            ? course.exitHint
            : t('nextNum', getCurrentTarget());
      explainRoute(advice);
      guideTime = performance.now() + 3500;
    },
    help: () => ({
      useFlag: !!course.monsters,
      lastNumber: gameState.objectives[gameState.currentObjIndex - 1],
      name: course.name,
      instructions:
        course.choose || course.monsters || course.frameCamera
          ? course.instructions
          : [
              course.rocket ? '' : t('onFoot'),
              course.openLand ? t('vehicleHelp') : course.instructions,
              course.openLand ? t('trainHelp') : course.rocket ? '' : t('jumpHelp'),
            ]
              .filter(Boolean)
              .join('\n'),
      hints: gameState.hintsEnabled,
    }),
    quiet,
  });
  keys = controls.keys;
}

window.addEventListener('init-game', (e) => {
  if (gameState.active) return;
  // Some devices allow speech but block Web Audio. Keep the controls available.
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  try {
    if (AudioEngine) audioContext = new AudioEngine();
    if (audioContext?.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {
    audioContext = null;
  }

  closeAtlas();
  gameState.lang = e.detail.lang;
  gameState.lives = 5;
  gameState.levelIndex = 0;
  gameState.currentVideoIndex = 0;
  gameState.currentVideoTime = 0;
  gameState.active = true;
  gameState.hintsEnabled = true;
  gameState.cameraZoom = 1.0; // Reset zoomu przy starcie
  document.getElementById('overlay').hidden = true;
  document.getElementById('hud').hidden = false;
  document
    .querySelectorAll('#tools button,#view-buttons button,#transport button,#objective')
    .forEach((button) => button.addEventListener('pointerdown', (e) => e.preventDefault()));
  updateHud();
  pacman = new Hero(scene, profile.hat);
  startLevel(selectedStage() - 1, selectedMode());
  animate();
});

function startLevel(idx, mode) {
  clearBonusTimers();
  gameState.levelIndex = idx;
  if (idx >= STAGES) {
    alert(t('finish'));
    location.reload();
    return;
  }
  // Keep the selected level in a shareable preview link across refreshes.
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.set('stage', String(idx + 1));
    history.replaceState(null, '', url);
  }
  document.getElementById('message-area').style.opacity = 0;
  course?.dispose();
  pickups.splice(0).forEach((n) => n.dispose());
  rig.reset();
  plan = stagePlan(idx, mode);
  gameState.cameraZoom = 1;
  pacman.pivot.scale.setScalar(1);
  quiet();
  const body = document.body;
  body.dataset.kind = plan.kind;
  body.classList.toggle('rocket-running', plan.kind === 'orbit');
  body.classList.toggle('express-running', plan.kind === 'rail');
  body.classList.remove('choosing-channel');
  const boost = plan.kind === 'orbit' || plan.kind === 'cloud';
  const jumpButton = document.getElementById('btn-jump');
  jumpButton.textContent = boost ? '⚡' : plan.kind === 'dive' ? '◎' : '⤒';
  jumpButton.setAttribute('aria-label', t(boost ? 'boost' : plan.kind === 'dive' ? 'sonar' : 'jumpKey'));
  course = buildStage(plan, scene, teamIcons(), (animal) => {
    if (!profile.animals.includes(animal)) profile.animals.push(animal);
    if (!profile.gems.includes(idx)) profile.gems.push(idx);
    save();
    showFeedback(animal + ' ' + t('saved', animalName(animal)), '#98ffda');
    explain(t('rescuedVoice', animalName(animal)));
    guideTime = performance.now() + 6200;
    updateHud();
  });
  body.classList.toggle('ridge-running', !!course.ridge);
  body.classList.toggle('fixed-view', !!course.frameCamera || !!course.monsters);
  inLesson = true;
  body.classList.add('in-lesson');
  controls.reset();
  collecting = false;
  lastGuide = '';
  guideTime = 0;
  pacman.pivot.position.copy(course.spawn);
  numbersOnBoard.forEach((n) => n.dispose());
  numbersOnBoard.length = 0;
  try {
    localStorage.setItem(saveKey, String(idx + 1));
  } catch {}
  gameState.objectives = plan.objectives;
  document.getElementById('world').textContent = course.name;
  gameState.currentObjIndex = 0;
  if (course.choose || course.monsters) {
    inLesson = false;
    document.body.classList.remove('in-lesson');
    document.activeElement?.blur();
    updateHud();
    // Prime the guide before the camera can announce the first question on its own.
    lastGuide = course.guide(pacman.pivot.position, true);
    updateCamera(1);
    explainRoute(course.instructions + (course.river ? '\n' : ' ') + course.describe(lastGuide));
    return;
  }
  const Collectible = course.sky ? SkyMedal : Jewel;
  gameState.objectives.forEach((val) => {
    const num = new Collectible(scene, val, course.slots[numbersOnBoard.length]);
    numbersOnBoard.push(num);
  });
  highlightTarget();
  updateHud();
  updateCamera(1);
  if (course.ridge || course.expedition) {
    inLesson = false;
    body.classList.remove('in-lesson');
    document.activeElement?.blur();
    lastGuide = course.guide(pacman.pivot.position, true);
    explain(course.instructions);
    return;
  }
  lesson(
    idx,
    () => {
      inLesson = false;
      if (!course.rocket && !course.frameCamera) rig.fly();
      updateHud();
      document.body.classList.remove('in-lesson');
      document.activeElement?.blur();
      lastGuide = course.guide(pacman.pivot.position, true);
      guideTime = performance.now() + 4000;
      explain(
        t('collect', gameState.objectives[0], gameState.objectives.at(-1)) + ' ' + course.instructions,
      );
    },
    null,
    plan,
  );
}

function highlightTarget() {
  const targetVal = getCurrentTarget();
  numbersOnBoard.forEach((n) => {
    n.highlight(n.value === targetVal && gameState.hintsEnabled);
  });
}

function routePuzzle() {
  inLesson = true;
  document.body.classList.add('in-lesson');
  controls.reset();
  const kind = course.checkpoint;
  lesson(
    gameState.levelIndex,
    (branch) => {
      course.solveCheckpoint(branch);
      document.body.classList.remove('in-lesson');
      document.activeElement?.blur();
      inLesson = false;
      lastGuide = course.guide(pacman.pivot.position, true);
      explain(course.describe(kind === 'river' || !lastGuide ? t('unlocked') : lastGuide));
      guideTime = performance.now() + 3200;
    },
    kind,
    plan,
  );
}

function checkCollisions() {
  if (inLesson || !gameState.active || gameState.bonusActive) return;
  if (course.exitOpen) {
    if (!course.enterExit(pacman.pivot.position)) return;
    if (ENABLE_BONUSES) return triggerBonus();
    const next = gameState.levelIndex + 1;
    if (next < STAGES) {
      try {
        localStorage.setItem(saveKey, String(next + 1));
      } catch {}
    }
    playCue(audioContext, profile.mute, 'portal');
    ending = victory(pacman, course.exitPoint, win(gameState.levelIndex), () => {
      ending = null;
      startLevel(next);
    });
    return;
  }
  if (course.choose || course.monsters) {
    if (!collecting) return;
    const before = course.steps;
    course.advance();
    if (course.steps === before) return;
    course.burst(pacman.pivot.position);
    pacman.reaction = 0.45;
    if (course.steps === 1 && !profile.stars.includes(gameState.levelIndex)) {
      profile.stars.push(gameState.levelIndex);
      save();
    }
    recordProgress(course.steps);
    if (course.exitOpen) explain(course.exitHint);
    else if (course.monsters) playSound(course.engineValue);
    updateHud();
    return;
  }
  for (let i = 0; i < numbersOnBoard.length; i++) {
    const numObj = numbersOnBoard[i];
    // Keep the pickup test independent of the gem's bobbing animation.
    const p = pacman.pivot.position;
    const dist = Math.hypot(
      p.x - numObj.mesh.position.x,
      p.z - numObj.mesh.position.z,
      p.y - (numObj.base - (numObj.flying ? 0 : 0.52)),
    );
    const radius = course.rocket ? 1.55 : 1.1;
    if (dist > radius + 0.25) numObj.ignore = false;
    if (dist < radius && !collecting) numObj.ignore = true;
    if (dist < radius && collecting && (!numObj.ignore || numObj.value === getCurrentTarget())) {
      handleCollision(numObj, i);
      break;
    }
  }
}

function recordProgress(step) {
  gameState.currentObjIndex = step;
  if (flags.includes(step)) {
    showFeedback('⚑ ' + t('checkpointSaved') + '  ' + step + '/10', '#ffec9d');
    playCue(audioContext, profile.mute, 'flag');
  } else if (course.monsters || course.dive || course.sky || course.expedition) {
    playCue(audioContext, profile.mute, course.monsters ? 'bite' : 'bubble');
  }
}

function handleCollision(numObj, index) {
  if (gameState.bonusActive) return;
  const targetVal = getCurrentTarget();
  if (numObj.value === targetVal) {
    course.advance();
    course.burst(numObj.mesh.position);
    pacman.reaction = 0.5;
    numObj.mesh.visible = true;
    numObj.life = 0.31;
    pickups.push(numObj);
    numbersOnBoard.splice(index, 1);
    if (
      (course.ridge || course.expedition) &&
      course.steps === 1 &&
      !profile.stars.includes(gameState.levelIndex)
    ) {
      profile.stars.push(gameState.levelIndex);
      save();
    }
    recordProgress(gameState.currentObjIndex + 1);

    if (gameState.currentObjIndex >= gameState.objectives.length) {
      announceExit(numObj.value, gameState.lang, t('all') + ' ' + course.exitHint);
    } else {
      playSound(numObj.value);
      highlightTarget();
    }
  } else {
    pacman.reaction = -0.47;
    numObj.ignore = true;
    if (!profile.challenge || course.sky) {
      const advice = t('nextNum', targetVal);
      showFeedback(advice, '#ffe792');
      explain(advice);
      return;
    }
    playSound('wrong');
    gameState.lives--;
    showFeedback(t('nextNum', targetVal), '#ffad98');
    if (gameState.lives <= 0) gameOver();
  }
  updateHud();
}

// ==========================================================================
// 🎥 DYNAMICZNA KAMERA
// ==========================================================================
function activeTarget() {
  if (course.kind === 'malbork') return course.target;
  return course.exitOpen ? course.exitPoint : (course.target ?? numbersOnBoard[0]?.mesh.position);
}
function updateCamera(dt) {
  if (!pacman || !camera) return;
  const p = pacman.pivot.position;
  const target = activeTarget();
  rig.move(
    p,
    course,
    gameState.cameraZoom,
    dt,
    keys.a || keys.w || keys.d || keys.s || course.airborne,
    gameState.hintsEnabled ? target : null,
  );
  const guide = updateNavigation(camera, course, p, target, gameState.hintsEnabled, profile.countingPictures);
  if (course.choose) {
    if (course.waiting && guide !== lastGuide) {
      lastGuide = guide;
      explainRoute(course.describe(guide));
    }
    return;
  }
  if (
    guide &&
    !inLesson &&
    !voiceBusy() &&
    gameState.hintsEnabled &&
    guide !== lastGuide &&
    performance.now() > guideTime &&
    numbersOnBoard.length
  ) {
    lastGuide = guide;
    guideTime = performance.now() + 2300;
    explain(course.describe(guide));
  }
}

// ==========================================================================
// 📺 LOGIKA BONUSU
// ==========================================================================

function clearBonusTimers() {
  if (timerRetry) clearTimeout(timerRetry);
  if (timerCountdown) clearInterval(timerCountdown);
  if (timerEnd) clearTimeout(timerEnd);
  timerRetry = null;
  timerCountdown = null;
  timerEnd = null;
}

function triggerBonus() {
  if (gameState.bonusActive) {
    if (timerRetry) clearTimeout(timerRetry);
  }
  gameState.bonusActive = true;
  gameState.active = false;

  if (!ytPlayer || !isPlayerReady || typeof ytPlayer.loadVideoById !== 'function') {
    console.warn('⏳ Czekam na YouTube...');
    document.getElementById('bonus-layer').style.display = 'flex';
    document.getElementById('bonus-text').innerText = 'ŁADOWANIE BAJKI...';
    timerRetry = setTimeout(triggerBonus, 500);
    return;
  }

  const langPlaylist = BONUS_PLAYLISTS[gameState.lang] || BONUS_PLAYLISTS['en'];
  const safeVideoIndex = gameState.currentVideoIndex % langPlaylist.length;
  const videoId = langPlaylist[safeVideoIndex];

  if (!videoId) {
    endBonus(true);
    return;
  }

  document.getElementById('bonus-layer').style.display = 'flex';
  console.log(`🎬 Film: ${videoId}, Start: ${gameState.currentVideoTime}s`);

  ytPlayer.loadVideoById({
    videoId: videoId,
    startSeconds: gameState.currentVideoTime,
  });

  let timeLeft = BONUS_TIME_SECONDS;
  const bonusText = document.getElementById('bonus-text');
  bonusText.innerText = `BONUS! (${timeLeft}s)`;

  if (timerCountdown) clearInterval(timerCountdown);
  if (timerEnd) clearTimeout(timerEnd);

  timerCountdown = setInterval(() => {
    timeLeft--;
    bonusText.innerText = `BONUS! (${timeLeft}s)`;
    if (timeLeft <= 0) clearInterval(timerCountdown);
  }, 1000);

  timerEnd = setTimeout(() => {
    endBonus();
  }, BONUS_TIME_SECONDS * 1000);
}

function endBonus(forceNext = false) {
  clearBonusTimers();
  let duration = 0;
  if (ytPlayer && typeof ytPlayer.stopVideo === 'function') {
    try {
      duration = ytPlayer.getDuration();
      ytPlayer.stopVideo();
    } catch (e) {
      console.error(e);
    }
  }

  gameState.currentVideoTime += BONUS_TIME_SECONDS;

  if (forceNext || (duration > 0 && gameState.currentVideoTime >= duration)) {
    console.log('🎉 Film zakończony!');
    gameState.currentVideoIndex++;
    gameState.currentVideoTime = 0;
  }

  document.getElementById('bonus-layer').style.display = 'none';
  gameState.bonusActive = false;
  gameState.active = true;
  startLevel(gameState.levelIndex + 1);
}

// --- UTILITIES ---
function playSound(name) {
  pronounce(name, gameState.lang);
}

let feedbackTimer;
function showFeedback(text, color = '#fff') {
  const el = document.getElementById('message-area');
  el.innerText = displayCounters(text);
  el.style.color = color;
  clearTimeout(feedbackTimer);
  el.style.opacity = 1;
  el.style.transition = 'opacity 0.5s';
  feedbackTimer = setTimeout(() => {
    el.style.opacity = 0;
  }, 1350);
}

function updateHud() {
  refreshHud(gameState, course, profile);
}

function gameOver() {
  gameState.active = false;
  clearBonusTimers();
  alert(t('over'));
  location.reload();
}

function animate() {
  requestAnimationFrame(animate);

  const raw = clock.getDelta();
  if (controls.paused) return;
  if (ending) {
    ending(raw, renderer, scene, camera);
    return;
  }
  if (!inLesson) rig.adapt(raw);
  const dt = Math.max(0.0001, Math.min(0.04, raw));

  if (gameState.active && !gameState.bonusActive && !inLesson) {
    course.effects(dt);
    const catches = course.catches;
    const stars = course.starCount;
    const butterflies = course.butterflyCount;
    const shields = course.shieldCount;
    if (!course.finished) collecting = pacman.update(dt, course, controls, rig.heading, activeTarget());
    if (shields !== course.shieldCount)
      showFeedback('🛡️  ' + course.shieldCount + ' / 3  →  👑', '#ffec9d');
    if (course.sky && butterflies !== course.butterflyCount) {
      playCue(audioContext, profile.mute, 'flag');
      showFeedback('🦋  ' + course.butterflyCount + ' / 4', '#ffec9d');
    }
    if (course.river && stars !== course.starCount) playCue(audioContext, profile.mute, 'bubble');
    if (course.monsters) {
      // Encounters are resolved by the arena before further pickups or camera motion.
      if (course.catches !== catches) {
        playCue(audioContext, profile.mute, 'shield');
        pacman.reaction = -0.35;
        gameState.currentObjIndex = course.steps;
        controls.reset();
        updateHud();
      }
      const message = course.takeMessage();
      if (message) {
        showFeedback(message, '#ffefaf');
        explain(message);
      }
    }
    course.follow(pacman.pivot, dt);
    const cue = course.takeCue?.();
    if (cue) playCue(audioContext, profile.mute, cue);
    if (course.checkpoint) routePuzzle();
    // --- AKTUALIZACJA KAMERY ---
    updateCamera(catches !== course.catches ? 1 : dt);
  }

  const time = Date.now() * 0.002;
  numbersOnBoard.forEach((n) => n.update(time, camera, pacman.pivot.position, course.aiming));
  for (let i = pickups.length - 1; i >= 0; i--) {
    const n = pickups[i];
    n.life -= dt;
    if (n.life <= 0) {
      n.dispose();
      pickups.splice(i, 1);
      continue;
    }
    n.mesh.position.lerp(pacman.pivot.position, 1 - Math.exp(-11 * dt));
    n.mesh.scale.setScalar(n.life / 0.31);
    n.mesh.rotation.y += dt * 6;
  }
  checkCollisions();
  renderer.render(scene, camera);
}

init();
