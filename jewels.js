import * as T from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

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
  constructor(scene, font, value, slot) {
    this.value = value;
    this.base = slot.y + 1.12;
    const pivot = (this.mesh = new T.Group());
    pivot.position.set(slot.x, this.base, slot.z);
    const geometry = new TextGeometry(String(value), {
      font,
      size: 0.79,
      height: 0.11,
      curveSegments: 5,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.025,
      bevelSegments: 2,
    });
    geometry.center();
    geometry.computeBoundingBox();
    const w = geometry.boundingBox.max.x + 0.38;
    this.digits = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color: 0xffde64, emissive: 0x684000, roughness: 0.36 }),
    );
    this.digits.position.z = 0.15;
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
    this.beam.visible = this.aura.visible = this.orbit.visible = active;
    this.rim.material.color.set(active ? 0x65ffbd : 0xffd26d);
    this.digits.material.color.set(active ? 0x9cffac : 0xffde69);
    this.digits.material.emissive.set(active ? 0x288954 : 0x76410e);
  }
  update(time, camera) {
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.position.y = this.base + Math.sin(time + this.value) * 0.13;
    this.orbit.position.copy(this.mesh.position);
    this.orbit.rotation.y = time;
    this.aura.material.opacity = 0.7 + 0.18 * Math.cos(time * 2);
  }
  dispose() {
    for (const obj of [this.mesh, this.orbit, this.beam]) {
      obj.removeFromParent();
      obj.traverse((m) => {
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.dispose();
      });
    }
  }
}
