import * as T from 'three';
import { reduced } from './camera.js';

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.4, '#ffffff77');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
const glow = glowTexture();
export class Jewel {
  constructor(scene, value, slot) {
    this.value = value;
    this.flying = !!slot.flying;
    this.base = slot.y + (this.flying ? 0 : 1.12);
    const pivot = (this.mesh = new T.Group());
    pivot.position.set(slot.x, this.base, slot.z);
    // Print the digits locally on the face of the solid token. No remote font is needed.
    const text = String(value);
    const w = 0.43 + 0.32 * text.length;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(256 * w);
    canvas.height = 170;
    const ctx = canvas.getContext('2d');
    ctx.font = '900 144px Arial,sans-serif';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, 91, canvas.width - 22);
    const map = new T.CanvasTexture(canvas);
    this.digits = new T.Mesh(
      new T.PlaneGeometry(w * 2, 1.33),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    this.digits.position.z = 0.075;
    this.digits.renderOrder = 3;
    pivot.add(this.digits);
    const shape = new T.Shape();
    const corners = [
      [-w + 0.28, 0.71],
      [w - 0.28, 0.71],
      [w, 0.32],
      [w, -0.32],
      [w - 0.28, -0.71],
      [-w + 0.28, -0.71],
      [-w, -0.32],
      [-w, 0.32],
    ];
    corners.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    const crystal = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.07, bevelThickness: 0.06, bevelSize: 0.1, bevelSegments: 1 }),
      new T.MeshStandardMaterial({ color: 0x33155e, emissive: 0x190b37, flatShading: true }),
    );
    this.face = crystal.material;
    crystal.position.z = -0.12;
    pivot.add(crystal);
    this.rim = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(corners.map(([x, y]) => new T.Vector3(x, y, 0.035))),
      new T.LineBasicMaterial({ color: 0xffc556 }),
    );
    pivot.add(this.rim);
    this.aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: T.AdditiveBlending,
        color: 0x4affa7,
      }),
    );
    this.aura.scale.set(w * 4.4, 4.1, 1);
    this.aura.position.z = -0.3;
    pivot.add(this.aura);
    this.beam = new T.Mesh(
      new T.CylinderGeometry(0.63, 0.33, 4, 16, 1, true),
      new T.ShaderMaterial({
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.24,1.,.68,(1.-v.y)*(.24+.09*sin(v.x*50.)));}`,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.beam.position.set(slot.x, slot.y + 2, slot.z);
    this.orbit = new T.Group();
    for (let i = 0; i < 7; i++) {
      const spark = new T.Mesh(
        new T.OctahedronGeometry(0.075),
        new T.MeshBasicMaterial({ color: i % 2 ? 0xffef87 : 0xffffff }),
      );
      spark.position.set(Math.sin(i * 2.4) * (w + 0.22), i * 0.36 - 1, Math.cos(i * 2.4) * 0.68);
      this.orbit.add(spark);
    }
    scene.add(pivot, this.beam, this.orbit);
  }
  highlight(active) {
    this.aura.visible = this.orbit.visible = active;
    this.beam.visible = active && !this.flying;
    this.active = active;
    this.rim.material.color.set(active ? 0xfaffdf : 0xffd26d);
    this.face.color.set(active ? 0x54f7aa : 0x362862);
    this.face.emissive.set(active ? 0x156936 : 0x190b37);
    this.digits.material.color.set(active ? 0x0b2540 : 0xffebad);
  }
  update(time, camera, player, aiming = false) {
    // At a missed gate the pilot may be directly between the chase camera and the number.
    // Bring just the active token forward until the vehicle starts moving again.
    const overlay = this.active && aiming;
    if (this.flying && this.mesh.renderOrder !== (overlay ? 20 : 0)) {
      this.mesh.renderOrder = overlay ? 20 : 0;
      this.face.depthTest = this.rim.material.depthTest = this.digits.material.depthTest = !overlay;
    }
    if (reduced) time = 0;
    const distance = this.mesh.position.distanceTo(player);
    const scale = this.active ? 1.18 : 1 - 0.33 * T.MathUtils.smoothstep(distance, 3, 11);
    this.mesh.scale.setScalar(scale);
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.position.y = this.base + Math.sin(time + this.value) * (this.active ? 0.11 : 0.035);
    this.orbit.position.copy(this.mesh.position);
    this.orbit.rotation.y = time;
    this.aura.material.opacity = 0.7 + 0.18 * Math.cos(time * 2);
  }
  dispose() {
    this.digits.material.map.dispose();
    for (const obj of [this.mesh, this.orbit, this.beam]) {
      obj.removeFromParent();
      obj.traverse((m) => {
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.dispose();
      });
    }
  }
}
