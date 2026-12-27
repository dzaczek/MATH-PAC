import * as T from 'three';
import { language } from './i18n.js';

// The two rounds follow the order of the eleven worlds.
const animals = [
  ['🐰', 'królik', 'rabbit', 'Kaninchen', 'lapin'],
  ['🦊', 'lis', 'fox', 'Fuchs', 'renard'],
  ['🐱', 'kot', 'cat', 'Katze', 'chat'],
  ['🐬', 'delfin', 'dolphin', 'Delfin', 'dauphin'],
  ['🐧', 'pingwin', 'penguin', 'Pinguin', 'pingouin'],
  ['🐹', 'chomik', 'hamster', 'Hamster', 'hamster'],
  ['🦜', 'papuga', 'parrot', 'Papagei', 'perroquet'],
  ['🐲', 'smok', 'dragon', 'Drache', 'dragon'],
  ['🐼', 'panda', 'panda', 'Panda', 'panda'],
  ['🦉', 'sowa', 'owl', 'Eule', 'hibou'],
  ['🦖', 'dinozaur', 'dinosaur', 'Dinosaurier', 'dinosaure'],
  ['🐥', 'pisklak', 'chick', 'Küken', 'poussin'],
  ['🐿️', 'wiewiórka', 'squirrel', 'Eichhörnchen', 'écureuil'],
  ['🐭', 'mysz', 'mouse', 'Maus', 'souris'],
  ['🐢', 'żółw', 'turtle', 'Schildkröte', 'tortue'],
  ['🐻‍❄️', 'niedźwiedź polarny', 'polar bear', 'Eisbär', 'ours polaire'],
  ['🐨', 'koala', 'koala', 'Koala', 'koala'],
  ['🐵', 'małpka', 'monkey', 'Affe', 'singe'],
  ['🦎', 'jaszczurka', 'lizard', 'Eidechse', 'lézard'],
  ['🦄', 'jednorożec', 'unicorn', 'Einhorn', 'licorne'],
  ['🦔', 'jeż', 'hedgehog', 'Igel', 'hérisson'],
  ['🐸', 'żaba', 'frog', 'Frosch', 'grenouille'],
];
export const animalIcons = animals.map((a) => a[0]);
export const rescueIcon = (level) => animalIcons[level % animals.length];
export function animalName(icon) {
  return animals.find((a) => a[0] === icon)[{ pl: 1, en: 2, de: 3, fr: 4 }[language]];
}

function makeAnimal(group, icon, position) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = '98px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(icon, 64, 100);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false }));
  sprite.name = icon;
  sprite.position.copy(position);
  group.add(sprite);
  return sprite;
}

// Sample by distance travelled so spacing is independent of frame rate and speed.
export function animalTrain(group, spawn, team, island, icon, clearance = 0) {
  const members = [...new Set(team)].map((id) => makeAnimal(group, id, spawn));
  const guest = makeAnimal(group, icon, new T.Vector3(island.x + 2, island.y + 0.86, island.z - 1.9));
  const path = [];
  const spacing = 1.04;
  let travel = 0,
    join = 0,
    clock = 0;
  function reset(p, initial = false) {
    path.length = 0;
    travel = 0;
    // At spawn, start in a short row, then file out as the player walks.
    if (initial && clearance) {
      const length = clearance + 3.1 * spacing;
      path.push({ point: p.clone().add(new T.Vector3(-length, 0, 0)), s: -length });
    } else if (initial) {
      path.push({ point: p.clone().add(new T.Vector3(-2.6, 0, 1.08)), s: -3.68 });
      path.push({ point: p.clone().add(new T.Vector3(0, 0, 1.08)), s: -1.08 });
    }
    path.push({ point: p.clone(), s: 0 });
  }
  reset(spawn, true);
  function release() {
    const duplicate = members.findIndex((m) => m.name === icon);
    if (duplicate === -1) members.push(guest);
    else {
      members[duplicate].visible = false;
      members[duplicate] = guest;
    }
    join = 0.55;
  }
  function follow(p, dt) {
    clock += dt;
    const last = path.at(-1);
    const step = p.distanceTo(last.point);
    if (step > 2.5) reset(p);
    else if (step > 0.025) {
      travel += step;
      path.push({ point: p.clone(), s: travel });
    }
    const limit = travel - clearance - (members.length + 2) * spacing;
    while (path.length > 2 && path[1].s < limit) path.shift();
    let j = path.length - 1;
    const moving = step > 0.025 && step <= 2.5;
    const dest = new T.Vector3();
    members.forEach((m, i) => {
      const s = travel - clearance - (i + 1) * spacing;
      while (j > 0 && path[j - 1].s > s) j--;
      const a = path[Math.max(0, j - 1)],
        b = path[j];
      if (j === 0) dest.copy(b.point);
      else dest.lerpVectors(a.point, b.point, (s - a.s) / (b.s - a.s));
      const stride = travel * 4 - i * 1.6;
      dest.y += moving ? 0.15 * Math.abs(Math.sin(stride)) : 0.04 * Math.sin(clock * 3 + i);
      m.material.rotation = moving ? 0.11 * Math.sin(stride) : 0.03 * Math.sin(clock * 2 + i);
      if (m === guest && join > 0) {
        join = Math.max(0, join - dt);
        m.position.lerp(dest, 1 - Math.exp(-dt * 9));
        m.position.y += dt * 2.7;
      } else m.position.copy(dest);
      // Where a path doubles back, keep the player and earlier followers readable.
      let crowded = m.position.distanceToSquared(p) < (clearance ? clearance * clearance : 0.5);
      for (let k = 0; k < i && !crowded; k++)
        crowded = members[k].visible && members[k].position.distanceToSquared(m.position) < 0.44;
      m.visible = !crowded;
      m.scale.setScalar(i === 0 ? 1.06 : 0.98);
    });
  }
  return { follow, release, reset, members, guest };
}
