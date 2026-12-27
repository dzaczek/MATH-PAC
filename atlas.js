import * as T from 'three';
import { layout } from './worlds.js';
import { bases, excursion } from './atlas-models.js';
import { reduced } from './camera.js';

// One orthographic scene shares the game renderer. HTML buttons stay keyboard accessible.
export function showAtlas(renderer) {
  const host = document.getElementById('atlas'),
    grid = document.getElementById('islands');
  const canvas = renderer.domElement;
  host.append(canvas);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  camera.position.z = 800;
  const sun = new T.DirectionalLight(0xffedc9, 2.1);
  sun.position.set(-5, 8, 7);
  scene.add(sun, new T.HemisphereLight(0xdeffff, 0xc799c9, 1.9));
  const shapes = {
    hill: new T.CylinderGeometry(1, 0.67, 0.64, 10),
    disc: new T.CylinderGeometry(1, 1, 0.21, 10),
    cube: new T.BoxGeometry(),
    ball: new T.DodecahedronGeometry(0.5),
    cone: new T.ConeGeometry(0.5, 1, 8),
    ring: new T.TorusGeometry(0.92, 0.032, 5, 32),
  };
  const mat = new T.MeshStandardMaterial({ flatShading: true });
  const meshes = [];
  let models = [],
    displayed = '';
  function rebuild(buttons) {
    const modes = Array.from(buttons, (b) => b.dataset.mode || 'adventure');
    const key = modes.join(',');
    if (key === displayed) return;
    displayed = key;
    for (const [mesh] of meshes) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    meshes.length = 0;
    const batches = new Map();
    models = modes.map((mode, slot) => {
      const i = { dive: 3, castle: 9 }[mode] ?? slot;
      const theme = layout(i);
      const [top, wall] = bases[mode] ?? [theme.top, theme.wall];
      const group = new T.Group();
      group.rotation.order = 'XYZ';
      group.rotation.x = 0.45;
      function put(shape, x, y, z, w, h, d, color, angle = 0) {
        const o = new T.Object3D();
        o.position.set(x, y, z);
        o.scale.set(w, h, d);
        o.rotation.z = angle;
        group.add(o);
        if (!batches.has(shape)) batches.set(shape, []);
        batches.get(shape).push([o, new T.Color(color)]);
        return o;
      }
      put('hill', 0, -0.37, 0, 1.35, 1, 1.15, wall);
      put('disc', 0, 0, 0, 1.38, 1, 1.17, top);
      const halo = put('ring', 0, -0.15, 0, 1.7, 1.55, 1.7, 0xffdb54);
      halo.rotation.x = Math.PI / 2;
      group.userData.halo = halo;
      if (excursion(put, mode, slot)) return group;
      if (i === 2 || i === 9) {
        for (const [x, h] of [
          [-0.66, 0.85],
          [0, 1.65],
          [0.66, 1.09],
        ]) {
          put('cube', x, h / 2, 0.08, 0.54, h, 0.65, i === 2 ? 0x4777b2 : 0xb8a5e5);
          if (i === 9)
            put('cone', x, h + 0.29, 0.08, 0.86, 0.75, 0.86, slot % 3 === 1 ? 0x327edd : 0xe14279);
          for (let j = 0.36; j < h; j += 0.36) put('cube', x, j, 0.42, 0.3, 0.16, 0.03, 0xffdc67);
        }
      } else if (i === 5) {
        put('ball', 0, 0.86, 0, 1.6, 1.6, 1.6, 0xff9a34);
        const orbit = put('ring', 0, 0.86, 0, 1.35, 1.35, 1.35, 0xaffeef);
        orbit.rotation.set(1.34, 0.38, 0);
        put('ball', 1, 0.98, 0.14, 0.42, 0.42, 0.42, 0x8bf7ff);
      } else if (i === 7 || i === 4) {
        for (const x of [-0.61, 0.39]) {
          const h = x < 0 ? 1.26 : 1.9;
          put('cone', x, h * 0.5, 0, 1.67, h, 1.67, wall);
          put('cone', x, h * 0.81, 0, 0.7, h * 0.46, 0.7, i === 7 ? 0xff532a : 0xffffff);
          if (i === 7)
            for (let k = 0; k < 3; k++)
              put('ball', x + k * 0.15, h + 0.12 + k * 0.14, 0, 0.22, 0.21, 0.23, 0xffb52e);
        }
      } else if (i === 3) {
        for (let j = -2; j <= 2; j++)
          put(
            'ball',
            j * 0.38,
            0.41,
            0,
            0.36,
            1.36 - Math.abs(j) * 0.24,
            0.5,
            j % 2 ? 0xff75ab : 0x32d4d7,
            -j * 0.31,
          );
        put('ball', 0.23, 1.14, 0.2, 1.09, 0.65, 0.5, slot % 3 === 2 ? 0xe6538f : 0xff9421);
        put('cone', -0.45, 1.14, 0.2, 0.62, 0.48, 0.5, 0xffd035, -1.57);
        put('ball', 0.52, 1.23, 0.42, 0.13, 0.13, 0.13, 0x15213c);
      } else if (i === 10) {
        put('ball', -0.2, 0.6, 0, 1.6, 1.1, 1, 0x61cb68);
        put('ball', 0.44, 1, 0.05, 0.52, 1.32, 0.52, 0x46be79);
        put('ball', 0.6, 1.47, 0.05, 0.94, 0.65, 0.7, 0x7be964);
        put('ball', 0.78, 1.56, 0.36, 0.15, 0.15, 0.15, 0x182548);
        for (const x of [-0.61, 0.33]) put('cube', x, 0.26, 0.23, 0.26, 0.54, 0.32, 0x318e66);
      } else {
        for (const x of [-0.68, 0.04, 0.68]) {
          const h = x === 0.04 ? 1.23 : 0.73;
          put('cube', x, h * 0.5, 0, 0.17, h, 0.17, i === 8 ? 0xffffff : 0x934626);
          if (i === 1 || i === 8) {
            put(
              'ball',
              x,
              h,
              0,
              1,
              i === 1 ? 0.58 : 1,
              0.82,
              x < 0 ? 0xff5066 : x > 0.2 ? 0xffab2b : 0xec5cae,
            );
            put('ball', x, h + 0.12, 0.36, 0.22, 0.22, 0.22, 0xfffada);
          } else if (i === 6) {
            for (let j = -1; j <= 1; j++)
              put('ball', x + j * 0.25, h, 0, 0.72, 0.26, 0.65, 0x44c464, -j * 0.55);
          } else put('ball', x, h, 0, 1.04, 1.2, 1.07, x < 0 ? 0x38af65 : 0x95df35);
        }
        if (i === 0) put('cube', 0, -0.28, 1.12, 0.54, 0.9, 0.13, 0x43e8ff);
      }
      return group;
    });
    for (const [shape, items] of batches) {
      const mesh = new T.InstancedMesh(shapes[shape], mat, items.length);
      items.forEach(([, color], i) => mesh.setColorAt(i, color));
      mesh.frustumCulled = false;
      meshes.push([mesh, items]);
      scene.add(mesh);
    }
  }
  let angle = 0,
    drag,
    dirty = true,
    frame,
    last = 0;
  const changed = () => {
    dirty = true;
  };
  const observer = new ResizeObserver(changed);
  observer.observe(host);
  const mutation = new MutationObserver(changed);
  mutation.observe(grid, {
    childList: true,
    attributes: true,
    subtree: true,
    attributeFilter: ['data-mode', 'aria-pressed'],
  });
  grid.onpointerdown = (e) => {
    drag = { x: e.clientX, angle };
  };
  grid.onpointermove = (e) => {
    if (drag && e.buttons) angle = drag.angle + (e.clientX - drag.x) * 0.023;
  };
  grid.onpointerup = grid.onpointercancel = () => {
    drag = null;
  };
  function render(now) {
    frame = requestAnimationFrame(render);
    if (!dirty && now - last < 40) return;
    last = now;
    if (!host.clientWidth) return;
    const buttons = grid.children;
    if (dirty) {
      rebuild(buttons);
      const bounds = host.getBoundingClientRect();
      const w = host.clientWidth,
        h = host.clientHeight;
      renderer.setSize(w, h, false);
      Object.assign(camera, { left: 0, right: w, top: h, bottom: 0 });
      camera.updateProjectionMatrix();
      models.forEach((g, i) => {
        const btn = buttons[i];
        g.userData.scale = 0;
        if (!btn) return;
        const b = btn.querySelector('b').getBoundingClientRect();
        g.position.set(b.left - bounds.left + b.width / 2, h - (b.top - bounds.top + b.height * 0.61), 0);
        g.userData.scale = Math.min(b.height * 0.39, b.width * 0.31);
        g.userData.selected = btn.getAttribute('aria-pressed') === 'true';
        g.userData.halo.scale.setScalar(g.userData.selected ? 1.76 : 0);
      });
      dirty = false;
    }
    models.forEach((g, i) => {
      const hover = buttons[i]?.matches(':hover');
      g.rotation.y = angle + 0.24 + (reduced ? 0 : Math.sin(now * 0.00078 + i) * 0.22);
      g.scale.setScalar(g.userData.scale * (hover || g.userData.selected ? 1.1 : 1));
      g.updateMatrixWorld(true);
    });
    for (const [mesh, items] of meshes) {
      items.forEach(([o], i) => mesh.setMatrixAt(i, o.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  render(0);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    mutation.disconnect();
    for (const [mesh] of meshes) mesh.dispose();
    for (const geo of Object.values(shapes)) geo.dispose();
    mat.dispose();
    document.body.append(canvas);
    renderer.setSize(innerWidth, innerHeight);
  };
}
