import * as T from 'three';
import { medalCount } from './sky-route.js';

const { cos, sin, PI } = Math;
const tau = PI * 2;
const up = new T.Vector3(0, 1, 0);

// Cross-section from the turf lip to the tip of a floating crag.
// Each stratum bulges by a different amount along the same winding contour.
function crag(root, { x, y, z, r }, rim, phase, material) {
  const strata = [
    [0.93, 0, 0x88d847],
    [0.997, 0, 0x92dd49],
    [1.035, -0.028, 0x83ce38],
    [1.046, -0.074, 0x58bd47],
    [1.025, -0.112, 0x2e9753],
    [0.958, -0.135, 0x216d51],
    [0.95, -0.14, 0x905552],
    [0.977, -0.18, 0xc17a54],
    [0.941, -0.273, 0xe29d6e],
    [0.898, -0.296, 0xce7e57],
    [0.845, -0.31, 0xb06554],
    [0.87, -0.33, 0xeaab73],
    [0.86, -0.374, 0xffcb88],
    [0.777, -0.429, 0xd99069],
    [0.695, -0.45, 0xa76559],
    [0.692, -0.502, 0xb87763],
    [0.556, -0.634, 0xb47a71],
    [0.42, -0.668, 0x875963],
    [0.393, -0.702, 0xb4827d],
    [0.29, -0.83, 0x836275],
    [0.16, -0.893, 0x695878],
    [0.083, -0.984, 0x845d72],
    [0, -1.01, 0x725877],
  ];
  const positions = [],
    colors = [],
    indices = [],
    segments = 80;
  const color = new T.Color();
  strata.forEach(([radius, depth, tint], k) => {
    for (let i = 0; i < segments; i++) {
      const a = (i * tau) / segments;
      const fluting = sin(8 * a + phase) + 0.55 * cos(13 * a - phase) + 0.6 * sin(5 * a + phase);
      const h = depth * (1 + 0.051 * sin(4 * a + phase) + 0.04 * cos(9 * a) + 0.027 * fluting);
      const d = r * radius * (rim(a) + Math.min(0.075, Math.max(0, -depth - 0.115) * 0.18) * fluting);
      positions.push(x + cos(a) * d + r * depth ** 2 * 0.16 * sin(phase), y + h * r, z + sin(a) * d);
      color.set(tint).multiplyScalar(1 + fluting * (k < 5 ? 0.026 : 0.086));
      colors.push(color.r, color.g, color.b);
      if (!k) continue;
      const p = k * segments + i,
        q = k * segments + ((i + 1) % segments);
      indices.push(p - segments, q - segments, p, p, q - segments, q);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const cliff = new T.Mesh(geo, material);
  cliff.receiveShadow = true;
  root.add(cliff);
}

// Paint in island-local metres so trails line up with the bridge approaches.
function meadow(root, { x, y, z, r }, exits, random) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.translate(256, 256);
  ctx.scale(256 / r, 256 / r);
  const grass = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  const palette =
    x < -11
      ? ['#fff199', '#e2cb51', '#b7c641']
      : x > 11
        ? ['#a0ffd7', '#4bd9a7', '#34bf92']
        : ['#c6ec60', '#90dc43', '#88d847'];
  palette.forEach((color, i) => grass.addColorStop([0, 0.72, 1][i], color));
  ctx.fillStyle = grass;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  function spot(x, z, w, h, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, z, w, h, angle, 0, tau);
    ctx.fill();
  }
  for (let i = 0; i < r * 240; i++) {
    const u = random() * 2 * r - r,
      v = random() * 2 * r - r;
    if (i < 65) spot(u, v, random() * 0.81, 0.38, '#299f3b12', random() * tau);
    else
      spot(
        u,
        v,
        0.018 + random() * 0.06,
        0.018,
        random() < 0.58 ? '#f7ff9870' : '#45ad3d68',
        random() * PI,
      );
  }
  ctx.lineCap = 'round';
  for (const [width, color] of [
    [2.28, '#79bb39'],
    [2.15, '#edbb67'],
    [2, '#ffde8d'],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const a of exits) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cos(a) * r * 1.1, sin(a) * r * 1.1);
      ctx.stroke();
    }
    spot(0, 0, width * 0.66, width * 0.66, color);
  }
  for (const a of exits) {
    ctx.save();
    ctx.rotate(a);
    for (let i = 0; i < r * 27; i++) {
      const u = random() * r,
        v = (random() - 0.5) * 2.12;
      spot(u, v, 0.017 + random() * 0.07, 0.038, random() < 0.5 ? '#ffedb7' : '#f5c377', random() * PI);
      if (i % 4 === 0) {
        spot(
          u,
          Math.sign(v) * (1.08 + random() * 0.17),
          0.04 + random() * 0.085,
          0.054,
          '#ffe091',
          random() * PI,
        );
      }
    }
    for (let u = 1.48; u < r; u += 0.68 + random() * 0.24) {
      const v = random() * 0.48 - 0.24;
      spot(u + 0.045, v, 0.25, 0.39, '#edb971', 0.12);
      spot(u, v, 0.25, 0.39, '#ffedb1', 0.12);
    }
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const turf = new T.Mesh(new T.CircleGeometry(r * 0.976, 80), new T.MeshLambertMaterial({ map }));
  turf.rotation.x = -PI / 2;
  turf.position.set(x, y + 0.003, z);
  turf.receiveShadow = true;
  root.add(turf);
  return (u, v, size) => {
    const shade = ctx.createRadialGradient(u, v, 0, u, v, size);
    shade.addColorStop(0, '#12472787');
    shade.addColorStop(0.6, '#14644144');
    shade.addColorStop(1, '#14644100');
    spot(u, v, size, size, shade);
  };
}

// A single scalloped face keeps even dense flower beds inexpensive.
function blossom() {
  const shape = new T.Shape();
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5,
      b = a + tau / 5;
    if (!i) shape.moveTo(0.4, 0);
    shape.bezierCurveTo(
      1.35 * cos(a + 0.1),
      1.35 * sin(a + 0.1),
      1.35 * cos(b - 0.1),
      1.35 * sin(b - 0.1),
      0.4 * cos(b),
      0.4 * sin(b),
    );
  }
  return new T.ShapeGeometry(shape, 5).rotateX(-0.89);
}

function arrow() {
  const shape = new T.Shape();
  shape.moveTo(-0.62, -0.155);
  for (const [x, y] of [
    [0.13, -0.155],
    [0.13, -0.31],
    [0.6, 0],
    [0.13, 0.31],
    [0.13, 0.155],
    [-0.62, 0.155],
  ])
    shape.lineTo(x, y);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 0.085,
    bevelSize: 0.038,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
}

export function skyIslands(root, islands) {
  let seed = 404;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const stone = new T.MeshLambertMaterial({ vertexColors: true });
  const clay = new T.MeshLambertMaterial();
  // Fade foreground foliage close to the camera without sorting individual leaves.
  clay.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float visibility = smoothstep(1.9, 3.6, length(vViewPosition));
      if (visibility < 1.0 && visibility <= fract(dot(floor(gl_FragCoord.xy), vec2(.75488,.56984)))) discard;`,
    );
  };
  const shapes = {
    round: new T.SphereGeometry(1, 13, 9),
    bead: new T.SphereGeometry(1, 6, 4),
    leaf: new T.OctahedronGeometry(1),
    stem: new T.CylinderGeometry(0.75, 1, 1, 7),
    flower: blossom(),
    arrow: arrow(),
  };
  const transform = new T.Object3D(),
    color = new T.Color(),
    direction = new T.Vector3();
  // Batch nearby islands together so distant groups can be culled on narrow screens.
  const batches = new Map();
  function add(shape, tint, sx, sy, sz) {
    let batch = batches.get(shape);
    if (!batch) batches.set(shape, (batch = []));
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    batch.push([transform.matrix.clone(), tint]);
  }
  function flush(center) {
    const lod = new T.LOD();
    lod.position.set(center.x, center.y, center.z);
    const details = new T.Group();
    details.position.copy(lod.position).negate();
    for (const [key, batch] of batches) {
      const mesh = new T.InstancedMesh(shapes[key], clay, batch.length);
      batch.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      mesh.castShadow = key === 'round' || key === 'stem';
      if (key === 'round' || key === 'arrow' || key === 'stem') root.add(mesh);
      else details.add(mesh);
    }
    // Drop tiny petals, fruit and leaves once the nearest island in a batch is far away.
    lod.addLevel(details, 0);
    lod.addLevel(new T.Group(), 48, 0.1);
    root.add(lod);
    batches.clear();
  }

  islands.forEach((island, index) => {
    const { x, y, z, r } = island;
    const bearing = (other) => Math.atan2(other.z - z, other.x - x);
    const exits = island.paths.map(({ to }) => bearing(islands[to]));
    if (!index) exits.push(PI / 2);
    if (index === medalCount - 1) exits.push(-PI / 2);
    const out = index < medalCount - 1 ? bearing(islands[index + 1]) : 0;
    const phase = random() * tau;
    const rim = (a) => 1 + 0.012 * cos(4 * a + phase) + 0.014 * sin(7 * a - phase) + 0.007 * cos(11 * a);
    crag(root, island, rim, phase, stone);
    const shade = meadow(root, island, exits, random);

    function piece(shape, tint, u, h, v, w, t = w, d = w, roll = 0, yaw = 0, pitch = 0) {
      transform.position.set(x + u, y + h, z + v);
      transform.rotation.set(pitch, yaw, roll);
      add(shape, tint, w, t, d);
    }
    function rod(tint, ax, ay, az, bx, by, bz, width) {
      direction.set(bx - ax, by - ay, bz - az);
      const length = direction.length();
      transform.position.set(x + (ax + bx) / 2, y + (ay + by) / 2, z + (az + bz) / 2);
      transform.quaternion.setFromUnitVectors(up, direction.normalize());
      add('stem', tint, width, length, width);
    }
    function flower(u, h, v, size, tint) {
      piece('flower', tint, u, h, v, size);
      piece('bead', 0xffb120, u, h + size * 0.12, v + size * 0.09, size * 0.33);
    }
    function tree(u, v, s, pink) {
      shade(u, v, s * 1.53);
      const bark = 0x9c5037;
      const side = Math.sign(u);
      rod(bark, u, -0.14, v, u - side * 0.13 * s, 1.3 * s, v, 0.31 * s);
      rod(0xab5e3d, u - side * 0.13 * s, 1.17 * s, v, u + side * 0.37 * s, 2.52 * s, v, 0.245 * s);
      rod(bark, u - side * 0.05 * s, 0.8 * s, v, u - side * 0.8 * s, 1.84 * s, v + 0.12, 0.166 * s);
      rod(0xc87b42, u + side * 0.22 * s, 1.84 * s, v, u + side * 1.18 * s, 2.35 * s, v, 0.16 * s);
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        rod(bark, u, 0.36 * s, v, u + 0.56 * s * cos(a), 0, v + 0.56 * s * sin(a), 0.136 * s);
      }
      const palette = pink
        ? [0xef5b8b, 0xff85ac, 0xffadc8, 0xffccda]
        : [0x1b9960, 0x3ac255, 0x7cdb46, 0xbceb47];
      for (const [dx, dy, dz, w, k] of [
        [0.22, 2.49, -0.27, 1.3, 0],
        [-0.87, 2.02, 0.04, 0.86, 1],
        [1.16, 2.43, 0.04, 0.84, 1],
        [0.02, 2.35, 0.61, 0.8, 1],
        [-0.57, 2.9, -0.08, 0.96, 2],
        [0.44, 3.2, 0.03, 1.02, 2],
        [0.08, 3.67, 0.03, 0.69, 3],
      ]) {
        const cx = u + side * dx * s,
          cy = dy * s,
          cz = v + dz * s;
        piece('round', palette[k], cx, cy, cz, s * w, s * w * 0.86, s * w);
        for (let j = 0; j < 3; j++) {
          const a = 0.43 + j * 1.12 + random() * 0.23;
          const b = 0.77 * random() - 0.36;
          const fx = cx + cos(a) * cos(b) * s * w,
            fy = cy + sin(b) * s * w * 0.86,
            fz = cz + sin(a) * cos(b) * s * w;
          if (pink)
            flower(fx, fy + 0.035 * s, fz + 0.058 * s, 0.165 * s, pick([0xffdfdf, 0xfffaf1, 0xffc7cf]));
          else {
            piece('bead', pick([0xff4633, 0xff9222, 0xff5b13]), fx, fy, fz, 0.155 * s);
            piece(
              'leaf',
              0x1f9154,
              fx + 0.052 * s,
              fy + 0.154 * s,
              fz,
              0.059 * s,
              0.125 * s,
              0.072 * s,
              -0.89,
            );
          }
        }
      }
    }
    // Trees grow away from the routes. Reserve the central sightline as the camera follows the hero.
    const clear = (u, v) =>
      Math.min(
        ...exits.map((a) =>
          u * cos(a) + v * sin(a) > 0 ? Math.abs(v * cos(a) - u * sin(a)) : Math.hypot(u, v),
        ),
      );
    for (const side of [-1, 1]) {
      if (index === 1 || index >= medalCount) break; // Windmill terrace
      if (index && index !== medalCount - 1 && side === (index % 2 ? 1 : -1)) continue;
      for (const angle of [index ? 0.18 : 0.34, 0, 0.49, -0.23, -0.44]) {
        const u = side * r * 0.856 * cos(angle),
          v = -r * 0.856 * sin(angle);
        if (clear(u, v) < 2.57) continue;
        tree(u, v, index ? 0.79 + random() * 0.24 : side < 0 ? 1.13 : 1.04, side < 0 !== !!(index % 3));
        break;
      }
    }
    if (index % 2 === 0 && index < medalCount - 1) {
      const u = cos(out) * (r - 1.42) - sin(out) * 1.78,
        v = sin(out) * (r - 1.42) + cos(out) * 1.78;
      shade(u, v, 0.42);
      rod(0x985230, u, 0, v, u, 1.24, v, 0.105);
      piece('arrow', 0x995137, u, 0.99, v + 0.1, 1, 1, 1, -out, 0, -0.35);
      piece('arrow', 0xffe185, u, 1.035, v + 0.228, 0.79, 0.69, 0.36, -out, 0, -0.35);
      piece('bead', 0xf89336, u, 1.34, v, 0.14);
    }
    const petals = [0xfffdf0, 0xff5569, 0xc389ff, 0xffe343, 0xff8cb0];
    const leaves = [0x239962, 0x33b555, 0x76ce31, 0xb6df31];
    // Loose clusters leave pockets of grass between flowers.
    for (let i = 0; i < r * 5; i++) {
      const a = (i * tau) / Math.ceil(5 * r) + random() * 0.16;
      const d = r - 0.53 - random() * 0.67;
      const u = d * cos(a),
        v = d * sin(a);
      if (clear(u, v) < 1.56) continue;
      shade(u, v, 0.66);
      const tint = pick(petals);
      for (let j = 0; j < 7; j++) {
        const w = 0.16 + random() * 0.24;
        piece(
          'leaf',
          pick(leaves),
          u + random() * 0.69 - 0.33,
          w * 0.56,
          v + random() * 0.48 - 0.24,
          0.11,
          w,
          0.11,
          random() * 1.75 - 0.875,
          random() * PI,
        );
      }
      if (i % 5 === 3) {
        for (let j = 0; j < 2; j++) {
          const s = j ? 0.62 : 1,
            b = u + 0.35 * j,
            c = v + 0.18 * j;
          piece('bead', 0xffefcb, b, 0.19 * s, c, 0.139 * s, 0.247 * s, 0.139 * s);
          piece('round', 0xfa4833, b, 0.406 * s, c, 0.298 * s, 0.21 * s, 0.298 * s);
          for (let m = 0; m < 5; m++)
            piece(
              'bead',
              0xfffad6,
              b + 0.21 * s * cos((m * tau) / 5),
              0.54 * s,
              c + 0.21 * s * sin((m * tau) / 5),
              0.056 * s,
            );
        }
      } else {
        for (let j = 0; j < 4; j++) {
          const b = u + (j - 1.5) * 0.212,
            c = v + random() * 0.55 - 0.28,
            h = 0.275 + random() * 0.29;
          rod(0x298b52, b, 0, c, b, h, c, 0.025);
          flower(b, h, c, 0.117 + 0.058 * random(), j === 2 ? 0xfff9dd : tint);
        }
      }
    }
    for (let i = 0; i < r * 7; i++) {
      const a = random() * tau,
        d = r * 0.5 + random() * r * 0.4;
      const u = d * cos(a),
        v = d * sin(a);
      if (clear(u, v) < 1.18) continue;
      const w = 0.055 + random() * 0.14;
      piece('bead', pick([0xffdfae, 0xffecba, 0xb8be87]), u, 0.025, v, w, 0.59 * w, w * 0.75, 0, a);
    }
    // Drooping leaf garlands drape over the scalloped lip.
    for (let j = 0; j < 12; j++) {
      const steps = 10 + Math.floor(random() * 6);
      const drop = 0.67 + random() * 0.96;
      for (let k = 0; k <= steps; k++) {
        const f = k / steps,
          a = ((j + f) * tau) / 12;
        const h = -0.115 - drop * sin(PI * f);
        const d = r * (rim(a) + 0.045) - 0.122 * h * h;
        const tint = pick(leaves);
        if (clear(d * cos(a), d * sin(a)) < 2.12) continue;
        piece(
          'bead',
          tint,
          d * cos(a),
          h,
          d * sin(a),
          0.166,
          0.275,
          0.146,
          0.56 * (k % 2 ? 1 : -1),
          -a - PI / 2,
        );
      }
      const a = (j * tau) / 12,
        d = r * rim(a);
      if (clear(d * cos(a), d * sin(a)) > 2.12) {
        piece('round', 0x56b839, d * cos(a), -0.08, d * sin(a), 0.57, 0.344, 0.49);
        for (let k = 0; k < 4; k++) {
          const b = a + (k - 1.5) * 0.043;
          flower(d * cos(b), 0.256, d * sin(b), 0.123, k % 2 ? 0xfff5aa : 0xff9ec0);
        }
      }
    }
    if (index % 3 === 2) flush(islands[index - 1]);
    else if (index === islands.length - 1) flush(island);
  });
}
