import * as T from 'three';
import { group, kit, glow, V } from './expedition.js';
import { height, lakes, places } from './swiss-map.js';

const { sin, cos, PI } = Math;
const tau = PI * 2;
const { smoothstep } = T.MathUtils;

// Far scenery is projected at infinity, beyond the playable peaks and the balloon.
function panorama(root, random) {
  const vertices = [],
    colors = [];
  function face(a, b, c, shade) {
    for (const v of [a, b, c]) {
      vertices.push(v.x, v.y, v.z);
      colors.push(shade.r, shade.g, shade.b);
    }
  }
  const sun = new V(0.65, 0.5, 0.5).normalize();
  const normal = new V(),
    edge = new V();
  // Draw back-to-front. Each jagged snow line follows its rocky buttress.
  for (const [height, base, tones] of [
    [46, 7, [0x81b3d5, 0xb7d9ee, 0xc0e2fa, 0xfffcf4]],
    [27, 4, [0x5c97b7, 0x88c3c4, 0xafd6f4, 0xfffbee]],
    [11, -4, [0x5fa6ab, 0x81c6b3, 0x92cec5, 0xace1c4]],
  ]) {
    const palette = tones.map((c) => new T.Color(c));
    const ridge = [];
    let last = base;
    for (let i = 0; i < 42; i++) {
      const high = base + (height - base) * (0.12 + random() * 0.88);
      for (let j = 0; j < 7; j++) {
        const a = (tau * (i + (j + random() * 0.5) / 7)) / 42;
        const u = j / 7;
        const y = last + (high - last) * u + (random() - 0.5) * height * 0.095;
        const foot = 68 + random() * 11,
          snow = 0.47 + random() * 0.3;
        const point = (r, h, offset) => new V(r * sin(a + offset), h, r * cos(a + offset));
        ridge.push([
          point(foot, -150, 0.18 * sin(5 * a)),
          point(foot + 12, y * snow, 0.046 * sin(12 * a)),
          point(100, y, 0.012 * sin(12 * a)),
        ]);
      }
      last = high;
    }
    function facet(a, b, c, snow) {
      normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
      if (normal.dot(a) > 0) normal.negate();
      const light = smoothstep(normal.dot(sun), -0.46, 0.82);
      face(a, b, c, palette[snow].clone().lerp(palette[snow + 1], light));
    }
    for (let i = 0; i < ridge.length; i++) {
      const row = ridge[i],
        next = ridge[(i + 1) % ridge.length];
      for (let j = 0; j < 2; j++) {
        facet(row[j], next[j], row[j + 1], 2 * j);
        facet(next[j], next[j + 1], row[j + 1], 2 * j);
      }
    }
  }
  const rock = new T.BufferGeometry();
  rock.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const sky = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 ray;
    void main() {
      ray=position;
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;
    }`,
      fragmentShader: `
    varying vec3 ray;
    void main() {
      vec3 d=normalize(ray);
      vec3 sky=mix(vec3(.86,.95,1.),vec3(.09,.54,.99),smoothstep(.07,.52,d.y));
      sky=mix(sky,vec3(.043,.23,.74),smoothstep(.5,.99,d.y));
      float dist=length(d-normalize(vec3(-.72,.59,-.76)));
      sky+=vec3(.68,.42,.18)*exp(-9.*dist);
      sky=mix(sky,vec3(1.,.98,.86),1.-smoothstep(.042,.044,dist));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  const mountains = new T.Mesh(
    rock,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      depthWrite: false,
      vertexColors: true,
      vertexShader: `
    varying vec3 tint;
    void main() {
      tint=mix(vec3(.59,.83,.94),color,smoothstep(-.07,.23,normalize(position).y));
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
    }`,
      fragmentShader: `
    varying vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = 10;
  mountains.renderOrder = 11;
  sky.frustumCulled = mountains.frustumCulled = false;
  root.add(sky, mountains);
}

// A narrow moving rim of foam and wind-stretched highlights on the shallows.
function water(root, x, z, rx, rz, y, clock) {
  const mesh = new T.Mesh(
    new T.CircleGeometry(1, 96),
    new T.ShaderMaterial({
      fog: true,
      uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock },
      vertexShader: `
    #include <fog_pars_vertex>
    varying vec3 world;
    varying vec2 uvLake;
    void main() {
      uvLake=position.xy;
      vec4 p=modelMatrix*vec4(position,1.);
      world=p.xyz;
      vec4 mvPosition=viewMatrix*p;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
      fragmentShader: `
    #include <fog_pars_fragment>
    uniform float clock;
    varying vec3 world;
    varying vec2 uvLake;
    void main() {
      vec2 p=world.xz;
      float r=length(uvLake);
      vec3 view=normalize(cameraPosition-world);
      float swell=sin(.7*p.x+p.y+clock);
      float crest=sin(4.5*p.y+.71*p.x+1.3*swell+1.9*clock);
      float chop=sin(6.*p.y-.89*p.x-1.6*clock);
      float ripple=.5*(crest+chop);
      float fresnel=pow(1.-clamp(view.y,0.,1.),3.);
      vec3 water=mix(vec3(.008,.22,.45),vec3(.01,.65,.68),smoothstep(.0,.91,r+.04*swell+.03*ripple));
      water=mix(water,vec3(.48,.91,.76),smoothstep(.85,.99,r+.011*ripple));
      water=mix(water,vec3(.69,.88,1.),fresnel*(.51+.18*swell+.14*ripple));
      water+=vec3(.46,.51,.45)*smoothstep(.935,1.,ripple)*(.65+.35*swell);
      water+=vec3(.39,.28,.18)*smoothstep(.978,.982,r+.005*crest);
      gl_FragColor=vec4(water,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
    }),
  );
  mesh.rotation.x = -PI / 2;
  mesh.scale.set(rx, rz, 1);
  mesh.position.set(x, y, z);
  root.add(mesh);
}

function jet(root, x, y, z) {
  const nozzle = group(root, x, y, z);
  const { piece, bake } = kit(nozzle);
  piece('cone', glow(0xb9f9ff), 0, 6, 0, 0.7, 12, 0.7);
  piece('oval', glow(0xeaffff), 0, 9, 0, 0.48, 6.6, 0.48);
  for (let i = 0; i < 42; i++) {
    const a = 2.4 * i;
    const r = 1 + (i % 7) * 0.23;
    piece('rock', glow(i % 2 ? 0xa2e8ff : 0xfefeff), cos(a) * r, 0.06, sin(a) * r, 0.68, 0.5, 0.68);
  }
  bake();
  const drops = new T.InstancedMesh(
    new T.OctahedronGeometry(0.12),
    new T.MeshBasicMaterial({ color: 0xf3ffff }),
    145,
  );
  drops.boundingSphere = new T.Sphere(new V(0, 7, 0), 9);
  nozzle.add(drops);
  const mat = new T.Matrix4();
  return (time) => {
    const power = 1 + 0.09 * sin(time * 1.6);
    nozzle.scale.y = power;
    nozzle.rotation.y = time * 0.36;
    for (let i = 0; i < drops.count; i++) {
      const u = (i * 0.107 + time * 0.49) % 1,
        a = i * 2.4;
      const r = u * (1.9 + (i % 7) * 0.4);
      mat.makeTranslation(r * cos(a), u * (1 - u) * (49 + sin(i) * 5), r * sin(a));
      drops.setMatrixAt(i, mat);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function regatta(root, x, z, nearTrack) {
  const fleet = group(root, x, 0, z),
    { piece, bake } = kit(fleet);
  const cloth = [],
    colors = [];
  const flags = [0xff5053, 0xffb226, 0x2367cb, 0xfa605b];
  // Short mooring arcs leave space for the rails and their supports.
  const positions =
    x < 0
      ? [
          [-105, 29],
          [-71, -9],
          [-27, 29],
          [-51, 1],
        ]
      : [
          [65, 61],
          [110, 26],
          [122, 49],
          [77, 35],
        ];
  for (let i = 0; i < positions.length; i++) {
    const [px, pz] = positions[i];
    const u = px - x,
      v = pz - z;
    if (nearTrack(px, pz)) continue;
    const bearing = sin(1.46 * i + 0.6) * 0.95;
    const paint = flags[i];
    piece('rock', paint, u, 0.07, v, 3.8, 0.87, 1.42, 0, 0, bearing);
    piece('oval', 0xfff6df, u, 0.34, v, 3.44, 0.32, 1.34, 0, 0, bearing);
    piece('log', 0x604347, u, 2.1, v, 0.068, 3.75, 0.068);
    const sail = (ax, ay, bx, by, cx, cy, tone) => {
      const c = new T.Color(tone);
      for (const [w, h] of [
        [ax, ay],
        [bx, by],
        [cx, cy],
      ]) {
        cloth.push(u + w * cos(bearing), h, v - w * sin(bearing));
        colors.push(c.r, c.g, c.b);
      }
    };
    sail(-0.09, 0.84, -1.69, 0.84, -0.09, 3.78, 0xfffbea);
    sail(0.09, 0.84, 1.41, 0.84, 0.09, 3.27, paint);
    sail(-0.07, 3.7, -0.85, 3.96, -0.07, 4.07, paint);
    sail(-0.09, 0.84, -1.69, 0.84, -1.38, 0.55, paint);
  }
  bake();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(cloth, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  fleet.add(new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })));
  return (time) => {
    fleet.position.y = 0.057 * sin(time * 2.35);
    fleet.rotation.y = 0.074 * sin(time * 0.18);
  };
}

function terrain(root) {
  const mesh = new T.PlaneGeometry(512, 512, 192, 192).rotateX(-PI / 2);
  const pos = mesh.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const valley = new T.Color(0x5ab96b),
    pasture = new T.Color(0xc9e85a);
  const sand = new T.Color(0xffda98),
    granite = new T.Color(0x81a8b1),
    ice = new T.Color(0xe4f6ff);
  const color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z);
    const patch = sin(x * 0.054 + sin(0.12 * z)) + sin(z * 0.075) + 0.46 * sin(x * 0.53 + z * 0.44);
    const edge = smoothstep(Math.max(Math.abs(x), Math.abs(z)), 200, 256);
    const ridges =
      sin(x * 0.105 + z * 0.051) + 0.6 * cos(z * 0.24 + x * 0.14) + 0.23 * sin(x * 0.31 - z * 0.42);
    const y = h + edge * (44 + ridges * 12 + patch * 3);
    pos.setY(i, y - 0.025 - 0.11 * (1 - smoothstep(y, 0, 0.7)));
    color
      .copy(valley)
      .lerp(pasture, 0.5 + 0.18 * patch)
      .lerp(sand, 1 - smoothstep(y, 0.1, 1.15))
      .lerp(granite, smoothstep(y + patch * 1.6, 14, 30))
      .lerp(ice, smoothstep(y + patch * 1.25, 32, 36))
      .multiplyScalar(1 + smoothstep(y, 30, 55) * (0.048 * patch + 0.033 * ridges));
    color.toArray(colors, 3 * i);
  }
  mesh.setAttribute('color', new T.BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  const ground = new T.Mesh(mesh, new T.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  root.add(ground);
}

function meadows(root, random, nearTrack) {
  const keepClear = [
    ...Object.values(places),
    [11, 135],
    [-81, 112],
    [-166, 10],
    [-128, -123],
    [36, 127],
    [173, 65],
    [156, -54],
    [83, -145],
    [160, 42],
    [-154, -15],
    [65, 101],
  ];
  function developed(x, z) {
    return (
      (x > -21 && x < 82 && z < -40) ||
      (Math.abs(x) < 32 && z > 83 && z < 155) ||
      keepClear.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 24 * 24)
    );
  }
  const { piece, bake } = kit(root, 115);
  for (let i = 0; i < 210; i++) {
    const cx = random() * 434 - 217,
      cz = random() * 424 - 212;
    const trees = 4 + random() * 11;
    for (let j = 0; j < trees; j++) {
      const x = cx + random() * 26 - 13,
        z = cz + random() * 26 - 13,
        h = height(x, z);
      if (h < 1.3 || developed(x, z) || nearTrack(x, z)) continue;
      const s = 1.6 + random() * 3.8;
      if (h > 30 && random() < 0.7) {
        piece('rock', 0x7898b4, x, h - 0.18, z, s, s * 0.71, s * 0.89, random() * 0.4);
        if (h > 34) piece('rock', 0xd8f7ff, x, h + s * 0.19, z, 0.91 * s, s * 0.42, s * 0.8);
        continue;
      }
      piece('box', 0x8c5038, x, h + 0.13 * s, z, 0.076 * s, 0.56 * s, 0.076 * s);
      const dark = random() < 0.6;
      piece('cone', dark ? 0x13796c : 0x309255, x, h + 0.44 * s, z, 0.53 * s, 0.59 * s, 0.53 * s);
      piece(
        'cone',
        h > 32 ? 0xe5faff : dark ? 0x2ba079 : 0x76bd4b,
        x,
        h + 0.74 * s,
        z,
        0.42 * s,
        0.61 * s,
        0.42 * s,
      );
    }
  }
  // Rocky coves alternating with sheltered reed beds.
  for (const { x, z, rx, rz } of lakes) {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39;
      const stone = i % 3 === 0;
      for (let j = 0; j < 9; j++) {
        const f = a + random() * 0.14,
          r = 1.006 + random() * 0.04;
        const u = x + r * rx * cos(f),
          v = z + r * rz * sin(f);
        if (nearTrack(u, v) || developed(u, v)) continue;
        const h = height(u, v),
          s = 0.4 + random();
        if (stone)
          piece('rock', j % 3 ? 0x899aa0 : 0xc2b0a1, u, h + 0.1, v, s * 1.55, s, s * 1.4, random());
        else {
          piece('gem', 0x719643, u, h + s * 0.36, v, 0.14, s, 0.12);
          piece('gem', 0xc17034, u, h + s * 0.79, v, 0.19, 0.38, 0.16);
        }
      }
    }
  }
  const petals = [0xfff8d2, 0xfb718b, 0xffbb29, 0x936bde];
  for (let i = 0; i < 900; i++) {
    const x = random() * 400 - 200,
      z = random() * 270 - 80,
      h = height(x, z);
    if (h < 1 || h > 15 || developed(x, z) || nearTrack(x, z)) continue;
    const tint = petals[i % 4];
    for (let j = 0; j < 5; j++) {
      const u = x + random() * 4,
        v = z + random() * 2;
      const y = height(u, v),
        s = 0.16 + random() * 0.14;
      piece('gem', 0x499849, u, y + s * 0.44, v, s * 0.6, s * 1.35, s * 0.6);
      piece('gem', j === 3 ? 0xfff7ca : tint, u, y + s, v, s, s * 0.84, s);
    }
  }
  bake();
}

export function swissLand(root, nearTrack) {
  let seed = 58541;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  panorama(root, random);
  terrain(root);
  meadows(root, random, nearTrack);
  const clock = { value: 0 },
    animated = [];
  for (const { x, z, rx, rz } of lakes) {
    water(root, x, z, rx, rz, 0.023, clock);
    animated.push(regatta(root, x, z, nearTrack));
  }
  animated.push(jet(root, -86, 0, 29));
  const clouds = group(root),
    { piece, bake } = kit(clouds);
  for (let i = 0; i < 39; i++) {
    const x = random() * 490 - 245,
      z = random() * 470 - 235,
      y = 108 + random() * 42;
    for (let j = -2; j < 3; j++) {
      const h = 12 - Math.abs(j) * 3;
      piece(
        'oval',
        glow(j > 0 ? 0xf9fcff : 0xe9f8ff),
        x + j * 7,
        y + h * 0.32,
        z + random() * 6,
        19,
        h,
        13,
      );
    }
  }
  bake();
  return {
    tick(p, time) {
      clouds.position.x = sin(time * 0.023) * 17;
      clock.value = time;
      for (const animate of animated) animate(time);
    },
  };
}
