import * as T from 'three';
import { animalTrain, rescueIcon } from './animals.js';
import { language, t } from './i18n.js';
import { riverQuestions } from './river-logic.js';
import { length, height, path, reach, riverBoat } from './river-land.js';

const { sin, cos, PI } = Math;
const { clamp, smoothstep } = T.MathUtils;
const V = T.Vector3;
const pick = (...texts) => texts[{ pl: 0, en: 1, de: 2, fr: 3 }[language]];

function starToken() {
  const shape = new T.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (PI * k) / 5,
      r = k % 2 ? 0.46 : 0.9;
    if (k === 0) shape.moveTo(0, r);
    else shape.lineTo(sin(a) * r, cos(a) * r);
  }
  shape.closePath();
  return new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelSize: 0.055,
      bevelThickness: 0.055,
      bevelSegments: 1,
    }),
    new T.MeshStandardMaterial({ color: 0xffcb22, emissive: 0xd67400, emissiveIntensity: 0.42 }),
  );
}

export function createRiver(scene, level, team = [], rescue = () => {}) {
  const oldBackground = scene.background,
    oldFog = scene.fog;
  scene.background = new T.Color(0x99deff);
  scene.fog = new T.Fog(0xc5efff, 31, 72);
  const root = new T.Group();
  scene.add(root);
  const locks = riverQuestions(level, language);
  const questions = Array.from({ length: 10 }, (_, i) => locks.find((q) => q.stop === i));
  const river = questions.map((q, i) => reach(root, i, level, q?.choices.length ?? 1));
  const boat = riverBoat(root);
  const spawn = new V(0, 1.08, 0),
    exitPoint = new V(0, height(10) + 1.08, -length * 10);
  const icon = rescueIcon(level);
  const rescueX = river[4].channels[questions[4].choices.indexOf(questions[4].answer)];
  const friends = animalTrain(
    root,
    spawn,
    team,
    { x: rescueX - 2, y: height(4) + 0.48, z: -4.5 * length + 1.9 },
    icon,
    1.22,
  );
  const portal = new T.Group();
  portal.position.copy(exitPoint);
  portal.position.y += 0.36;
  for (let j = 0; j < 2; j++)
    portal.add(
      new T.Mesh(
        new T.TorusGeometry(2.55 + j * 0.33, 0.15, 8, 48),
        new T.MeshBasicMaterial({ color: j ? 0xffba24 : 0xfff9ad }),
      ),
    );
  portal.add(
    new T.Mesh(
      new T.CircleGeometry(2.54, 44),
      new T.MeshBasicMaterial({ color: 0x8c4edd, transparent: true, opacity: 0.8 }),
    ),
  );
  const tokens = Array.from({ length: 3 }, starToken);
  const totalStars = river.length * 3 - locks.length * 2;
  const wake = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xc2ffff }), 54);
  const glints = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xffec6c }), 22);
  const ripples = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0xb1ffff, transparent: true, opacity: 0.46, depthWrite: false }),
    108,
  );
  ripples.frustumCulled = wake.frustumCulled = glints.frustumCulled = false;
  root.add(...tokens, portal, wake, glints, ripples);
  const particle = new T.Object3D(),
    burstOrigin = new V(),
    focus = spawn.clone();
  const finish = pick('Wpływamy do portalu!', 'Into the portal!', 'Ab ins Portal!', 'Vers le portail !');
  const retry = pick('Spróbuj jeszcze raz.', 'Try again.', 'Versuche es noch einmal.', 'Essaie encore.');
  const steering = [
    pick('W lewo po gwiazdkę!', 'Turn left for the star!', 'Links zum Stern!', 'À gauche vers l’étoile !'),
    pick(
      'W prawo po gwiazdkę!',
      'Turn right for the star!',
      'Rechts zum Stern!',
      'À droite vers l’étoile !',
    ),
  ];
  const stars = new Set();
  let time = 0,
    stop = 0,
    steps = 0,
    chosen = -1,
    rideTime = 0,
    steerX = 0,
    mistakes = 0,
    sparkAge = 1;
  let saved = false,
    finished = false,
    feedback = '';
  const riding = () => chosen >= 0;
  const waiting = () => !riding() && !!questions[stop];
  const duration = () => (questions[stop] ? 5.2 : 4.7);
  const progress = () =>
    questions[stop] ? smoothstep(rideTime, 0.28, duration()) : Math.min(1, rideTime / duration());
  function lift(u) {
    if (questions[stop] || u <= 0.52 || u >= 0.81) return 0;
    const t = (u - 0.52) / 0.29;
    return 7 * t * (1 - t);
  }
  // A solved lock opens onto a continuous slalom. Missing a star never blocks the boat.
  function depart(index) {
    chosen = index;
    const x = river[stop].channels[index];
    const slots = questions[stop] ? [0.63] : [0.22, 0.44, 0.69];
    const side = stop % 2 ? 1 : -1;
    slots.forEach((u, k) => {
      const offset = questions[stop] ? side * 1.28 : side * (k === 1 ? -2 : 2);
      tokens[k].position.set(
        path(stop, u, x) + offset,
        height(stop, u) + 1.12 + lift(u),
        -(stop + u) * length,
      );
    });
    feedback = steering[stop % 2];
  }
  function choose(index) {
    const q = questions[stop];
    if (!waiting() || !Number.isInteger(index) || index < 0 || index >= q.choices.length) return;
    if (q.choices[index] !== q.answer) {
      mistakes++;
      feedback = retry + ' ' + q.story;
    } else {
      depart(index);
      mistakes = 0;
      feedback = t('bravo') + ' ' + feedback;
    }
    return feedback;
  }
  function burst(p) {
    burstOrigin.copy(p);
    sparkAge = 0;
  }
  function pose(p) {
    const u = progress();
    const x = riding() ? river[stop].channels[chosen] : 0;
    const drift =
      steerX *
      (questions[stop]
        ? smoothstep(u, 0, 0.38) * (1 - smoothstep(u, 0.63, 0.85))
        : smoothstep(u, 0, 0.16) * (1 - smoothstep(u, 0.76, 1)));
    const wave = 0.065 * sin(3.3 * time);
    p.set(path(stop, u, x) + drift, height(stop, u) + 1.08 + wave + lift(u), -length * (stop + u));
    boat.position.copy(p);
    boat.position.y -= 1.08;
    const slope = height(stop, u + 0.01) - height(stop, u - 0.01) + lift(u + 0.01) - lift(u - 0.01);
    const dx = path(stop, u + 0.01, x) - path(stop, u - 0.01, x);
    boat.rotation.set(
      Math.atan2(slope, 0.02 * length) + 0.029 * cos(3 * time),
      -Math.atan2(dx, 0.02 * length),
      0.045 * sin(3.2 * time) - drift * 0.066,
      'YXZ',
    );
    if (!saved) friends.guest.visible = stop === 4 && riding();
    tokens.forEach((token, k) => {
      token.visible =
        riding() && (!questions[stop] || k === 0) && !stars.has(stop * 3 + k) && token.position.z < p.z + 2;
    });
    portal.visible = stop >= 9;
    river.forEach(({ group }, i) => (group.visible = i >= stop - 1 && i <= stop + 2));
  }
  pose(spawn);
  function move(p, delta, jump, dt) {
    if (riding()) {
      rideTime += dt * clamp(1 - ((delta.z || 0) * 0.05) / Math.max(dt, 0.0001), 0.65, 1.45);
      const limit = questions[stop] ? 1.04 : 2.68;
      steerX = clamp(steerX + (delta.x || 0), -limit, limit);
      if (questions[stop])
        river[stop].gates[chosen].position.y = height(stop) + 0.52 - 1.4 * smoothstep(rideTime, 0, 0.85);
      if (rideTime >= duration() && steps > stop) {
        stop++;
        chosen = -1;
        rideTime = steerX = 0;
        feedback = '';
        if (stop < river.length && !questions[stop]) depart(0);
      }
    }
    pose(p);
    tokens.forEach((token, k) => {
      if (
        !token.visible ||
        Math.abs(p.z - token.position.z) >= 1.6 ||
        Math.abs(p.x - token.position.x) >= 1.12
      )
        return;
      stars.add(stop * 3 + k);
      token.visible = false;
      burst(p);
      feedback = '⭐ ' + stars.size + ' / ' + totalStars;
    });
    return riding() && steps === stop && progress() >= 0.5;
  }
  return {
    river: true,
    spawn,
    exitPoint,
    move,
    choose,
    burst,
    name: '🛶 ' + t('riverTitle'),
    instructions: t('riverIntro'),
    exitHint: finish,
    get section() {
      return stop;
    },
    get starCount() {
      return stars.size;
    },
    get lockNumber() {
      return locks.filter((q) => q.stop <= stop).length;
    },
    get steps() {
      return steps;
    },
    get engineValue() {
      return level * 10 + steps;
    },
    get question() {
      return questions[stop];
    },
    get signs() {
      return river[stop]?.signs;
    },
    get mistakes() {
      return mistakes;
    },
    get feedback() {
      return feedback;
    },
    get riding() {
      return riding();
    },
    get waiting() {
      return waiting();
    },
    get finished() {
      return finished;
    },
    get exitOpen() {
      return steps === 10;
    },
    guide() {
      if (riding() && !questions[stop]) {
        const k = tokens.findIndex((token) => token.visible && token.position.z < boat.position.z);
        if (k !== -1) {
          const right = (stop % 2 === 1) !== (k === 1);
          return (right ? '→ ' : '← ') + steering[Number(right)];
        }
        return '⭐ ' + stars.size + ' / ' + totalStars;
      }
      return feedback || questions[stop]?.story || finish;
    },
    describe(text) {
      // Read the story itself on every attempt. The choices stay on the signs.
      return text;
    },
    advance() {
      if (!riding() || progress() < 0.5 || steps !== stop) return;
      steps++;
      if (steps === 5 && !saved) {
        saved = true;
        friends.release();
        rescue(icon);
      }
    },
    recover(p) {
      if (questions[stop] && riding() && steps === stop)
        river[stop].gates[chosen].position.y = height(stop) + 0.52;
      stop = steps;
      chosen = -1;
      rideTime = steerX = mistakes = 0;
      feedback = '';
      sparkAge = 1;
      if (stop < river.length && !questions[stop]) depart(0);
      pose(p);
      friends.reset(p);
    },
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
    },
    effects(dt) {
      time += dt;
      sparkAge += dt;
      for (const token of tokens) {
        token.rotation.y = 0.72 * sin(time * 4);
        token.rotation.z = 0.14 * sin(time * 2.7);
      }
      glints.visible = sparkAge < 0.8;
      if (glints.visible) {
        for (let i = 0; i < glints.count; i++) {
          particle.position.copy(burstOrigin);
          particle.position.x += sin(i * 2.4) * sparkAge * 4.2;
          particle.position.z += cos(i * 2.4) * sparkAge * 4.2;
          particle.position.y += sparkAge * (7 - 8 * sparkAge);
          particle.scale.setScalar(0.23 * (1 - sparkAge));
          particle.rotation.set(i, time + i, time * 3);
          particle.updateMatrix();
          glints.setMatrixAt(i, particle.matrix);
        }
        glints.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < wake.count; i++) {
        const side = i % 2 ? 1 : -1;
        const u = (time * (riding() ? 0.98 : 0.32) + i * 0.381) % 1;
        const distance = -boat.position.z - (0.4 + u * (riding() ? 5.4 : 2.4));
        const bank = clamp(Math.floor(distance / length), 0, 10);
        particle.position.set(
          boat.position.x + side * (1 + u * (1.1 + 0.44 * cos(i * 7))),
          height(bank, distance / length - bank) + 0.09 + sin(u * PI) * 0.18,
          -distance,
        );
        particle.scale.set(0.16, 0.11, 0.46).multiplyScalar(1 - u * 0.77);
        particle.rotation.set(0, side * (0.29 + 0.17 * cos(i)), 0);
        particle.updateMatrix();
        wake.setMatrixAt(i, particle.matrix);
      }
      wake.instanceMatrix.needsUpdate = true;
      // Reflections drift with the current. Fade each dash before wrapping it upstream.
      for (let i = 0; i < ripples.count; i++) {
        const d = (i * 11.39 + time * 1.9) % length;
        const u = d / length;
        particle.position.set(
          13 * sin(i * 2.15) + 0.15 * sin(i + time),
          height(stop, u) + 0.044,
          -stop * length - d,
        );
        particle.scale.set((0.75 + 0.48 * sin(1.7 * time + i)) * sin(PI * u), 0.015, 0.104);
        particle.rotation.set(0, 0.14 * cos(i + time), 0);
        particle.updateMatrix();
        ripples.setMatrixAt(i, particle.matrix);
      }
      ripples.instanceMatrix.needsUpdate = true;
    },
    frameCamera(camera, p, dt) {
      const size = (n) => river[n]?.channels.at(-1) || 4;
      const span = T.MathUtils.lerp(size(stop), size(stop + 1), smoothstep(progress(), 0.36, 0.96));
      const zoom = Math.max(
        1,
        ((span + 2.55) / (camera.aspect * Math.tan((camera.fov * PI) / 360)) - 13) / 15.7,
      );
      const scale = Math.min(3.8, zoom);
      scene.fog.near = 30 + 16 * (scale - 1);
      scene.fog.far = 69 + 16 * (scale - 1);
      // Anchor controls to the bank, independent of the boat bobbing in place.
      if (waiting()) focus.set(0, height(stop) + 1.08, -length * stop);
      else focus.lerp(p, dt >= 1 ? 1 : 1 - Math.exp(-dt * 8));
      camera.position.set(focus.x, focus.y + 10.2 * scale, focus.z + 12 * scale);
      camera.lookAt(focus.x, focus.y - 0.5, focus.z - 5.3);
      camera.updateMatrixWorld();
    },
    enterExit(p) {
      if (finished || stop !== 10 || p.distanceTo(exitPoint) > 1.5) return false;
      finished = true;
      return true;
    },
    dispose() {
      root.removeFromParent();
      root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      scene.background = oldBackground;
      scene.fog = oldFog;
    },
  };
}
