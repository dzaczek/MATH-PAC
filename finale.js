import * as T from 'three';
import { reduced } from './camera.js';

// The victory scene borrows a clone of the player's current outfit and geometry.
export function victory(hero, gate, caption, finish) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.1, 80);
  scene.background = new T.Color(0x121541);
  scene.add(new T.HemisphereLight(0xfffaff, 0xadc2ff, 1.9));
  const key = new T.DirectionalLight(0xffe6be, 2.1);
  key.position.set(3, 5, 4);
  scene.add(key);
  const tunnel = new T.Group(),
    stage = new T.Group();
  scene.add(tunnel, stage);
  const rings = [];
  for (let i = 0; i < 26; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(2.2, 0.085, 6, 40),
      new T.MeshBasicMaterial({ color: new T.Color().setHSL(0.5 + i * 0.018, 1, 0.64) }),
    );
    tunnel.add(ring);
    rings.push(ring);
  }
  const actor = hero.body.clone();
  actor.rotation.set(0, 0, 0);
  stage.add(actor);
  function podium(r, y, h, tint) {
    const step = new T.Mesh(
      new T.CylinderGeometry(r, r + 0.08, h, 40),
      new T.MeshStandardMaterial({ color: tint, roughness: 0.36 }),
    );
    step.position.y = y;
    stage.add(step);
  }
  podium(1.7, -1.23, 0.38, 0x47358e);
  podium(1.47, -1.02, 0.16, 0xffbb33);
  podium(1.29, -0.74, 0.5, 0x6246cf);
  podium(1.3, -0.48, 0.13, 0xffdc57);
  const shape = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      r = j % 2 ? 0.24 : 0.5;
    const x = r * Math.sin(a),
      y = r * Math.cos(a);
    if (!j) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const star = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 0.1, bevelSize: 0.034, bevelThickness: 0.045, bevelSegments: 2 }),
    new T.MeshStandardMaterial({ color: 0xffc225, emissive: 0x794511 }),
  );
  stage.add(star);
  const count = reduced ? 0 : 145;
  const paper = new T.InstancedMesh(new T.BoxGeometry(0.09, 0.19, 0.02), new T.MeshBasicMaterial(), count);
  paper.frustumCulled = false;
  stage.add(paper);
  const flake = new T.Object3D();
  for (let i = 0; i < count; i++) paper.setColorAt(i, new T.Color().setHSL((i * 0.618) % 1, 0.95, 0.62));
  const origin = hero.pivot.position.clone();
  const label = document.getElementById('victory');
  label.textContent = caption;
  document.body.classList.add('celebrating');
  let elapsed = 0;
  return function render(dt, renderer, main, view) {
    elapsed += Math.min(0.1, dt);
    const t = reduced ? elapsed + 1.35 : elapsed;
    if (t < 0.6) {
      const f = T.MathUtils.smoothstep(t, 0, 0.6);
      hero.pivot.position.lerpVectors(origin, gate, f);
      hero.pivot.position.y += f * 0.63;
      hero.pivot.scale.setScalar(1 - 0.99 * f);
      hero.pivot.rotation.y = f * 6.28;
      view.position.lerp(gate, 1 - Math.exp(-dt * 2.7));
      view.lookAt(gate);
      renderer.render(main, view);
      return;
    }
    camera.aspect = view.aspect;
    camera.updateProjectionMatrix();
    tunnel.visible = t < 1.35;
    stage.visible = !tunnel.visible;
    if (tunnel.visible) {
      camera.position.set(0, 0, 0);
      rings.forEach((ring, i) => {
        const z = (i * 1.6 + 42 - (t - 0.6) * 52) % 41.6;
        ring.position.set(0.56 * Math.cos(z * 0.27 + t * 5), 0.44 * Math.sin(z * 0.27 + t * 5), -z);
      });
    } else {
      label.hidden = false;
      const beat = reduced ? 0 : t - 1.35;
      camera.position.set(0, 0.95, Math.max(7, 4.95 / camera.aspect));
      camera.lookAt(0, 0.37, 0);
      actor.position.y = 0.2 + 0.32 * Math.abs(Math.sin(beat * 5));
      actor.rotation.z = 0.24 * Math.sin(beat * 5);
      actor.rotation.y = 0.4 * Math.sin(beat * 4);
      actor.scale.set(1, 1 + 0.07 * Math.cos(beat * 10), 1);
      star.position.set(0, 1.91 + 0.1 * Math.sin(beat * 4), 0);
      star.rotation.y = 0.55 * Math.sin(beat * 4);
      star.scale.setScalar(reduced ? 1 : T.MathUtils.smoothstep(beat, 0, 0.36));
      for (let i = 0; i < count; i++) {
        flake.position.set(
          Math.sin(i * 12.7) * 5 + 0.28 * Math.sin(i + beat * 4),
          4 - ((i * 0.68 + beat * (2 + (i % 4))) % 7),
          -2 + Math.cos(i) * 2.8,
        );
        flake.rotation.set(i + beat * 7, beat * 5, i + beat * 4);
        flake.updateMatrix();
        paper.setMatrixAt(i, flake.matrix);
      }
      paper.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
    if (t > 4.65) {
      label.hidden = true;
      document.body.classList.remove('celebrating');
      hero.pivot.scale.setScalar(1);
      hero.pivot.rotation.set(0, 0, 0);
      stage.remove(actor);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
      paper.dispose();
      finish();
    }
  };
}
