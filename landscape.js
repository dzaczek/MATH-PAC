import * as T from 'three';

// A broad flat top and bevelled corners keep the silhouette close to the walkable area.
export function ledge() {
  const shape = new T.Shape();
  shape.moveTo(-0.38, -0.48);
  shape.lineTo(0.38, -0.48);
  shape.quadraticCurveTo(0.48, -0.48, 0.48, -0.36);
  shape.lineTo(0.48, 0.36);
  shape.quadraticCurveTo(0.48, 0.48, 0.36, 0.48);
  shape.lineTo(-0.36, 0.48);
  shape.quadraticCurveTo(-0.48, 0.48, -0.48, 0.36);
  shape.lineTo(-0.48, -0.36);
  shape.quadraticCurveTo(-0.48, -0.48, -0.38, -0.48);
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.68,
    bevelThickness: 0.16,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 3,
  });
  g.rotateX(-Math.PI / 2);
  g.center();
  return g;
}

// Cut a feathered, dithered sightline through foreground scenery without sorting transparent instances.
export function terrainMaterial(hero, clock, shape) {
  const mat = new T.MeshStandardMaterial({ flatShading: true });
  mat.customProgramCacheKey = () => shape;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.hero = { value: hero };
    shader.uniforms.seconds = clock;
    shader.vertexShader =
      'varying vec3 terrainPoint; uniform float seconds;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 terrain=instanceMatrix*vec4(transformed,1.);
      ${shape === 'flag' ? 'transformed.z+=1.3*(position.x+.5)*sin(position.x*5.-seconds*4.);' : ''}
      ${shape === 'leaf' ? 'transformed.x+=.028*sin(seconds*1.7+terrain.z+terrain.y*.45);' : ''}
      terrainPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      );
    shader.fragmentShader =
      'varying vec3 terrainPoint; uniform vec3 hero; uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 ray=normalize(cameraPosition-hero);
      vec3 rel=terrainPoint-hero;
      float along=dot(ray,rel);
      float sideDist=length(rel-ray*along);
      if(along>.45 && terrainPoint.y>hero.y-.5 && sideDist<2.1){
        float cut=smoothstep(.78,2.1,sideDist);
        if(fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)))>cut)discard;
      }
      ${
        shape === 'cap'
          ? `
        vec2 cell=floor(terrainPoint.xz*4.);
        float hue=fract(sin(dot(mod(cell,100.),vec2(12.1,43.7)))*782.3);
        diffuseColor.rgb*=.94+.11*hue+.045*sin(terrainPoint.x*2.+terrainPoint.z+seconds);
      `
          : ''
      }
    `,
      );
  };
  return mat;
}

export function sea(group, theme) {
  const lava = theme === 7;
  const color = [
    0x159dc4, 0x286f54, 0x287ba6, 0x167591, 0x589ad9, 0x161345, 0x138ad1, 0xf74312, 0xba63bb, 0x46458d,
    0x368b5f,
  ][theme];
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: { clock, base: { value: new T.Color(color) }, horizon: { value: new T.Color(color) } },
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float clock;uniform vec3 base;uniform vec3 horizon;
      void main(){
        vec2 uv=p.xz*vec2(.8,2.);
        float wave=sin(uv.y+sin(uv.x+clock)*.8+clock*1.4)+sin(uv.x*.7+uv.y*.6-clock);
        vec3 sight=normalize(cameraPosition-p);
        float glint=pow(max(0.,dot(reflect(-sight,normalize(vec3(.08*cos(uv.x+clock),1.,.15*wave))),normalize(vec3(-.25,1.,-.7)))),26.);
        vec3 color=base*(.9+.11*wave);
        ${lava ? 'color+=vec3(1.,.54,.02)*(1.-smoothstep(.05,.35,abs(wave)));' : theme === 5 ? 'color+=vec3(.7,.82,1.)*step(1.997,wave);' : 'color+=vec3(.17,.36,.48)*smoothstep(1.84,2.,wave)+.09*glint;'}
        gl_FragColor=vec4(mix(color,horizon,smoothstep(64.,98.,distance(cameraPosition,p))),1.);
        #include <colorspace_fragment>
      }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(1100, 1100), mat);
  plane.onBeforeRender = (_, scene) => mat.uniforms.horizon.value.copy(scene.background);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -9.85;
  group.add(plane);
  return (t) => (clock.value = t);
}

export function wildlife(group, world) {
  const { nodes, theme } = world;
  const ticks = [];
  const shapes = {
    cube: new T.BoxGeometry(),
    ball: new T.DodecahedronGeometry(0.5),
    cone: new T.ConeGeometry(0.5, 1, 7),
  };
  function piece(parent, key, x, y, z, w, h, d, color) {
    const m = new T.Mesh(shapes[key], new T.MeshStandardMaterial({ color, flatShading: true }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  for (const n of nodes.slice(0, 10)) {
    const { x, y, z, i } = n;
    const animal = new T.Group();
    group.add(animal);
    if (theme === 2) {
      piece(animal, 'cube', 0, 0, 0, 2.3, 0.65, 1.2, i % 2 ? 0xffba39 : 0xe7484b);
      piece(animal, 'cube', 0, 0.52, 0, 1.3, 0.52, 1, 0x6abacf);
      for (const s of [-1, 1])
        for (const j of [-1, 1])
          piece(animal, 'ball', s * 0.69, -0.26, j * 0.59, 0.54, 0.54, 0.31, 0x182444);
      ticks.push((t) => {
        animal.position.set(x + Math.sin(0.36 * t + i) * 19, -5, z + 4.5);
        animal.rotation.y = Math.cos(0.36 * t + i) < 0 ? Math.PI : 0;
      });
    } else if (theme === 5) {
      const size = 1 + (i % 3);
      piece(animal, 'ball', 0, 0, 0, size, size, size, i % 2 ? 0xfda156 : 0x5ca7ed);
      const ring = new T.Mesh(
        new T.TorusGeometry(size * 0.76, 0.062, 5, 32),
        new T.MeshBasicMaterial({ color: 0xffe6bc }),
      );
      ring.rotation.x = 1.15;
      animal.add(ring);
      ticks.push((t) => {
        animal.position.set(x + 4.4, y - 2 + Math.sin(t + i), z - 4.4);
        animal.rotation.y = t * 0.4;
      });
    } else if (theme === 7 || theme === 9) {
      const flame = piece(animal, 'cone', 0, 0, 0, 0.38, 0.84, 0.38, 0xff9836);
      flame.material.emissive.set(0xfb6000);
      piece(animal, 'cube', 0, -0.8, 0, 0.13, 1.2, 0.13, 0x674228);
      animal.position.set(x + 2.55, y + 1.52, z - 2.55);
      ticks.push((t) => (flame.scale.y = 0.8 + 0.24 * Math.sin(t * 12 + i)));
      if (theme === 7) {
        const smoke = piece(animal, 'ball', 0, 1, 0, 0.4, 0.4, 0.4, 0x6a5560);
        smoke.material.transparent = true;
        smoke.material.depthWrite = false;
        ticks.push((t) => {
          const a = (t * 0.58 + i * 0.2) % 1;
          smoke.position.set(Math.sin(t + i) * a, 1 + a * 2.7, 0);
          smoke.scale.setScalar(0.24 + a);
          smoke.material.opacity = (1 - a) * 0.53;
        });
      }
    } else if (theme === 4) {
      piece(animal, 'ball', 0, 0.58, 0, 0.84, 1.33, 0.81, 0x18234c);
      piece(animal, 'ball', 0, 0.51, 0.22, 0.73, 0.92, 0.6, 0xfffefa);
      piece(animal, 'cone', 0, 0.9, 0.42, 0.3, 0.34, 0.3, 0xff9534).rotation.x = 1.57;
      for (const s of [-1, 1]) piece(animal, 'ball', s * 0.14, 1, 0.28, 0.1, 0.1, 0.1, 0xffffff);
      animal.position.set(x + 2.4, y, z - 2.3);
      ticks.push((t) => (animal.rotation.z = 0.14 * Math.sin(t * 4 + i)));
    } else if (theme === 3) {
      piece(animal, 'ball', 0, 0, 0, 1.16, 0.85, 1.16, 0xfa7dc9);
      for (const s of [-0.3, 0, 0.3]) piece(animal, 'cube', s, -0.48, 0, 0.07, 1, 0.07, 0xffb3ef);
      ticks.push((t) => {
        animal.position.set(x + 4.4, y + 0.6 + Math.sin(t + i), z - 1.6);
        animal.scale.y = 0.85 + 0.16 * Math.cos(t * 3 + i);
      });
    } else {
      const wings = [-1, 1].map((s) =>
        piece(animal, 'ball', s * 0.18, 0, 0, 0.47, 0.074, 0.39, [0xff893d, 0x75eeff, 0xffff6d][i % 3]),
      );
      ticks.push((t) => {
        animal.position.set(
          x + Math.sin(t + i) * 2,
          y + 1.9 + 0.56 * Math.sin(t * 2 + i),
          z - 2.2 + Math.cos(t + i),
        );
        wings.forEach((wing, j) => (wing.rotation.z = (j ? 1 : -1) * Math.sin(t * 14)));
      });
    }
  }
  return (t) => ticks.forEach((fn) => fn(t));
}
