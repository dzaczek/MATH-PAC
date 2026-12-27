import * as T from 'three';

// Batch the fixed sleepers, buildings and landscape into one draw call.
export function blocks(root) {
  const fixed = [];
  function part(x, y, z, w, h, d, color, parent) {
    const m = parent
      ? new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color }))
      : new T.Object3D();
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    else {
      m.scale.set(w, h, d);
      fixed.push({ m, color });
    }
    return m;
  }
  function finish() {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), fixed.length);
    fixed.forEach(({ m, color }, i) => {
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.receiveShadow = true;
    root.add(mesh);
    fixed.length = 0;
  }
  return { part, finish };
}
