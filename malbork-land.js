import * as T from 'three';
import { glow, group, kit, V } from './expedition.js';

const { PI, sin, cos } = Math;
const oak = 0x7c3d25,
  pine = 0xc07b41,
  dark = 0x422331,
  iron = 0x233349,
  cream = 0xffe6af;
const scarlet = 0xcb3029,
  teal = 0x007e89,
  gold = 0xffbb27,
  white = 0xfff9da;

// Paint the walkable paths together so cobbles, intersections, and their borders
// never compete for the same depth. Canvas coordinates correspond to world X/Z.
function bailey(root, rand) {
  const bed = document.createElement('canvas');
  const depth = 92,
    scale = 20;
  bed.width = 94 * scale;
  bed.height = depth * scale;
  const g = bed.getContext('2d');
  g.scale(scale, scale);
  g.translate(47, -51);
  g.fillStyle = '#88c641';
  g.fillRect(-47, 51, 94, depth);
  for (let i = 0; i < 3200; i++) {
    const x = 94 * rand() - 47,
      z = 51 + rand() * depth;
    g.fillStyle = i % 2 ? '#f7ff6938' : '#45932438';
    g.beginPath();
    g.ellipse(x, z, 0.1 + 0.9 * rand(), 0.1 + 0.4 * rand(), 0, 0, PI * 2);
    g.fill();
  }
  const tile = document.createElement('canvas');
  tile.width = 108;
  tile.height = 64;
  const tc = tile.getContext('2d');
  tc.fillStyle = '#bd9368';
  tc.fillRect(0, 0, 108, 64);
  for (let row = 0; row < 4; row++)
    for (let j = -1; j < 4; j++) {
      const x = j * 27 + 13.5 * (row % 2),
        y = row * 16;
      tc.fillStyle = ['#efd39f', '#f3d9a8', '#edae7a', '#edc888', '#f7dca8'][Math.floor(rand() * 5)];
      tc.beginPath();
      tc.roundRect(x + 0.55, y + 0.55, 25.9, 14.9, 2.4);
      tc.fill();
    }
  const stones = g.createPattern(tile, 'repeat');
  stones.setTransform(new DOMMatrix().scale(1 / scale));
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const [color, extra] of [
    ['#609132', 1.2],
    ['#b56843', 0.92],
    ['#ffe2a5', 0.47],
    [stones, 0],
  ]) {
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(-44, 66);
    g.bezierCurveTo(-22, 65, -21, 90, 0, 90);
    g.bezierCurveTo(22, 90, 20, 64, 33, 64);
    g.moveTo(-40, 63);
    g.quadraticCurveTo(-2, 59, 32, 63);
    g.lineWidth = 5.1 + extra;
    g.stroke();
    g.beginPath();
    g.moveTo(0, 51 + depth);
    g.lineTo(0, 51);
    g.lineWidth = 10.4 + extra;
    g.stroke();
    g.beginPath();
    g.moveTo(-28, 96);
    g.lineTo(30, 96);
    g.lineTo(30, 89);
    g.lineWidth = 5.3 + extra;
    g.stroke();
  }
  // Brass sun and coloured stone inlays beneath the first collectible.
  g.translate(0, 90);
  for (const [radius, paint] of [
    [6.5, '#964032'],
    [6.28, '#ffd663'],
    [6.08, '#a24e35'],
    [5.06, '#ffe493'],
    [4.88, '#077c83'],
  ]) {
    g.fillStyle = paint;
    g.beginPath();
    g.arc(0, 0, radius, 0, PI * 2);
    g.fill();
  }
  for (let i = 0; i < 32; i++) {
    g.rotate(PI / 16);
    g.fillStyle = i % 2 ? '#ffc040' : '#ffe6b4';
    g.beginPath();
    g.moveTo(-0.21, 5.55);
    g.lineTo(0, 5.91);
    g.lineTo(0.21, 5.55);
    g.lineTo(0, 5.25);
    g.fill();
    if (i % 2) continue;
    g.fillStyle = '#ffcb48';
    g.beginPath();
    g.moveTo(-0.64, 1.9);
    g.lineTo(0, i % 4 ? 3.5 : 4.65);
    g.lineTo(0.64, 1.9);
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, 2.32, 0, PI * 2);
  g.fill();
  // Soft contact shadows are baked into the paving for phones without dynamic shadows.
  g.setTransform(scale, 0, 0, scale, 47 * scale, -51 * scale);
  function shade(x, z, w, d) {
    g.save();
    g.translate(x, z);
    g.scale(w, d);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#63151976');
    shadow.addColorStop(0.64, '#6928094a');
    shadow.addColorStop(1, '#482b1000');
    g.fillStyle = shadow;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  for (const a of [-1, 1]) {
    for (const z of [77, 99]) shade(7.4 * a, z, 0.75, 0.72);
    for (const z of [69, 84, 108]) shade(6.7 * a, z, 1.35, 3.8);
    for (const x of [11.4, 21.4]) shade(a * x - 0.21, 89.62, 5.62, 3.55);
  }
  shade(27.5, 55.8, 11, 5.45);
  shade(-35, 55.8, 9.3, 5.7);
  const map = new T.CanvasTexture(bed);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const floor = new T.Mesh(new T.PlaneGeometry(94, depth), new T.MeshLambertMaterial({ map }));
  floor.rotation.x = -PI / 2;
  floor.position.z = 51 + depth / 2;
  floor.receiveShadow = true;
  root.add(floor);
}

function nogat(root) {
  const time = { value: 0 };
  const shader = new T.ShaderMaterial({
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time },
    vertexShader: `
    varying vec2 world;
    #include <fog_pars_vertex>
    void main() {
      world=(modelMatrix*vec4(position,1.)).xz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `
    varying vec2 world;
    uniform float time;
    #include <fog_pars_fragment>
    void main(){
      vec2 p=world;
      float w=sin(p.x*.62+sin(p.y*.78+time));
      float a=sin(p.y*4.+time*1.6+w*2.)*cos(p.x*.79-p.y*1.1-time);
      float t=smoothstep(-91.,-48.,p.x)*.58+sin(p.x*.15)*.08;
      vec3 color=mix(vec3(.012,.19,.53),vec3(.01,.67,.68),t+.16*w+.1*a);
      float edge = min(abs(p.y-51.),abs(p.y-32.));
      float line = 1.-smoothstep(.15,.83,edge+.28*w+.2*a);
      color+=vec3(.39,.46,.43)*(smoothstep(.83,1.,a)+line*smoothstep(-46.,-40.,p.x));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(420, 420), shader);
  water.rotation.x = -PI / 2;
  water.position.y = -2.5;
  root.add(water);
  return time;
}

function boat(root, x, z, colour) {
  const boat = group(root, x, -2.5, z);
  const { piece: p, beam, bake } = kit(boat);
  p('oval', oak, 0, 0.49, 0, 5.5, 4, 13.2);
  p('oval', pine, 0, 1.71, 0, 5.2, 1.99, 13.3);
  p('box', pine, 0, 2.44, 0, 3.8, 0.56, 7.4);
  p('log', oak, 0, 7, 0, 0.26, 11);
  p('box', oak, 0, 10.64, 0, 8.5, 0.18, 0.22);
  p('box', colour, 1.57, 12.05, 0, 3.1, 0.95, 0.1);
  for (const s of [-1, 1]) {
    beam(new V(0, 11, 0), new V(0, 2, s * 5.7), 0.062, cream);
    p('box', dark, 2 * s, 2.83, 0, 0.18, 0.37, 7.8);
    for (let i = -1; i <= 1; i++) p('ring', gold, s * 2.52, 1.86, i * 1.6, 0.6, 0.6, 0.6, 0, 0, PI / 2);
  }
  for (let i = 0; i < 11; i++) {
    const u = i / 10;
    p(
      'box',
      i % 2 ? white : colour,
      (u - 0.5) * 8,
      7.84,
      0.85 * sin(PI * u),
      0.85,
      5.43,
      0.2,
      0,
      0,
      (u - 0.5) * 0.72,
    );
  }
  bake();
  return boat;
}

function mill(root, k) {
  const x = -35,
    z = 54.1;
  const p = k.piece;
  p('box', cream, x, 3, z, 11, 6, 5.3);
  p('box', oak, x, 3.22, z, 11.1, 0.31, 5.4);
  for (let j = -2; j <= 2; j++) {
    p('box', oak, x + j * 2.67, 3, z, 0.32, 6.1, 5.59);
    p('box', dark, x + j * 2.45, 7, z, 0.62, 1.4, 0.4);
  }
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) p('box', oak, x + s * 4.02, 4.55, z + 2.72, 0.23, 3.66, 0.25, a * 0.8);
    p('box', scarlet, x, 7.04, z + s * 1.59, 12.2, 0.53, 4.3, 0, s * 0.65);
    p('box', 0x973320, x, 5.67, z + s * 3.23, 12.3, 0.32, 0.38);
  }
  p('box', oak, x, 8.39, z, 12.6, 0.52, 0.62);
  p('box', oak, x - 1, 0.06, z + 3.69, 10.2, 0.26, 2.77);
  p('box', glow(0x24bbed), x - 1, 0.21, z + 3.69, 10.2, 0.07, 2.55);
  p('box', pine, x - 1, 0.24, z + 5.0, 10.2, 0.26, 0.23);
  for (let i = 0; i < 34; i++)
    p('box', glow(0xb1fffa), x - 1 + 4.6 * sin(i * 1.74), 0.26, z + 3.69 + cos(i * 4.6), 0.42, 0.022, 0.09);
  const wheel = group(root, x, 3.05, z + 3.69);
  const w = kit(wheel);
  for (const s of [-1, 1]) w.piece('ring', oak, 0, 0, s * 0.79, 6, 6, 7);
  for (let j = 0; j < 16; j++) {
    const a = (PI * j) / 8;
    w.piece('box', j % 2 ? pine : oak, 3.04 * cos(a), 3.04 * sin(a), 0, 0.72, 0.24, 1.97, a);
    if (j < 8) w.piece('box', pine, 0, 0, 0.4, 0.34, 5.98, 0.54, a);
  }
  w.piece('log', iron, 0, 0, 0.68, 1.3, 1.32, 1.3, 0, PI / 2);
  w.piece('log', gold, 0, 0, 1.41, 0.7, 0.21, 0.7, 0, PI / 2);
  w.bake();
  return wheel;
}

function forge(root, k) {
  const x = 28,
    z = 54,
    p = k.piece;
  p('box', 0xab4535, x, 3.28, z, 13, 6.56, 6);
  p('box', dark, x, 3.1, z + 2.6, 11.9, 6.18, 1);
  for (const s of [-1, 1]) {
    p('box', 0x2d6171, x, 7.84, z + 1.92 * s, 14.65, 0.5, 5.5, 0, s * 0.73);
    p('box', oak, x, 6.16, z + 3.87 * s, 14.75, 0.41, 0.42);
    p('box', oak, x + 6 * s, 3.08, z + 3.6, 0.66, 6.16, 0.65);
    p('box', oak, x + 5 * s, 5.08, z + 3.59, 0.46, 2.95, 0.49, -s * 0.81);
    for (let i = 0; i < 6; i++)
      p('box', i % 2 ? 0xb14321 : 0xca5b33, x - 4 + s * 1.31, 0.45 + i * 0.89, z + 3.27, 0.68, 0.85, 1.55);
  }
  p('box', oak, x, 9.85, z, 14.8, 0.39, 0.45);
  p('box', 0xb44727, x - 4, 9, z, 2.8, 6.6, 2.5);
  p('box', 0xf48e52, x - 4, 12.11, z, 3.58, 0.65, 3.13);
  p('box', 0xca5228, x - 4, 4.27, z + 3.58, 2.64, 2.4, 1.1);
  p('box', glow(0xfe4514), x - 4, 1.37, z + 3.45, 2, 2.65, 0.54);
  // The smith displays crossed swords and a small heater shield over the hearth.
  for (const s of [-1, 1]) {
    const anchor = (d, q = 0) =>
      new V(x - 0.95 + s * (d * 0.62 + q * 0.785), 3.39 + d * 0.785 - q * 0.62, z + 3.5 + s * 0.12);
    k.beam(anchor(-1.16), anchor(1.95), 0.28, 0xd1e4ff, 'box', 0.1);
    k.beam(anchor(-1.16, -0.54), anchor(-1.16, 0.54), 0.15, gold, 'box');
    k.beam(anchor(-1.16), anchor(-2.01), 0.2, oak, 'box');
    const end = anchor(-2.01);
    p('oval', gold, end.x, end.y, end.z, 0.35);
  }
  p('log', gold, x - 0.95, 3.39, z + 3.8, 1.93, 0.19, 1.93, 0, PI / 2);
  p('log', teal, x - 0.95, 3.39, z + 3.94, 1.69, 0.13, 1.69, 0, PI / 2);
  for (const a of [0, PI / 2]) p('box', white, x - 0.95, 3.39, z + 4.02, 1.18, 0.3, 0.08, a);
  const fire = group(root, x - 4, 0.08, z + 3.9);
  const fk = kit(fire);
  for (let i = -2; i <= 2; i++)
    fk.piece(
      'cone',
      glow(i % 2 ? 0xff9832 : 0xffe467),
      i * 0.36,
      0.8,
      0,
      0.75,
      i % 2 ? 2.82 : 2,
      0.8,
      i * 0.21,
    );
  fk.bake();
  // A pivoted hammer strikes a glowing billet on the anvil.
  p('log', oak, x + 2, 0.63, z + 4, 2.09, 1.26);
  p('box', iron, x + 2, 1.57, z + 4, 1.2, 0.74, 0.99);
  p('box', iron, x + 2, 1.99, z + 4, 2.58, 0.56, 1.17);
  p('cone', iron, x + 0.1, 2.03, z + 4, 0.72, 1.5, 0.72, PI / 2);
  p('box', glow(0xff9127), x + 2, 2.34, z + 4, 1.91, 0.16, 0.42);
  p('box', oak, x + 4.4, 1.78, z + 3.52, 0.6, 3.56, 0.64);
  const hammer = group(root, x + 4.4, 3.15, z + 4);
  const hk = kit(hammer);
  hk.piece('box', pine, -1.15, 0, 0, 3.38, 0.26, 0.26);
  hk.piece('box', iron, -2.37, 0, 0, 1.18, 1.43, 0.92);
  hk.piece('box', 0xaec4d2, -2.37, 0, 0, 1.27, 0.56, 0.98);
  hk.bake();
  const sparks = group(root, x + 2, 2.4, z + 4.11);
  const sk = kit(sparks);
  for (let i = 0; i < 15; i++)
    sk.piece(
      'gem',
      glow(i % 2 ? gold : white),
      sin(i * 4.1) * 1.6,
      0.55 + cos(i) * 0.45,
      0.3 + sin(i) * 0.3,
      0.14,
      0.27,
      0.12,
      i,
    );
  sk.bake();
  const smoke = Array.from({ length: 4 }, () => {
    const cloud = group(root);
    const c = kit(cloud);
    c.piece('rock', 0xb7bfbb, 0, 0, 0, 1.26);
    c.piece('rock', 0xe8dfce, 0.45, 0.32, 0, 0.91);
    c.bake();
    return cloud;
  });
  return (t) => {
    smoke.forEach((cloud, i) => {
      const u = (t * 0.36 + i * 0.25) % 1;
      cloud.position.set(x - 4 - u * 4, 12.5 + u * 7, z + 0.5 * sin(u * 6));
      cloud.scale.setScalar(0.05 + sin(PI * u) * 1.36);
    });
    const f = (t * 1.03) % 1;
    hammer.rotation.z = -0.85 * sin(PI * f);
    fire.scale.y = 0.94 + 0.15 * sin(t * 9) + 0.1 * cos(t * 13);
    sparks.visible = f < 0.37;
    sparks.scale.setScalar(f * 3.7);
    sparks.position.y = 2.4 + 1.6 * sin(f * 7);
  };
}

function market(root, x, z, colour, item) {
  const booth = group(root, x, 0, z),
    { piece: p, bake } = kit(booth);
  p('box', oak, 0, 0.79, 0, 6.11, 1.58, 2.4);
  for (let i = -5; i <= 5; i++) {
    p('box', pine, i * 0.53, 0.77, 1.23, 0.48, 1.37, 0.1);
    const c = i % 2 ? colour : white;
    p('box', c, i * 0.62, 4.6, 0, 0.63, 0.18, 4.6, 0, 0.24);
    p('box', c, i * 0.62, 3.83, 2.19, 0.63, 0.54, 0.16);
    p('cone', c, i * 0.62, 3.32, 2.19, 0.67, 0.55, 0.18, PI);
  }
  for (const s of [-1, 1]) {
    p('box', oak, 3 * s, 2.42, -0.8, 0.23, 5.08, 0.24);
    p('box', pine, 3 * s, 2.19, 0.82, 0.22, 4.45, 0.25);
    p('box', pine, s * 1.35, 1.62, 0, 2.56, 0.33, 2.22);
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j < 2; j++) {
        const c = [0xb52421, 0x8db435, 0xffac20, 0x823474][(item + (s > 0 ? 1 : 0)) % 4];
        p('rock', c, 1.35 * s + 0.46 * i, 1.96 + 0.12 * cos(i) * cos(j), 0.51 * j, 0.57);
      }
  }
  p('box', gold, 0, 0.85, 1.33, 1.06, 1.06, 0.15, PI / 4);
  p('box', colour, 0, 0.85, 1.42, 0.74, 0.74, 0.09, PI / 4);
  bake();
  return booth;
}

function standard(k, x, z) {
  const p = k.piece;
  p('log', oak, x, 3.56, z, 0.14, 7.12);
  p('log', iron, x, 0.55, z, 0.5, 1.12);
  p('oval', gold, x, 7.11, z, 0.41);
  p('box', oak, x, 6.69, z, 2.6, 0.15, 0.15);
  for (let j = -6; j <= 6; j++) {
    const length = 2.28 + 0.17 * Math.abs(j);
    p('box', white, x + j * 0.16, 6.57 - length / 2, z + 0.1, 0.162, length, 0.14);
  }
  p('box', iron, x, 5.49, z + 0.19, 0.37, 1.97, 0.05);
  p('box', iron, x, 5.7, z + 0.19, 1.68, 0.37, 0.05);
}

function country(k, rand) {
  const p = k.piece;
  const tree = (x, z, h) => {
    p('log', oak, x, h * 0.3, z, h * 0.081, h * 0.62);
    p('rock', rand() < 0.5 ? 0x2e8652 : 0x5ea13a, x, h * 0.64, z, h * 0.63, h * 0.74, h * 0.57);
    p('rock', rand() < 0.5 ? 0x7db941 : 0x9acf3a, x + 0.44, h * 0.82, z, h * 0.52, h * 0.56, h * 0.54);
  };
  p('box', 0x69ac49, 137, -2.61, 0, 170, 4.5, 364);
  p('box', 0x69ac49, -165, -2.61, 0, 110, 4.5, 364);
  p('box', 0x81b242, -18, -2.61, -152, 210, 4.5, 85);
  for (let i = 0; i < 130; i++) {
    const x = i % 2 ? 68 + rand() * 116 : -121 - rand() * 54,
      z = rand() * 280 - 148;
    p('rock', i % 3 ? 0x539d54 : 0x3e9868, x, -1, z, 20 + rand() * 26, 6 + rand() * 23, 27);
  }
  for (let i = 0; i < 220; i++) {
    const a = rand(),
      b = rand();
    tree(i % 2 ? -111 - a * 10 : 55 + a * 8, b * 280 - 143, 4 + rand() * 12);
    if (i < 65) tree(a * 154 - 89, -113 - b * 32, 7 + rand() * 17);
  }
  for (let j = 0; j < 20; j++) {
    const x = rand() * 280 - 140;
    for (let i = -2; i <= 2; i++)
      p(
        'rock',
        glow(0xf5ffff),
        x + i * 6,
        48 + 6 * sin(j) - 2 * Math.abs(i),
        -156,
        16,
        12 - 2 * Math.abs(i),
        15,
      );
  }
  for (const s of [-1, 1]) {
    if (s > 0) for (let i = 0; i < 5; i++) tree(s * (48 + rand() * 1.8), 80 + i * 6, 5 + rand() * 7);
    for (const z of [69, 84, 108]) {
      const x = 6.7 * s;
      p('log', iron, x, 1.57, z, 0.14, 3.14);
      p('box', iron, x, 3, z, 0.72, 0.24, 0.72);
      p('box', glow(0xffdb68), x, 3.48, z, 0.59, 0.78, 0.59);
      p('cone', iron, x, 4.15, z, 1.18, 0.74, 1.18);
      for (let j = -4; j <= 4; j++) {
        const side = x + 0.32 * s * sin(j * 6);
        p('rock', 0x389041, side, 0.24, z + j * 0.51, 0.98, 0.85, 0.82);
        p('rock', j % 2 ? gold : 0xed4026, side, 0.67, z + j * 0.51, 0.45);
      }
    }
  }
}

// The piers, banks, walls and trim remain outside the playable footprint.
function embankment(k) {
  const p = k.piece;
  p('box', 0x966345, 0, -1.7, 82.5, 94, 3.35, 63);
  p('box', 0x82bd45, 0, -1.82, 144, 94, 3.57, 60);
  // A low timber quay frames the river without blocking the camera.
  for (let i = 0; i < 9; i++) {
    const z = 80 + i * 4.15;
    p('log', oak, -46.8, -0.81, z, 0.55, 4.1);
    p('log', pine, -46.8, 1.15, z, 0.65, 0.25);
    for (const y of [0.3, 0.97]) p('box', pine, -46.8, y, z + 2.03, 0.22, 0.21, 4.22);
  }
  function barrel(x, z, h = 1.6) {
    p('log', pine, x, h / 2, z, 1.18, h);
    for (const f of [0.15, 0.78]) p('log', iron, x, f * h, z, 1.26, 0.19);
    p('log', oak, x, h + 0.035, z, 0.95, 0.08);
  }
  for (const [x, z] of [
    [-43, 56],
    [-44, 56],
    [-45, 56],
    [34, 58.2],
    [32.89, 58.2],
    [33.45, 59.14],
  ])
    barrel(x, z);
  for (const [x, z, y] of [
    [-43, 59, 0.92],
    [-45, 59, 0.92],
    [-44, 59, 2.72],
    [22.6, 58, 0.92],
  ]) {
    p('box', oak, x, y, z, 1.83, 1.83, 1.83);
    for (const s of [-1, 1]) {
      p('box', pine, x + s * 0.71, y, z + 0.9, 0.22, 1.76, 0.14);
      p('box', pine, x, y + s * 0.74, z + 0.92, 1.8, 0.22, 0.14);
      p('box', pine, x, y, z + 0.93, 0.17, 1.87, 0.15, s * 0.78);
      p('box', pine, x, y + 0.93, z, 0.17, 0.15, 1.87, 0, 0, s * 0.78);
    }
  }
  p('box', 0x9b5435, 0, -2.3, 31.72, 100, 4, 0.65);
  p('box', 0xc4532d, 48, 1.34, 81, 3.22, 7.55, 66);
  p('box', 0xe8a369, 48, 4.93, 81, 3.65, 0.53, 66);
  for (let i = 0; i < 22; i++) p('box', 0xb64c2e, 48, 5.92, 49.5 + i * 3, 3.5, 1.7, 1.66);
  for (const s of [-1, 1])
    for (let i = 0; i < 18; i++) {
      p('box', i % 2 ? 0xa8664a : 0xb26b52, s * (6.7 + i * 2.28), 0.41, 51.25, 2.19, 1.06, 0.62);
      p('box', cream, s * (6.7 + i * 2.28), 1, 51.25, 2.24, 0.17, 0.74);
    }
  for (let i = 0; i < 32; i++)
    p('box', i % 3 ? pine : 0xae6335, -42.33, 0.012, 54 + i * 0.75, 7.84, 0.054, 0.71);
  for (let i = 0; i < 26; i++)
    p('box', i % 2 ? pine : 0xae6335, -46.54 - i * 0.59, 0.01, 68, 0.55, 0.28, 5.44);
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const x = -47 - i * 3.47,
        z = 68 + s * 2.6;
      p('log', oak, x, -0.89, z, 0.5, 3.69);
      p('log', cream, x, 0.79, z, 0.58, 0.21);
    }
}

export function malborkLand(root) {
  let seed = 139;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  bailey(root, rand);
  const water = nogat(root);
  const k = kit(root, 80);
  country(k, rand);
  embankment(k);
  for (let i = 0; i < 280; i++) {
    const x = rand() * 86 - 43,
      z = rand() * 55 + 54;
    const ax = Math.abs(x);
    if (ax < 9 || z < 67 || (ax > 26 && ax < 34) || (ax < 26 && z < 99 && z > 72) || (ax > 23 && z < 80))
      continue;
    for (let j = 0; j < 3; j++) {
      const tx = x + sin(j * 3.2 + i) * 0.36,
        tz = z + cos(j * 3.12 + i) * 0.39;
      k.piece('gem', 0x499541, tx, 0.14, tz, 0.32, 0.49, 0.42, sin(i));
      if (j === 0) k.piece('rock', i % 3 ? white : gold, tx, 0.33, tz, 0.33, 0.23, 0.33);
    }
  }
  const boats = [boat(root, -52, 48, teal), boat(root, -69, 0, scarlet), boat(root, -76, -118, teal)];
  const wheel = mill(root, k);
  const strike = forge(root, k);
  k.bake();
  const blocks = [
    { x: -35, z: 55.31, w: 11.2, d: 7.94 },
    { x: 28, z: 55.43, w: 13.6, d: 8.12 },
    { x: -44, z: 57.5, w: 3.85, d: 4.7 },
  ];
  const cutaways = [];
  for (const x of [-7.4, 7.4])
    for (const z of [77, 99]) {
      const node = group(root, x, 0, z);
      const flag = kit(node);
      standard(flag, 0, 0);
      flag.bake();
      cutaways.push({ x, z, node, radius: 1.75, range: 20 });
    }
  for (const s of [-1, 1])
    for (const i of [0, 1]) {
      const x = (11.4 + i * 10) * s,
        z = 90;
      const node = market(root, x, z, i === (s === 1 ? 1 : 0) ? scarlet : teal, i + (s === 1 ? 2 : 0));
      const area = { x, z, w: 6.42, d: 3.34 };
      blocks.push(area);
      cutaways.push({ x, z, node, radius: 4.4, range: 15 });
    }
  return {
    blocks,
    tick(player, time) {
      water.value = time;
      wheel.rotation.z = time * 0.55;
      strike(time);
      for (const [i, boat] of boats.entries()) {
        boat.position.y = -2.56 + sin(time * 1.9 + i) * 0.15;
        boat.rotation.z = cos(time * 0.93 + i) * 0.05;
        boat.rotation.y = sin(time * 0.23 + i) * 0.25;
      }
      boats[1].position.z = sin(time * 0.14) * 44;
      for (const { node, x, z, radius, range } of cutaways) {
        const cut = Math.abs(player.x - x) < radius && player.z < z + 0.25 && player.z > z - range;
        if (node.userData.cut === cut) continue;
        node.userData.cut = cut;
        for (const { material } of node.children) {
          material.transparent = cut;
          material.opacity = cut ? 0.12 : 1;
          material.depthWrite = !cut;
          material.needsUpdate = true;
        }
      }
    },
  };
}
