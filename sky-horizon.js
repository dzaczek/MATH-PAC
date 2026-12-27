import * as T from 'three';

const TAU = Math.PI * 2;

function sky(root) {
  // Keep the sun at infinity even when the camera travels the full length of the course.
  const dome = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
        gl_Position = p.xyww;
      }`,
      fragmentShader: `
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        vec3 sky = mix(vec3(1.,.61,.39), vec3(.24,.86,.98), smoothstep(-.085,.06,d.y));
        sky = mix(sky, vec3(.015,.51,.94), smoothstep(.015,.18,d.y));
        sky = mix(sky, vec3(.026,.16,.68), smoothstep(.16,.88,d.y));
        sky = mix(sky, vec3(.37,.63,.95), smoothstep(.07,.31,-d.y));
        float r = distance(d, normalize(vec3(.244,.063,-1.)));
        sky += vec3(.69,.26,.025) * exp(-24.*r*r);
        sky += vec3(.46,.19,.04) * exp(-260.*r*r);
        sky = mix(sky, vec3(1.,.98,.67), 1.-smoothstep(.043,.046,r));
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 20;
  root.add(dome);
}

function cloudSea(root) {
  let seed = 392;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geometry = new T.SphereGeometry(1, 11, 7);
  const normals = geometry.attributes.normal;
  const shades = [];
  for (let i = 0; i < normals.count; i++) {
    const light = normals.getY(i) * 0.8 + normals.getX(i) * 0.3 - normals.getZ(i) * 0.25;
    const c = new T.Color(0x93b7ec).lerp(new T.Color(0xfff9f4), T.MathUtils.smoothstep(light, -0.43, 0.73));
    shades.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const banks = [];
  function bank(x, y, z, s) {
    banks.push([x, y, z, 6 * s, 1.35 * s, 3.9 * s]);
    for (let i = -1; i <= 1; i++) {
      const r = (2 + rand() * 1.35) * s;
      banks.push([
        x + i * 3 * s,
        y + s * (1.15 - 0.8 * Math.abs(i)),
        z + rand() * s,
        r * 1.13,
        r * 0.84,
        r,
      ]);
    }
  }
  for (let z = 12; z > -163; z -= 13) {
    for (let x = -62; x < 62; x += 16) {
      bank(x + rand() * 9, -16 + rand() * 3.8, z + rand() * 7, 1.37 + rand() * 0.84);
    }
  }
  // Wisps above the cloud deck, beyond either side of the path.
  for (let i = 0; i < 22; i++) {
    bank((i % 2 ? 1 : -1) * (39 + rand() * 35), -5 + rand() * 14, 14 - rand() * 116, 0.64 + rand() * 1.08);
  }
  const clouds = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true }),
    banks.length,
  );
  const m = new T.Matrix4();
  banks.forEach(([x, y, z, w, h, d], i) =>
    clouds.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z)),
  );
  root.add(clouds);
  return clouds;
}

function castle(add) {
  const cream = 0xfff1cc,
    gold = 0xffb52b,
    blue = 0x384ac7;
  const x = -27,
    z = -60,
    y = 1.15;
  add('rock', 0x766aa9, x, y - 3.1, z, 8.6, 5.3, 6.6);
  add('ball', 0x46c990, x, y - 0.75, z, 9.1, 1.56, 7.3);
  for (let i = 0; i < 17; i++) {
    const a = (i * TAU) / 17;
    const px = x + Math.sin(a) * 7,
      pz = z + Math.cos(a) * 5.5;
    add('rock', i % 2 ? 0x897fb2 : 0x9686bf, px, y - 2.1, pz, 1.7, 2.1 + (i % 3), 1.8);
    add('ball', i % 2 ? 0x4ab998 : 0x8fe17a, px, y - 0.25, pz, 2, 1.13, 1.9);
    if (i % 3) add('cone', i % 2 ? 0x068684 : 0x16b489, px, y + 1.5, pz, 0.81, 2.1 + (i % 4) * 0.53, 0.81);
  }
  add('box', cream, x, y + 2.55, z + 1, 9.3, 5, 4.1);
  add('box', gold, x, y + 5.1, z + 1, 9.7, 0.32, 4.4);
  for (let i = -5; i <= 5; i++) add('box', cream, x + i * 0.85, y + 5.52, z + 2.8, 0.56, 0.58, 0.7);
  add('box', blue, x, y + 1.67, z + 3.1, 1.8, 2.3, 0.24);
  add('ball', blue, x, y + 2.8, z + 3.1, 0.9, 0.9, 0.12);
  function tower(dx, dz, h, r, roof, flag) {
    const px = x + dx,
      pz = z + dz,
      top = y + h;
    add('drum', cream, px, y + h / 2, pz, r, h, r);
    add('drum', gold, px, top - 0.69, pz, 1.1 * r, 0.28, 1.1 * r);
    add('drum', 0xfffaeb, px, top - 0.31, pz, 1.22 * r, 0.53, 1.22 * r);
    add('cone', roof, px, top + 1.33 * r, pz, 1.48 * r, 2.8 * r, 1.48 * r);
    add('drum', gold, px, top + 0.02, pz, 1.46 * r, 0.17, 1.46 * r);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      add('ball', 0x2d437f, px + Math.sin(a) * r, top - 1.98, pz + Math.cos(a) * r, 0.22, 0.71, 0.22);
    }
    const tip = top + 2.73 * r;
    add('ball', gold, px, tip, pz, 0.23, 0.27, 0.23);
    if (flag) {
      add('drum', gold, px, tip + 0.73, pz, 0.059, 1.54, 0.059);
      add('flag', 0xff215c, px, tip + 1.03, pz, 1.95, 0.94, 1);
    }
  }
  tower(0, -1.5, 8.35, 1.88, blue, true);
  tower(-3.25, -1, 7.2, 1.21, 0x7142bf, true);
  tower(3.43, -1, 6.45, 1.32, blue, true);
  tower(-5.4, 1.95, 4.75, 1.1, blue, false);
  tower(5.4, 1.95, 4.9, 1.08, 0x7142bf, false);
  for (const s of [-1, 1]) tower(2.58 * s, 3.2, 4.18, 0.79, 0xe34476, false);
}

// Each gore bulges between seams, with a matching golden collar at the throat.
function fabric(parity) {
  const profile = [
    [0.38, -2.36],
    [0.56, -2],
    [1.24, -1.36],
    [1.74, -0.65],
    [1.95, 0.05],
    [1.88, 0.76],
    [1.54, 1.38],
    [0.94, 1.8],
    [0.44, 1.95],
    [0, 2],
  ];
  const points = [],
    indices = [];
  for (let panel = parity; panel < 12; panel += 2) {
    const base = points.length / 3;
    profile.forEach(([radius, y], row) => {
      for (let j = 0; j <= 4; j++) {
        const a = ((panel + j / 4) * TAU) / 12;
        const r = radius * (1 + 0.041 * Math.sin((j * Math.PI) / 4));
        points.push(r * Math.sin(a), y, r * Math.cos(a));
        if (row && j) {
          const k = base + 5 * row + j;
          indices.push(k - 6, k - 5, k, k - 6, k, k - 1);
        }
      }
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function balloon(add, paint, accent) {
  add('silk', paint, 0, 0, 0, 1, 1, 1);
  add('stripe', accent, 0, 0, 0, 1, 1, 1);
  add('drum', 0xffb126, 0, -2.33, 0, 0.49, 0.19, 0.49);
  add('drum', 0x853c34, 0, -2.48, 0, 0.4, 0.14, 0.4);
  add('drum', 0xffb126, 0, 1.97, 0, 0.44, 0.12, 0.44);
  add('ball', 0xffdf46, 0, 2.09, 0, 0.16, 0.16, 0.16);
  add('drum', 0xac522f, 0, -3.91, 0, 0.57, 0.72, 0.57);
  add('drum', 0xf68b32, 0, -3.88, 0, 0.58, 0.41, 0.58);
  add('drum', 0xffcb53, 0, -3.57, 0, 0.65, 0.15, 0.65);
  add('ball', 0xff8920, 0, -2.68, 0, 0.15, 0.32, 0.15);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const x = Math.sin(a) * 0.51,
      z = Math.cos(a) * 0.51;
    add('drum', 0x673431, x, -2.91, z, 0.029, 1.68, 0.029);
    add('ball', 0xffdf8d, x, -3.88, z, 0.14, 0.21, 0.14);
  }
}

function flock(root) {
  // The wings pivot independently about the bird's body.
  const wing = new T.BufferGeometry();
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0.1, 0.32, 0.19, 0, 0.64, 0.08, -0.09, 0.33, 0.085, -0.16, 0, -0.076, -0.12],
      3,
    ),
  );
  wing.setIndex([0, 1, 3, 0, 3, 4, 1, 2, 3]);
  const count = 15;
  const birds = new T.InstancedMesh(
    wing,
    new T.MeshBasicMaterial({ color: 0x34557f, side: T.DoubleSide }),
    count * 2,
  );
  birds.frustumCulled = false;
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(birds);
  const pivot = new T.Object3D();
  return (time) => {
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 5),
        j = i % 5,
        offset = Math.ceil(j / 2);
      const a = time * 0.115 + row * 2.35 + 0.56;
      const x = Math.sin(a) * 16 + (j % 2 ? 1 : -1) * offset * 1.95;
      const z = -25 - row * 37 + Math.cos(a) * 7 - offset * 1.5;
      const y = 6.9 + row * 4 + 0.52 * Math.sin(i + time * 0.78) + offset * 0.36;
      pivot.position.set(x, y, z);
      const flap = 0.46 * Math.sin(time * 5.7 + i * 2.06);
      for (let side = 0; side < 2; side++) {
        pivot.rotation.set(0, side * Math.PI + 0.48 * Math.cos(a), flap);
        pivot.updateMatrix();
        birds.setMatrixAt(i * 2 + side, pivot.matrix);
      }
    }
    birds.instanceMatrix.needsUpdate = true;
  };
}

export function horizon(root) {
  sky(root);
  const clouds = cloudSea(root);
  const fly = flock(root);
  const flag = new T.PlaneGeometry(1, 1, 8, 1).translate(0.5, 0, 0);
  const cloth = flag.attributes.position;
  cloth.setUsage(T.DynamicDrawUsage);
  const models = {
    flag,
    box: new T.BoxGeometry(),
    drum: new T.CylinderGeometry(1, 1, 1, 12),
    rock: new T.DodecahedronGeometry(1),
    ball: new T.SphereGeometry(1, 8, 5),
    cone: new T.ConeGeometry(1, 1, 12),
    silk: fabric(0),
    stripe: fabric(1),
  };
  const batches = new Map();
  function parts(parent) {
    return (shape, color, x, y, z, w, h, d) => {
      if (!batches.has(shape)) batches.set(shape, []);
      const matrix = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
      batches.get(shape).push({ color, matrix, parent });
    };
  }
  castle(parts());
  const fleet = [
    [-20.14, 6.46, -14, 0.98, 0xff284f, 0xffefa9],
    [10.55, 7.72, -13, 1.09, 0x7143ee, 0x45f4dc],
    [22, 3.9, -42, 0.86, 0xff7d1b, 0xffeb78],
    [27, 11.6, -59, 1.13, 0xfc2960, 0xffeda4],
    [-20, 13.6, -85, 1.27, 0x287eff, 0xfff7cb],
    [18, 8.5, -107, 1.08, 0xf03c96, 0xffde47],
    [-18, 9.7, -126, 0.93, 0xff682d, 0xfff4b4],
  ].map(([x, y, z, scale, paint, accent]) => {
    const anchor = new T.Object3D();
    anchor.scale.setScalar(scale);
    balloon(parts(anchor), paint, accent);
    return { anchor, x, y, z };
  });

  // One draw per geometry, including all of the moving baskets and their rigging.
  const material = new T.MeshLambertMaterial();
  const movers = [];
  for (const [shape, items] of batches) {
    const mesh = new T.InstancedMesh(
      models[shape],
      shape === 'flag' ? new T.MeshBasicMaterial({ side: T.DoubleSide }) : material,
      items.length,
    );
    items.forEach(({ color, matrix }, i) => {
      mesh.setColorAt(i, new T.Color(color));
      mesh.setMatrixAt(i, matrix);
    });
    if (items.some((item) => item.parent)) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      movers.push({ mesh, items });
    }
    root.add(mesh);
  }

  let time = 0;
  const m = new T.Matrix4();
  function tick(dt) {
    time += dt;
    fly(time);
    for (let i = 0; i < cloth.count; i++) {
      const u = cloth.getX(i);
      const wave = u * 7 - time * 4;
      cloth.setY(i, (i < cloth.count / 2 ? 0.5 : -0.5) * (1 - u) + u * 0.14 * Math.sin(wave));
      cloth.setZ(i, 0.32 * u * Math.cos(wave));
    }
    cloth.needsUpdate = true;
    clouds.position.x = 2.5 * Math.sin(time * 0.057);
    fleet.forEach(({ anchor, x, y, z }, i) => {
      const phase = time * 0.46 + i * 2;
      anchor.position.set(x + 0.52 * Math.sin(phase * 0.69), y + 0.51 * Math.sin(phase), z);
      anchor.rotation.set(0, phase * 0.24, 0.039 * Math.sin(phase * 0.79));
      anchor.updateMatrix();
    });
    for (const { mesh, items } of movers) {
      items.forEach(({ parent, matrix }, i) => {
        if (parent) mesh.setMatrixAt(i, m.multiplyMatrices(parent.matrix, matrix));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  tick(0);
  return tick;
}
