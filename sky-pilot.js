import * as T from 'three';
import { reduced } from './camera.js';

function oval(parent, x, y, z, w, h, d, color) {
  const piece = new T.Mesh(
    new T.SphereGeometry(1, 16, 10),
    new T.MeshStandardMaterial({ color, roughness: 0.48 }),
  );
  piece.scale.set(w, h, d);
  piece.position.set(x, y, z);
  parent.add(piece);
  return piece;
}

export function pilot(hero, hat) {
  const outfit = new T.Group();
  hero.body.add(outfit);
  const brown = 0x613326,
    red = 0xff3541,
    gold = 0xffb620;
  if (!hat) {
    const cap = new T.Mesh(
      new T.SphereGeometry(0.625, 24, 12, 0, Math.PI * 2, 0, 0.79),
      new T.MeshStandardMaterial({ color: brown }),
    );
    outfit.add(cap);
    for (const s of [-1, 1]) {
      oval(outfit, s * 0.565, 0.18, 0, 0.096, 0.254, 0.177, brown);
      oval(outfit, s * 0.626, 0.19, 0, 0.057, 0.142, 0.133, gold);
      const lens = new T.Group();
      outfit.add(lens);
      lens.position.set(s * 0.162, 0.575, 0.231);
      lens.rotation.x = -0.65;
      lens.rotation.y = s * 0.25;
      oval(lens, 0, 0, 0, 0.17, 0.157, 0.081, gold);
      oval(lens, 0, 0, 0.04, 0.148, 0.136, 0.074, 0x183650);
      oval(lens, 0, 0, 0.09, 0.13, 0.117, 0.052, 0x2ccce6);
      oval(lens, -0.045, 0.042, 0.144, 0.04, 0.026, 0.008, 0xffffff);
    }
  }
  // Trailing silk and two white feathered wings make the pilot readable from behind.
  oval(outfit, 0, -0.335, -0.027, 0.56, 0.11, 0.52, red);
  oval(outfit, 0.285, -0.32, -0.46, 0.16, 0.13, 0.15, red);
  const tails = [];
  for (const s of [-1, 1]) {
    const tail = oval(outfit, 0.36, -0.315, -0.73, 0.107, 0.049, 0.4, red);
    tail.rotation.y = s * 0.24 - 0.29;
    tails.push(tail);
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(s * 0.43, -0.04, -0.23);
    outfit.add(wing);
    for (let i = 0; i < 3; i++) {
      const feather = oval(
        wing,
        s * (0.19 - 0.036 * i),
        0.12 - 0.104 * i,
        0,
        0.284 - i * 0.048,
        0.084,
        0.085,
        0xfff9d6,
      );
      feather.rotation.z = s * (0.45 - 0.18 * i);
    }
    wings.push(wing);
  }
  outfit.visible = false;
  return (active, time, riding) => {
    outfit.visible = active;
    if (!active) return;
    const flap = reduced ? 0 : Math.sin(time * (riding ? 11 : 6));
    wings[0].rotation.z = -flap * (riding ? 0.53 : 0.14);
    wings[1].rotation.z = -wings[0].rotation.z;
    tails.forEach((m, k) => (m.rotation.x = 0.1 + flap * 0.2 + k * 0.19));
  };
}

// A numbered flying medal shares the same pickup contract as the other worlds.
export class SkyMedal {
  constructor(scene, value, slot) {
    this.value = value;
    this.base = slot.y + 1.12;
    const mesh = (this.mesh = new T.Group());
    mesh.position.copy(slot);
    mesh.position.y = this.base;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const c = canvas.getContext('2d');
    const fill = c.createLinearGradient(0, 0, 0, 256);
    fill.addColorStop(0, '#fff797');
    fill.addColorStop(0.64, '#ffcb36');
    fill.addColorStop(1, '#ff940e');
    c.fillStyle = fill;
    c.fillRect(0, 0, 256, 256);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 198px Arial';
    c.fillStyle = '#ffec94';
    c.fillText(value, 128, 151, 192);
    c.fillStyle = '#512d19';
    c.fillText(value, 128, 142, 192);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const core = new T.Mesh(new T.CircleGeometry(0.579, 40), new T.MeshBasicMaterial({ map }));
    core.position.z = 0.044;
    mesh.add(core);
    const edge = new T.Mesh(
      new T.TorusGeometry(0.626, 0.11, 10, 40),
      new T.MeshStandardMaterial({ color: 0xf58913 }),
    );
    const rim = new T.Mesh(
      new T.TorusGeometry(0.602, 0.058, 10, 40),
      new T.MeshStandardMaterial({ color: 0xffe252, emissive: 0x794311 }),
    );
    rim.position.z = 0.102;
    mesh.add(edge, rim);
    this.wings = new T.Group();
    mesh.add(this.wings);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const w = oval(
          this.wings,
          s * (0.89 - 0.05 * j),
          0.18 - 0.152 * j,
          -0.06,
          0.38 - 0.063 * j,
          0.112,
          0.14,
          0xfffcf4,
        );
        w.rotation.z = s * (0.48 - 0.2 * j);
      }
    }
    scene.add(mesh);
  }
  highlight(active) {
    this.active = active;
    this.wings.visible = active;
  }
  update(time, camera, p) {
    if (reduced) time = 0;
    const distance = this.mesh.position.distanceTo(p);
    this.mesh.visible = distance < 24 || this.active;
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.position.y = this.base + 0.104 * Math.sin(time * 1.65 + this.value);
    this.mesh.scale.setScalar(this.active ? 1.12 : 0.9);
    this.wings.position.y = 0.095 * Math.sin(time * 3.4);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.traverse((m) => {
      m.geometry?.dispose();
      m.material?.map?.dispose();
      m.material?.dispose();
    });
  }
}
