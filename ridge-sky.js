import * as T from 'three';

const TAU = Math.PI * 2;
const { sin, cos } = Math;
const { smoothstep } = T.MathUtils;

// Celestial features live at infinity, so a moving gondola never catches the sky.
function polarSky(root, clock) {
  const sky = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      uniforms: { seconds: clock },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 ray;
        void main(){
          ray = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix)*ray, 1.);
          gl_Position = clip.xyww;
        }`,
      fragmentShader: `
        uniform float seconds;
        varying vec3 ray;
        float randomAt(vec2 p){
          vec3 q = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y)*q.z);
        }

        // Two irregular luminous curtains with slow folds and fine vertical rays.
        vec3 aurora(float angle, float height, float phase){
          float t = seconds*.16+phase;
          float fold = angle+.064*sin(7.*angle+t)+.021*sin(14.*angle-1.6*t);
          float base = .159 + .049*sin(4.*fold-t) + .032*sin(9.*fold+t) + .014*sin(21.*fold+t);
          float v = height-base;
          float streak = .72+.13*cos(270.*fold+t)+.08*cos(873.*fold-3.*t);
          float width = .088+.029*sin(32.*fold-t)+.015*sin(17.*fold+2.*t);
          float ribbon = smoothstep(-.008,.009,v)*exp(-max(v,0.)/width);
          float halo = exp(-24.*abs(v));
          vec3 mint = mix(vec3(.014,.99,.31),vec3(.011,.78,.9),.5+.5*sin(7.*fold+t));
          vec3 tint = mix(mint,vec3(.34,.055,.59),smoothstep(.004,.14,v));
          return (tint*ribbon*streak+mint*.19*halo)*(.76+.24*cos(5.*angle+t));
        }

        float wisp(float angle, float height, float level){
          float band = .089 + .024*level + .009*sin(3.*angle+level);
          float mass = max(0.,.26+.5*sin(9.*angle+level*3.)+.24*sin(19.*angle+level)+.12*sin(49.*angle));
          float edge = height-band;
          return smoothstep(-.004,.003,edge)*(1.-smoothstep(.0,.015*mass+.003,edge))*mass;
        }

        void main(){
          vec3 d = normalize(ray);
          float angle = atan(d.x,-d.z);
          vec3 color = mix(vec3(.97,.49,.35), vec3(.29,.176,.52), smoothstep(.005,.108,d.y));
          color = mix(color, vec3(.021,.055,.245), smoothstep(.052,.198,d.y));
          color = mix(color, vec3(.005,.014,.096), smoothstep(.16,.57,d.y));
          vec2 cell = vec2(angle/6.283185*610., d.y*99.);
          float seed = randomAt(floor(cell));
          vec2 star = fract(cell)-vec2(.18+.64*seed,.2+.6*fract(seed*7.));
          float twinkle = .7+.3*sin(1.6*seconds+115.*seed);
          float light = (1.-smoothstep(.006,.108,length(star)))*step(.86,seed);
          color += vec3(.75,.95,1.)*light*twinkle*smoothstep(.03,.24,d.y);
          color += aurora(angle,d.y,0.)*.83 + aurora(angle+.57,d.y-.072,8.)*.43;
          float r = distance(d, normalize(vec3(-.25,.126,-1.)));
          color += vec3(.73,.18,.018)*exp(-54.*r*r);
          color += vec3(.9,.53,.19)*exp(-190.*r*r);
          color = mix(color,vec3(1.,.98,.81),1.-smoothstep(.047,.048,r));
          float a = angle-.007*seconds;
          float cloud = wisp(a,d.y,0.)+wisp(a,d.y,1.)+wisp(a+.4,d.y,1.43);
          color = mix(color, vec3(1.,.765,.785),.48*cloud);
          gl_FragColor = vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = 20;
  sky.frustumCulled = false;
  root.add(sky);
}

// Build a continuous ring of rugged peaks. Every cross-section shares the same
// irregular snow line on both faces, so the caps stay attached from any angle.
function ranges(root, random) {
  const positions = [],
    shades = [];
  const light = new T.Vector3(-1, 0.32, 0.44).normalize();
  const normal = new T.Vector3(),
    edge = new T.Vector3(),
    tone = new T.Color();
  function face(a, b, c, palette) {
    normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
    if (normal.y < 0) normal.negate();
    const lit = smoothstep(normal.dot(light), -0.09, 0.52);
    tone
      .copy(palette[0])
      .lerp(palette[1], lit)
      .multiplyScalar(0.92 + 0.16 * random());
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      shades.push(tone.r, tone.g, tone.b);
    }
  }
  for (const [range, count, heights, pal] of [
    [190, 39, [29, 52], [0x807cc8, 0xbd91cf, 0xcac1f3, 0xffd5cd]],
    [142, 30, [14, 41], [0x4d64af, 0x897cc9, 0x9eb7ed, 0xffe6de]],
    [108, 34, [5, 23], [0x25457f, 0x4974ad, 0x719fcd, 0xbfe5ff]],
  ]) {
    const colors = pal.map((c) => new T.Color(c));
    const rock = colors.slice(0, 2),
      snow = colors.slice(2);
    const peaks = Array.from({ length: count }, () => heights[0] + (heights[1] - heights[0]) * random());
    const profiles = [];
    for (let i = 0; i < count * 8; i++) {
      const a = (TAU * (i + 0.22 * random())) / (count * 8);
      const side = (i % 8) / 8,
        idx = Math.floor(i / 8);
      const cut = 1 - (0.55 + 0.18 * sin(3.1 * idx)) * (1 - Math.abs(2 * side - 1));
      const summit = T.MathUtils.lerp(peaks[idx], peaks[(idx + 1) % count], side) * cut + random() * 2;
      const window = Math.abs(a - (TAU - 0.32));
      const h = summit * (0.5 + 0.5 * smoothstep(window, 0.05, 0.33));
      const ridge = range + random() * 11 + 6 * sin(8 * a);
      const cap = 0.45 + 0.32 * random();
      const p = (s, y, drift) => new T.Vector3(s * sin(a + drift), y, -s * cos(a + drift));
      const x = random() - 0.5;
      profiles.push([
        p(range - 22 + 9 * random(), -9, 0.015 * x),
        p(ridge - 13 - random() * 6, 0.29 * h, 0.018 * x),
        p(ridge - 6 - random() * 7, cap * h, 0.011 * x),
        p(ridge, h, 0),
        p(ridge + 18, 0, 0),
      ]);
    }
    profiles.forEach((prev, i) => {
      const next = profiles[(i + 1) % profiles.length];
      for (let j = 0; j < 4; j++) {
        const color = j >= 2 ? snow : rock;
        face(prev[j], next[j], prev[j + 1], color);
        face(next[j], next[j + 1], prev[j + 1], color);
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  root.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })),
  );
}

function lake(root, clock, random) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(330, 330),
    new T.ShaderMaterial({
      uniforms: { seconds: clock },
      vertexShader: `
      varying vec3 world;
      void main(){
        world = (modelMatrix*vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
      fragmentShader: `
      varying vec3 world;
      uniform float seconds;
      void main(){
        vec3 d = normalize(world-cameraPosition);
        vec2 p = world.xz;
        float wave = .51*sin(2.4*p.y+sin(.65*p.x)+.76*seconds)
                     + .33*sin(3.4*p.y-.74*p.x-seconds)+.16*sin(p.x*1.14+p.y+seconds*.6);
        float glint = smoothstep(.79,.98,wave);
        vec3 c = mix(vec3(.012,.33,.51),vec3(.012,.089,.235), smoothstep(.05,.42,-d.y));
        c += vec3(.007,.033,.036)*wave;
        c += vec3(.17,.43,.45)*glint;
        float r = distance(d.xz,normalize(vec2(-.25,-1.)));
        c += vec3(.95,.35,.17)*exp(-52.*r*r)*(.3+.23*wave+.68*glint);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  plane.position.y = -5;
  plane.rotation.x = -Math.PI / 2;
  root.add(plane);
  const floes = new T.InstancedMesh(
    new T.CylinderGeometry(0.9, 1, 1, 7),
    new T.MeshBasicMaterial({ fog: false }),
    460,
  );
  const m = new T.Matrix4(),
    scale = new T.Vector3(),
    tint = new T.Color();
  for (let i = 0; i < floes.count / 2; i++) {
    const a = TAU * random();
    const r = 73 + random() * 19;
    const x = 1.09 * r * sin(a),
      z = r * cos(a);
    const radius = 0.55 + random() ** 3 * 5.2;
    const h = 0.24 + random() ** 4 * radius;
    const spin = random() * TAU;
    for (let j = 0; j < 2; j++) {
      const top = j === 1;
      m.makeRotationY(spin).scale(scale.set(radius, top ? 0.32 : h + 1, radius * 0.72));
      m.setPosition(x, -5 + (top ? h : h * 0.5 - 0.5), z);
      floes.setMatrixAt(i * 2 + j, m);
      floes.setColorAt(i * 2 + j, tint.set(top ? 0xd4faff : 0x429fd0));
    }
  }
  root.add(floes);
}

function snow(root, clock, random) {
  const vertices = [];
  for (let i = 0; i < 1550; i++) vertices.push(random(), random(), random());
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const snow = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { seconds: clock },
      vertexShader: `
      uniform float seconds;
      varying float opacity;
      void main(){
        vec3 p=position*48.;
        p.x+=.57*seconds + .8*sin(.89*seconds+p.y);
        p.z+=.5*cos(p.x*.7+seconds*.5);
        p.y-=seconds*(.8+position.x*1.1);
        p=mod(p-cameraPosition,48.)-24.;
        float dist=length(p);
        opacity=smoothstep(1.5,6.,dist)*(1.-smoothstep(15.,24.,dist))*.8;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
        gl_PointSize=clamp((24.+position.z*25.)/max(1.,dist),1.,6.);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){
        float a=1.-smoothstep(.22,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.9,.99,1.,a*opacity);
        #include <colorspace_fragment>
      }`,
    }),
  );
  snow.frustumCulled = false;
  root.add(snow);
}

export function ridgeSky(scene, group) {
  let seed = 15371;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clock = { value: 0 };
  polarSky(group, clock);
  ranges(group, random);
  lake(group, clock, random);
  snow(group, clock, random);
  return (time, p) => {
    clock.value = time;
  };
}
