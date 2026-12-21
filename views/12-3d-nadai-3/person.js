// A man in white veshti and cream silk shirt, built from simple round shapes. Faces -Z. Units are feet.
import * as T from './three.module.min.js';
const M = (c, r = .85) => new T.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .5 });
const SKIN = M('#8d5a3b', .6), HAIR = M('#15110f', .55), SHIRT = M('#7a1730', .5), GOLD = M('#c39a3c', .4);
GOLD.metalness = .35;

function loft(rings, seg = 28) {                 // rings: [y, half width, half depth, forward shift]
  const P = [], U = [], I = [], n = rings.length;
  rings.forEach((r, j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.push(r[1] * Math.sin(a), r[0], r[2] * Math.cos(a) - (r[3] || 0)); U.push(i / seg, j / (n - 1)); } });
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; rings.forEach((_, j) => { const a = j * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }); return g;
}
export function person() {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const add = (g, m, to = body, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); to.add(q); return q; };
  // veshti: cloth with a gold border, bent by the legs while walking
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,110,90,${.03 + .07 * Math.random()})`; g.fillRect(Math.random() * 512, 0, 2 + Math.random() * 7, 256); }
  g.fillStyle = '#b98d2f'; g.fillRect(0, 236, 512, 13); g.fillStyle = '#7d1f2a'; g.fillRect(0, 231, 512, 4); g.fillStyle = '#b98d2f'; g.fillRect(372, 0, 12, 256); g.fillStyle = '#7d1f2a'; g.fillRect(386, 0, 4, 256);
  const ct = new T.CanvasTexture(c); ct.colorSpace = T.SRGBColorSpace; ct.anisotropy = 4;
  const rings = []; for (let j = 0; j <= 14; j++) { const t = j / 14; rings.push([.28 + t * 3.05, .60 - .02 * t + .05 * Math.sin(t * 3.1) - .03 * (1 - t), .43 + .02 * t + .03 * Math.sin(t * 3.1)]); }
  const cloth = new T.MeshStandardMaterial({ map: ct, roughness: .85, side: T.DoubleSide, envMapIntensity: .5 }), skirt = add(loft(rings, 40), cloth), base = skirt.geometry.attributes.position.array.slice();
  // shirt, neck, head
  add(loft([[2.72, .70, .56], [2.95, .685, .545], [3.2, .65, .50], [3.5, .60, .44], [3.85, .60, .42, .01], [4.2, .68, .45, .02], [4.45, .71, .43, .01], [4.62, .66, .37], [4.74, .46, .29, -.01], [4.82, .25, .23, -.01], [4.88, .22, .22, -.01]]), SHIRT);
  add(loft([[4.86, .225, .225], [4.93, .235, .235], [4.98, .215, .215], [4.94, .19, .19]]), SHIRT, body, 0, -.02, 0);
  add(loft([[4.7, .19, .2, -.02], [4.95, .175, .185, 0], [5.15, .18, .2, .02]]), SKIN);
  const head = new T.Group(); head.position.set(0, 5.38, -.04); body.add(head);
  add(loft([[-.36, .04, .05, .12], [-.33, .13, .15, .1], [-.22, .22, .25, .05], [-.05, .27, .315, .02], [.12, .285, .335], [.26, .265, .315], [.37, .2, .24], [.44, .09, .11], [.455, .001, .001]]), SKIN, head);
  const hair = add(loft([[-.2, .2, .2, -.12], [-.1, .262, .25, -.1], [.05, .292, .29, -.075], [.18, .302, .33, -.035], [.31, .272, .325, -.01], [.42, .19, .23], [.49, .085, .1], [.5, .001, .001]]), HAIR, head); hair.scale.set(1.02, 1.02, 1.02);
  for (const s of [-1, 1]) add(new T.SphereGeometry(.075, 10, 8).scale(.55, 1.15, .8), SKIN, head, s * .285, -.03, .02); add(new T.SphereGeometry(.055, 8, 8).scale(.8, 1.1, 1.2), SKIN, head, 0, -.05, -.335);
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 8; const sg = sc.getContext('2d'); sg.fillStyle = '#f3efe2'; sg.fillRect(0, 0, 64, 8); sg.fillStyle = '#b98d2f'; for (const x of [13, 45]) sg.fillRect(x - 2, 0, 7, 8); const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace; const SILK = M('#ffffff', .7); SILK.map = st;
  // folded silk cloth over the left shoulder
  add(loft([[0, .19, .03], [1.35, .17, .03]], 24), SILK, body, -.40, 3.2, .49).rotation.x = .055; add(loft([[0, .195, .036], [.13, .193, .036]], 24), GOLD, body, -.40, 3.2, .495);
  add(loft([[0, .18, .028], [1.2, .17, .028]], 24), SILK, body, -.40, 3.35, -.47).rotation.x = -.05; add(new T.TorusGeometry(.40, .1, 8, 14, Math.PI).scale(.35, .42, 1.05).rotateY(Math.PI / 2).scale(1, 1, 1), M('#f3efe2', .7), body, -.40, 4.52, 0);
  // arms: shoulder and elbow
  const arm = s => {
    const a = new T.Group(); a.position.set(s * .66, 4.46, 0); a.rotation.z = s * .10; body.add(a); add(new T.SphereGeometry(.205, 14, 12), SHIRT, a, 0, 0, 0); add(loft([[-.86, .195, .2], [-.4, .19, .205], [0, .2, .205]], 16), SHIRT, a); add(loft([[-.9, .2, .205], [-.84, .203, .208]], 16), GOLD, a); add(loft([[-1.08, .125, .13], [-.8, .14, .145]], 14), SKIN, a);
    const e = new T.Group(); e.position.y = -1.05; a.add(e); add(new T.SphereGeometry(.128, 10, 10), SKIN, e); add(loft([[-.92, .075, .085], [-.5, .108, .112], [0, .125, .13]], 14), SKIN, e); add(new T.SphereGeometry(.13, 12, 10).scale(.55, 1.45, .95), SKIN, e, 0, -1.07, -.01); add(new T.SphereGeometry(.05, 8, 8).scale(.9, 2, .9), SKIN, e, -s * .05, -1.02, -.11); if (s < 0) add(new T.TorusGeometry(.088, .022, 8, 16).rotateX(Math.PI / 2), GOLD, e, 0, -.86, 0); return [a, e];
  }, L = arm(-1), R = arm(1);
  // feet with sandals
  const foot = s => { const f = new T.Group(); f.position.set(s * .23, 0, 0); body.add(f); add(new T.SphereGeometry(.16, 12, 10).scale(.85, .62, 1.95), SKIN, f, 0, .14, -.1); add(loft([[.1, .12, .13, -.03], [.5, .13, .14, -.03]], 12), SKIN, f); add(new T.BoxGeometry(.29, .07, .74), M('#4a2c1c', .7), f, 0, .04, -.1); add(new T.TorusGeometry(.145, .03, 6, 12, Math.PI), M('#4a2c1c', .7), f, 0, .1, -.26); return f; }, FL = foot(-1), FR = foot(1);

  // shadow: the same body pressed flat on the ground along the sun's direction
  const sh = new T.MeshBasicMaterial({ color: 0x0b0d12, transparent: true, opacity: .46, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const parts = []; body.traverse(o => { if (o.isMesh) parts.push(o); }); const shadow = new T.Group(); parts.forEach(p => { const q = new T.Mesh(p.geometry, sh); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = 3; shadow.add(q); });
  const flat = new T.Matrix4().set(1, -.62 / .78, 0, 0, 0, 0, 0, 0, 0, .12 / .78, 1, 0, 0, 0, 0, 1), m4 = new T.Matrix4();
  let ph = 0, amp = 0; const P = skirt.geometry.attributes.position;
  return {
    root, shadow,
    slant(dx, dz, o) { flat.elements[4] = dx; flat.elements[6] = dz; sh.opacity = o; },
    sit(v) {                                      // on a vehicle: legs belong to the vehicle, arms reach forward
      for (const o of [skirt, FL, FR]) o.visible = !v; parts.forEach((p, i) => { let q = p, on = true; while (q && q !== root) { on = on && q.visible; q = q.parent; } shadow.children[i].visible = on; });
      if (!v) { root.rotation.x = 0; for (const A of [L, R]) A[0].rotation.z = A === L ? -.10 : .10; }
    },
    ride(v, x, y, h, t) {
      const c = Math.cos(h), s = Math.sin(h), b = v.bob ? v.bob.position.y : 0; root.position.set(x + v.seat[0] * c - v.seat[2] * s, v.seat[1] + b, -y + v.seat[0] * s + v.seat[2] * c); root.rotation.y = -h; body.position.y = 0; body.rotation.set(0, 0, 0); head.rotation.x = .02 * Math.sin(t * .9);
      for (const A of [L, R]) { A[0].rotation.x = v.arms[0]; A[1].rotation.x = v.arms[1]; } root.updateMatrixWorld(true); parts.forEach((p, i) => { m4.copy(flat).multiply(p.matrixWorld); m4.elements[13] = .11; const q = shadow.children[i]; q.matrix.copy(m4); });
    },
    step(dt, speed, ground) {                     // speed in feet per second, minus = backwards
      const want = Math.min(1, Math.abs(speed) / 5); amp += (want - amp) * Math.min(1, dt * 7); ph += dt * speed / 5 * 6.1;
      const s = Math.sin(ph), k = amp, stride = .62 * k, l = s * stride, lift = q => Math.max(0, q) * .2 * k, t = performance.now() / 1000;
      FL.position.z = -l; FR.position.z = l; FL.position.y = lift(Math.cos(ph)); FR.position.y = lift(-Math.cos(ph)); FL.rotation.x = -.32 * k * Math.cos(ph + .5); FR.rotation.x = .32 * k * Math.cos(ph + .5);
      body.position.y = k * .05 * Math.abs(Math.cos(ph)) - .03 * k; body.rotation.z = .012 * k * Math.cos(ph); body.rotation.x = -.025 * k; head.rotation.x = .02 * Math.sin(t * .9);
      for (const [A, d] of [[L, -1], [R, 1]]) { A[0].rotation.x = d * -s * .5 * k + .02 * Math.sin(t * 1.3); A[1].rotation.x = .16 + .22 * k + d * -s * .16 * k; }
      for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], q = 1 - Math.min(1, (y - .28) / 2.9), w = Math.pow(q, 1.25), side = Math.tanh(x * 5), leg = -side * l; let dz = leg * w * 1.02; const front = z * (dz || 1) > 0 ? 1 : .55; P.array[i * 3 + 2] = z + dz * front * .95 + .02 * k * w * Math.sin(ph * 2 + x * 6); P.array[i * 3] = x * (1 + .05 * k * w * Math.abs(s)); } P.needsUpdate = true; skirt.geometry.computeVertexNormals();
      root.position.y = ground; root.updateMatrixWorld(true); parts.forEach((p, i) => { const q = shadow.children[i]; m4.makeTranslation(0, -ground, 0).premultiply(flat); m4.multiply(p.matrixWorld); m4.elements[13] = 0; q.matrix.makeTranslation(0, ground + .07, 0).multiply(m4); });
    }
  };
}
