import { kit, glow, group, flat } from './expedition.js';
import { falcon } from './malbork-machines.js';
import { at, floor, courts, cellar, bridge, stair, slotsAt } from './malbork-route.js';

// Each courtyard has an optional emblem away from the numbered route.
export function shieldHunt(root) {
  const gold = glow(0xffcb38),
    ivory = glow(0xfff8d3);
  const shields = [
    [-27, 101, 0xad1744],
    [18, 23, 0x066c9b],
    [21, -90, 0x63199c],
  ].map(([x, z, color], i) => {
    const base = at(x, z),
      node = group(root, x, base.y, z);
    const pad = kit(node),
      crest = group(node);
    pad.piece('ring', gold, 0, 0.18, 0, 4.2, 4.2, 4.2, 0, Math.PI / 2);
    for (const side of [-1, 1])
      for (const h of [0.65, 1.12])
        pad.piece('box', ivory, side * 0.26, h, 0, 0.72, 0.16, 0.2, -side * 0.6);
    pad.bake();
    const k = kit(crest);
    for (const [paint, s, d] of [
      [gold, 1, 0],
      [color, 0.84, 0.12],
    ]) {
      k.piece('box', paint, 0, 0.32 * s, d, 2 * s, 1.4 * s, 0.2);
      k.piece('box', paint, 0, -0.31 * s, d, 1.41 * s, 1.41 * s, 0.2, Math.PI / 4);
    }
    for (let n = 0; n <= i; n++) k.piece('gem', ivory, (n - i / 2) * 0.49, 0, 0.27, 0.46, 0.88, 0.34);
    k.bake();
    return { base, node, crest };
  });
  const crown = group(root),
    k = kit(crown);
  k.piece('log', 0xffa724, 0, 0, 0, 1.1, 0.25);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.sin(a) * 0.47,
      z = Math.cos(a) * 0.47;
    k.piece('cone', gold, x, 0.2, z, 0.36, 0.5);
    k.piece('gem', glow(i % 2 ? 0x41fff1 : 0xff3161), x, 0.45, z, 0.17, 0.22, 0.17);
  }
  k.bake();
  crown.visible = false;
  let count = 0;
  return {
    shields,
    get count() {
      return count;
    },
    near(p) {
      return shields.some((s) => s.node.visible && flat(p, s.base) < 5);
    },
    collect(p, height) {
      if (height < 0.85) return false;
      const item = shields.find((s) => s.node.visible && flat(p, s.base) < 2.35);
      if (!item) return false;
      item.node.visible = false;
      crown.visible = ++count === shields.length;
      return true;
    },
    tick(p, time) {
      for (const { node, crest } of shields)
        if (node.visible) {
          crest.position.y = 2.86 + 0.15 * Math.sin(3 * time);
          crest.rotation.y = 0.48 * Math.sin(2 * time);
        }
      if (crown.visible) {
        crown.position.copy(p);
        crown.position.y += 1.2 + 0.08 * Math.sin(3 * time);
        crown.rotation.y = time;
      }
    },
  };
}

export function heraldry(root, machines, hunt) {
  const bird = falcon(root);
  bird.visible = false;
  const trail = group(root);
  const marker = kit(trail);
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1])
      marker.piece(
        'box',
        glow(i === 0 ? 0xffa51b : 0xffe674),
        side * 0.245,
        0,
        -i * 0.69,
        0.69,
        0.14,
        0.23,
        0,
        0,
        side * 0.6,
      );
  marker.bake();
  const ctx = document.getElementById('map').getContext('2d');
  function map(p, goal, underground, n, lowered, lifted, vault) {
    const x = (u) => (underground ? (u - 134) * 2.34 + 140 : (u + 23) * 1.58 + 140);
    const z = (v) => (underground ? (v + 79) * 2.4 + 90 : v * 0.74 + 86);
    ctx.save();
    ctx.fillStyle = underground ? '#1e193c' : '#95b988';
    ctx.fillRect(0, 0, 280, 180);
    function rect([a, b, c, d], fill, line) {
      ctx.fillStyle = fill;
      ctx.fillRect(x(a), z(b), x(c) - x(a), z(d) - z(b));
      if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 3;
        ctx.strokeRect(x(a), z(b), x(c) - x(a), z(d) - z(b));
      }
    }
    function dot(u, v, r, fill, line = '#3a2133') {
      ctx.beginPath();
      ctx.arc(x(u), z(v), r, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (underground) {
      rect(cellar, '#68607f', '#dcc69e');
      for (const [a, b] of [
        [94, 125],
        [139, 174],
      ])
        rect([a, -81, b, -77], '#29243a');
      if (!vault.unlocked) rect([125, -81, 139, -77], '#b63332');
      vault.plates.forEach((v, i) => dot(v.x, v.z, 6, i < vault.count ? '#57f2c1' : '#ffd765'));
    } else {
      rect([-130, -120, -50, 130], '#399cbd');
      rect([-49, 31, 54, 54], '#399cbd');
      for (const [a, b, c, d] of courts) {
        rect([a, b, c, d], '#f8d49b', '#8c4231');
        if (c - a > 65) for (const u of [a, c]) for (const v of [b, d]) dot(u, v, 4, '#c66445', '#8c4231');
      }
      rect(bridge, lowered ? '#ba773f' : '#a32a32');
      rect(stair, lifted ? '#eec280' : '#a32a32');
      dot(0, -78, 5, '#269ec4');
      for (const { node, base } of hunt.shields)
        if (node.visible) {
          const u = x(base.x),
            v = z(base.z);
          ctx.beginPath();
          ctx.moveTo(u - 5, v - 5);
          ctx.lineTo(u + 5, v - 5);
          ctx.lineTo(u + 5, v + 1);
          ctx.lineTo(u, v + 6);
          ctx.lineTo(u - 5, v + 1);
          ctx.closePath();
          ctx.fillStyle = '#a71451';
          ctx.fill();
          ctx.strokeStyle = '#ffdd38';
          ctx.stroke();
        }
      ctx.font = 'bold 17px sans-serif';
      ctx.fillStyle = '#fff9dd';
      ctx.fillText('🛡️ ' + hunt.count + '/3', 6, 166);
    }
    slotsAt.forEach(([u, v], i) => {
      if (i >= 8 === underground) dot(u, v, 4, i < n ? '#37cc74' : '#fff8cd');
    });
    ctx.strokeStyle = '#fffbea';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x(p.x), z(p.z));
    ctx.lineTo(x(goal.x), z(goal.z));
    ctx.stroke();
    ctx.setLineDash([]);
    dot(goal.x, goal.z, 9, '#ffec3c', '#884316');
    dot(p.x, p.z, 6, '#fa3f34', 'white');
    ctx.restore();
  }
  return (p, time, dt, aim, goal, guided, underground, n, lowered, lifted, vault) => {
    const dx = aim.x - p.x,
      dz = aim.z - p.z,
      dist = flat(p, aim);
    const yaw = Math.atan2(dx, dz);
    function lead(node, reach, up) {
      const f = Math.min(1, reach / Math.max(0.01, dist));
      const x = p.x + dx * f,
        z = p.z + dz * f;
      node.position.set(x, floor(x, z) + up, z);
      node.rotation.y = yaw;
    }
    bird.visible = guided;
    machines.perched.visible = !guided;
    if (guided) {
      lead(bird, 5, 3.4 + 0.22 * Math.sin(time * 3));
      bird.flap(time);
    }
    trail.visible = flat(p, goal) > 2.7 && dist > 1;
    if (trail.visible) {
      lead(trail, 3.5 + 0.24 * Math.sin(time * 3), 0.45);
      trail.rotation.order = 'YXZ';
      const { x, z } = trail.position;
      trail.rotation.x = Math.atan((floor(x, z - Math.cos(yaw)) - floor(x, z + Math.cos(yaw))) / 2);
    }
    map(p, goal, underground, n, lowered, lifted, vault);
  };
}
