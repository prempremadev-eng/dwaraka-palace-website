// The venue as it really is, without decoration. Units are feet.
// World: X to the hall, Y to the sea, Z up. three.js: (X, Z, -Y)
import * as T from './three.module.min.js';
import { centre } from './build.js';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * rnd();
export const solids = [];                       // things you cannot walk through: [x0,x1,y0,y1,height]
const solid = (x0, x1, y0, y1, h = 10) => solids.push([x0, x1, y0, y1, h]);

/* ---------- textures ---------- */
const loader = new T.TextureLoader();
let aniso = 4;
function photo(name, onload) {
  const t = loader.load('tex/' + name, onload); t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function canvas(w, h, draw, rep = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const speckle = (base, amp, n = 5000) => canvas(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const r = rr(.5, 9), a = amp * rnd() / (1 + r * .6); g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    const x = rnd() * w, y = rnd() * h; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -9 || x + dx > w + 9 || y + dy < -9 || y + dy > h + 9) continue; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
  }
}, true);
const frondTex = (dark, light) => canvas(256, 512, (g, w, h) => {
  for (let i = 0; i < 74; i++) {
    const t = i / 73, y = h - 14 - t * (h - 40), L = w * .48 * Math.sin(Math.PI * Math.min(1, .16 + t * .9)) ** .6;
    for (const s of [-1, 1]) {
      g.strokeStyle = rnd() < .5 ? dark : light; g.lineWidth = rr(3.4, 5.4); g.beginPath(); g.moveTo(w / 2, y);
      g.quadraticCurveTo(w / 2 + s * L * .55, y - L * .22, w / 2 + s * L, y - L * rr(.28, .5)); g.stroke();
    }
  }
  g.strokeStyle = '#8c8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 24); g.stroke();
});
const leafTex = (cols, n = 95, size = 20) => canvas(256, 256, (g, w, h) => {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 102; g.save(); g.translate(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); g.rotate(rnd() * 6.28);
    g.fillStyle = cols[Math.floor(rnd() * cols.length)]; const s = size * rr(.7, 1.25); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .62, s, 0); g.quadraticCurveTo(0, s * .62, -s, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,210,.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore();
  }
});

/* ---------- geometry collected per material, then joined into one mesh each ---------- */
const bins = new Map();
function add(mat, geo, o = {}) { if (!bins.has(mat)) bins.set(mat, { list: [], ...o }); bins.get(mat).list.push(geo); }
function join(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, i = 0;
  for (const g of list) {
    const n = g.attributes.position.count, c = centre(g); for (let k = 0; k < n; k++) C.set([c.x, c.y, c.z], (v + k) * 3); P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); U.set(g.attributes.uv.array, v * 2);
    if (g.index) for (const q of g.index.array) I[i++] = q + v; else for (let q = 0; q < n; q++) I[i++] = q + v; v += n; g.dispose();
  }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('uv', new T.BufferAttribute(U, 2)); r.setAttribute('aPc', new T.BufferAttribute(C, 3)); r.setIndex(new T.BufferAttribute(I, 1)); return r;
}
// box with texture laid in feet (tu x tv feet per repeat)
function box(mat, x0, x1, y0, y1, z0, z1, tu = 8, tv = tu) {
  const w = x1 - x0, d = y1 - y0, h = z1 - z0, g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; u.setXY(i, u.getX(i) * S[f][0] / tu, u.getY(i) * S[f][1] / tv); }
  g.translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2); add(mat, g); return g;
}
// flat area on the ground, from a list of [x,y]
function flat(mat, pts, z, tu, rot = 0) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), g = new T.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv, c = Math.cos(rot), q = Math.sin(rot);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); u.setXY(i, (x * c + y * q) / tu, (y * c - x * q) / tu); }
  g.rotateX(-Math.PI / 2); g.translate(0, z, 0); add(mat, g);
}
const area = (mat, x0, x1, y0, y1, z, tu) => flat(mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, tu);
const oval = (cx, cy, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * 6.2832), cy + ry * Math.sin(i / n * 6.2832)]);
function bar(mat, a, b, r, seg = 6) {           // round bar between two world points
  const A = new T.Vector3(a[0], a[2], -a[1]), B = new T.Vector3(b[0], b[2], -b[1]), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); add(mat, g);
}
const obj = new T.Object3D();
function inst(geo, mat, list, cast = true) {    // list: [x,y,z,scale,turn,(tilt)]
  const m = new T.InstancedMesh(geo, mat, list.length);
  list.forEach((p, i) => { obj.position.set(p[0], p[2], -p[1]); const s = p[3] ?? 1; Array.isArray(s) ? obj.scale.set(...s) : obj.scale.setScalar(s); obj.rotation.set(p[5] || 0, p[4] || 0, 0); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); });
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; return m;
}

/* ---------- plants ---------- */
function crown(n, len, wid, up, droop) {        // ring of bent leaves
  const list = [], S = 7;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + rr(-.15, .15), e0 = up - (up + droop * .35) * (k / n) + rr(-.08, .08), L = len * rr(.85, 1.08), P = [], N = [], U = [], I = [];
    let r = .15, z = 0, e = e0; const step = L / S, bend = droop / S * rr(.8, 1.2), ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i <= S; i++) {
      const t = i / S, W = wid / 2;
      for (const s of [-1, 0, 1]) { const dz = -Math.abs(s) * W * .42; P.push(ca * r - sa * s * W * .9, z + dz, -(sa * r + ca * s * W * .9)); N.push(-Math.sin(e) * ca * .4 - sa * s * .25, .9, Math.sin(e) * sa * .4 - ca * s * .25); U.push(.5 + s * .5, t); }
      if (i) { const q = i * 3; for (const j of [0, 1]) I.push(q - 3 + j, q - 2 + j, q + j, q - 2 + j, q + 1 + j, q + j); }
      r += Math.cos(e) * step; z += Math.sin(e) * step; e -= bend;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); list.push(g);
  }
  return join(list);
}
function trunk(h, r0, r1, lean) {
  const g = new T.CylinderGeometry(r1, r0, h, 9, 10, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + .5; p.setX(i, p.getX(i) + lean * t * t); p.setY(i, t * h); } g.computeVertexNormals(); return g;
}
function bush(n, card, R, H, base = 0) {        // cards spread over a rounded body, lit as one round shape
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, c = rr(-.75, 1), s = Math.sqrt(1 - c * c), q = rr(.72, 1), d = new T.Vector3(s * Math.cos(a), c, s * Math.sin(a)), g = new T.PlaneGeometry(card, card);
    g.rotateZ(rnd() * 6.28); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.clone().add(new T.Vector3(rr(-.5, .5), rr(-.3, .5), rr(-.5, .5))).normalize()));
    g.translate(d.x * R * q, base + H * .5 + d.y * H * .5 * q, d.z * R * q); const N = g.attributes.normal; for (let k = 0; k < 4; k++) N.setXYZ(k, d.x, d.y * .8 + .45, d.z); list.push(g);
  }
  return join(list);
}

/* ---------- the place ---------- */
export function build(scene, renderer, phone) {
  aniso = Math.min(phone ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const M = (o) => new T.MeshStandardMaterial({ roughness: .9, metalness: 0, envMapIntensity: .55, ...o });
  const plaster = speckle('#f2f0ec', .05), rough = speckle('#e9e6df', .11, 7000);
  const peach = M({ color: '#e3b597', map: plaster }), peach2 = M({ color: '#edc6ab', map: plaster }), peachDk = M({ color: '#b98a70', map: plaster });
  const white = M({ color: '#e9e6df', map: plaster }), oldWhite = M({ color: '#d7d5cc', map: rough }), steel = M({ color: '#eceae4', roughness: .5 }), grey = M({ color: '#a7a093', map: rough }), dark = M({ color: '#1b1718', roughness: .4 });
  const kal = M({ map: photo('kal.jpg'), color: '#f1ece6' }), kalRed = M({ map: photo('kal.jpg'), color: '#d27a74' }), pul = M({ map: photo('pul.jpg'), color: '#e4f0c8', roughness: 1 }), sengal = M({ map: photo('sengal.jpg'), color: '#ffe9cf' });
  const conc = M({ color: '#b5ab9c', map: rough }), tar = M({ color: '#5d5b59', map: rough }), sand = M({ color: '#d9c39b', map: rough, roughness: 1 }), soil = M({ color: '#69713f', map: rough, roughness: 1 });
  const red = M({ color: '#b3402f', map: rough }), carpet = M({ color: '#bd3a3a', map: rough, roughness: 1 }), granite = M({ color: '#37393b', map: rough, roughness: .3, envMapIntensity: 1 }), blueDoor = M({ color: '#5b84a0', roughness: .6 }), wood = M({ color: '#7b5138', map: rough });
  const tan = M({ color: '#b5a074', roughness: .55, map: plaster }), tanLo = M({ color: '#8d7c59', roughness: .6, map: plaster }), tint = M({ color: '#3a2b33', roughness: .12, metalness: .55, envMapIntensity: 1.5 }), shutter = M({ color: '#2e7f75', roughness: .8 });
  const pachai = M({ map: photo('pachai.jpg'), color: '#eaf5cf', roughness: 1 }), veli = M({ map: photo('veli.jpg'), color: '#ffffff', roughness: 1 }), veliTop = M({ map: photo('pachai.jpg'), color: '#9fb07c', roughness: 1 });
  const thotti = M({ map: photo('thotti2.jpg'), color: '#fffaf0', emissive: '#ffffff', emissiveIntensity: .5 }); thotti.emissiveMap = thotti.map;
  const cut = { side: T.DoubleSide, alphaTest: .42, roughness: .85, envMapIntensity: .3 };
  const fr1 = M({ map: frondTex('#4f6f2c', '#86a04a'), ...cut }), fr2 = M({ map: frondTex('#3d5c2a', '#6f8a45'), ...cut });
  const lf1 = M({ map: leafTex(['#2f4a1f', '#415f27', '#557632', '#37552a']), ...cut }), lf2 = M({ map: leafTex(['#7f9c2e', '#a9b93a', '#5c8030', '#c9c746'], 110, 15), ...cut }), lf3 = M({ map: leafTex(['#3f6b25', '#5d8c30', '#7aa63c', '#2f5520'], 130, 14), ...cut });
  const bark = M({ color: '#8a7a66', map: canvas(64, 256, (g, w, h) => { g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { g.fillStyle = `rgba(60,46,34,${rr(.10, .30)})`; g.fillRect(0, y + rr(-1, 1), w, rr(1.5, 4)); } }, true) });

  /* ground */
  area(soil, -420, 420, -420, 108, -.12, 9);
  area(tar, -420, 420, -264, -241, -.02, 14); area(conc, -420, 420, -241, -233, -.01, 11);
  area(conc, -128, 60, -233, -176, 0, 13);
  area(kal, -50, 18, -176, 106, .01, 6); area(kal, -128, -50, -176, -98, .01, 6); area(kal, 18, 62, -176, -78, .01, 6);
  area(grey, -3.2, -2.5, -176, 104, .03, 6); area(grey, -50, 8, -46.4, -45.8, .03, 6); area(grey, -50, 8, 43, 43.6, .03, 6);
  for (const [x, y, w, d] of [[-34, -60, 11, 8], [-14, -58, 11, 8], [-36, -10, 10, 8], [-17, 18, 10, 7], [-33, 44, 12, 9], [-12, 62, 13, 9], [-4, 84, 10, 7], [-36, 78, 11, 8]]) area(kalRed, x - w / 2, x + w / 2, y - d / 2, y + d / 2, .035, 6);
  area(kalRed, -7.4, -5.9, -172, -78, .035, 6); for (const y of [-158, -140, -122, -104]) area(kalRed, -5.9, 7, y, y + 1.2, .035, 6);

  area(sand, -420, 420, 106, 232, -.1, 17);

  /* main gate */
  for (const [a, b] of [[-119, -116], [-95.5, -92.5]]) { box(granite, a, b, -234, -231, 0, 16.6, 5); solid(a, b, -234, -231, 16); }
  const sign = (txt, sub, bg, ink) => canvas(1024, 170, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.font = '700 92px Georgia, serif'; g.fillText(txt, w / 2, sub ? 96 : 116); if (sub) { g.font = 'italic 34px Georgia, serif'; g.fillText(sub, w / 2, 146); } });
  const sgn = tex => { const m = M({ map: tex, roughness: .6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .02 }); m.userData = { eve: .12, night: .55 }; return m; };
  const board = (tex, back) => { const m = new T.Mesh(new T.PlaneGeometry(23.4, 3.9), sgn(tex)); m.position.set(-105.75, 14.4, back ? 231.35 : 233.65); if (back) m.rotation.y = Math.PI; scene.add(m); };
  box(white, -117.4, -94, -233.5, -231.5, 12.4, 16.4); board(sign('DWARAKA PALACE', 'Seaside celebrations & memories', '#f4f3ef', '#27569a')); board(sign('THANK YOU', '', '#5a3a30', '#f5ead9'), true);
  for (const [a, b] of [[-420, -119], [-92.5, 420]]) { box(oldWhite, a, b, -233.2, -232, 0, 6.6, 9); box(red, a, b, -233.5, -231.7, 6.6, 7.1, 9); solid(a, b, -233.5, -231.7, 7); }

  /* the main road: stepped wall, second pillars, brick flower bed, poles, parked vehicles, houses opposite */
  const slab = M({ color: '#77797a', map: rough }), brick = M({ color: '#a4553c', map: rough }), line = M({ color: '#f1f0ea', roughness: .8 }), pole = M({ color: '#8c8a84', map: rough }), wire = M({ color: '#1c1d20' }), house = [M({ color: '#d9cdb6', map: plaster }), M({ color: '#b9c3c4', map: plaster }), M({ color: '#d6b49b', map: plaster })];
  box(granite, -129, -126, -234, -231, 0, 14.6, 5); box(granite, -85.6, -82.6, -234, -231, 0, 14.6, 5); box(oldWhite, -126, -119, -233, -232.6, .4, 9.2, 9); box(dark, -126, -119, -233.1, -232.5, 9.2, 9.5); box(slab, -92.5, -85.6, -233.2, -232, 7.1, 11.6, 7); solid(-129, -126, -234, -231, 14); solid(-85.6, -82.6, -234, -231, 14);
  for (const [a, b] of [[-420, -129], [-82.6, 420]]) { box(slab, a, b, -233, -232.1, 7.1, 11.4, 7); for (let x = a + 6; x < b - 14; x += 26) { box(oldWhite, x, x + 13, -233.3, -232, 6.6, 8.7, 9); box(red, x - .5, x + 13.5, -233.6, -231.8, 8.7, 9.2, 9); box(red, x - .5, x, -233.6, -231.8, 6.6, 8.7, 9); box(red, x + 13, x + 13.5, -233.6, -231.8, 6.6, 8.7, 9); } }
  { const p = [...Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (.5 + i / 12); return [-143 + 3.4 * Math.cos(t), -237.4 - 3.4 * Math.sin(t) * -1]; }), ...Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (-.5 + i / 12); return [-130 + 3.4 * Math.cos(t), -237.4 + 3.4 * Math.sin(t)]; })]; flat(soil, oval(-136.5, -237.4, 9.6, 3.2), 2.2, 5); p.forEach((q, i) => { const n = p[(i + 1) % p.length]; for (const z of [.45, 1.25, 2.05]) bar(brick, [q[0], q[1], z], [n[0], n[1], z], .47, 6); }); solid(-147, -126, -241, -234, 3); }
  box(slab, -82, 60, -238.4, -237.9, 0, .8, 7); flat(soil, [[-82, -237.9], [60, -237.9], [60, -233.5], [-82, -233.5]], .5, 6); solid(-82, 60, -238.4, -233, 1);
  area(line, -420, -119, -242.6, -242.1, .0, 6); area(line, -92, 420, -242.6, -242.1, .0, 6); for (let x = -400; x < 400; x += 22) area(line, x, x + 9, -252.8, -252.4, .0, 6);
  box(oldWhite, -420, 420, -271, -270, 0, 5.4, 9); solid(-420, 420, -271, -268.5, 5);
  for (const [i, x, w, h] of [[0, -230, 44, 30], [1, -176, 38, 41], [2, -52, 42, 34], [0, 6, 40, 45], [1, 62, 46, 28]]) { box(house[i], x, x + w, -330, -298, 0, h); box(grey, x - .6, x + w + .6, -330.6, -297.4, h, h + 1.2); for (let z = 5; z < h - 5; z += 11) for (let q = x + 5; q < x + w - 5; q += 10) { box(tint, q, q + 5, -298.1, -297.8, z, z + 5); box(white, q - .5, q + 5.5, -297.9, -296.4, z - .6, z - .2); } }
  const poles = [-190, -80, 22]; for (const x of poles) { bar(pole, [x, -240, 0], [x, -240, 29], .42, 8); bar(pole, [x, -242.4, 27], [x, -237.6, 27], .16); solid(x - .6, x + .6, -240.6, -239.4, 29); } for (const [a, b] of [[-300, -190], [-190, -80], [-80, 22], [22, 140]]) for (const d of [-2.2, 0, 2.2]) { let q = null; for (let i = 0; i <= 10; i++) { const t = i / 10, n = [a + (b - a) * t, -240 + d, 27.2 - 3.4 * 4 * t * (1 - t)]; if (q) bar(wire, q, n, .045, 4); q = n; } }
  { // a three-wheeler and a covered car standing at the far side
    const yl = M({ color: '#e3b21c', roughness: .4 }), gn = M({ color: '#1d3b2c', roughness: .5 }), cov = M({ color: '#b9bbbd', roughness: .55, side: T.DoubleSide }), ax = -96, ay = -264.5; box(yl, ax - 4, ax + 3.4, ay - 2, ay + 2, 1.2, 2.9); box(yl, ax - 4, ax - 3.6, ay - 2, ay + 2, 2.9, 5.2); box(gn, ax - 4.1, ax + 3, ay - 2.1, ay + 2.1, 5.2, 5.8); box(tint, ax + 2.7, ax + 2.9, ay - 1.8, ay + 1.8, 2.9, 5.2); for (const [x, y] of [[-2.8, -1.8], [-2.8, 1.8], [3, 0]]) bar(dark, [ax + x, ay + y - .25, .85], [ax + x, ay + y + .25, .85], .85, 16); solid(ax - 4, ax + 4, ay - 2, ay + 2, 5);
    const g = new T.SphereGeometry(1, 28, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = (v, k) => Math.sign(v) * Math.abs(v) ** k; p.setXYZ(i, e(x, .55) * 7.3, Math.max(0, .1 + e(y, .7) * (3.1 + 1.7 * Math.exp(-((e(x, .55) * 7.3 + .6) ** 2) / 12))), e(z, .5) * 3 + .08 * Math.sin(x * 40)); } g.computeVertexNormals(); g.translate(-72, 0, 264.5); add(cov, g); solid(-79.5, -64.5, -267.5, -261.5, 5); }

  /* first building you meet (guest block, not the hall) */
  const X0 = -103, X1 = -49.6;
  box(peach, -100.5, -49.9, -113, -98, 0, 33.2); box(grey, -101, X1, -114.5, -98, 33.2, 36.8, 12); box(tint, -98, -51.7, -114.1, -113, 14, 33.2);
  for (let i = 0; i <= 12; i++) box(dark, -98 + i * 3.86 - .08, -98 + i * 3.86 + .08, -114.3, -114, 14, 33.2); for (const z of [17.5, 20.6, 23.6, 26.5, 30]) box(dark, -98, -51.7, -114.28, -114, z - .1, z + .1);
  for (let i = 0; i < 9; i++) box(white, -84 + i * 3.4, -81.4 + i * 3.4, -111, -108, 36.8, 39.6);
  const slot = (x, y) => { const s = new T.Shape(); s.moveTo(-.95, 6); s.lineTo(.95, 6); s.lineTo(.95, 20); s.absarc(0, 20, .95, 0, Math.PI); const g = new T.ShapeGeometry(s); g.translate(x, 0, -y); add(dark, g); };
  for (const [a, b, s] of [[X0, -88.4, [-97.6, -92.4]], [-64.3, X1, [-60.2, -54.2]]]) { box(peach, a, b, -121, -111, 0, 24.2); box(peach2, a - .6, b + .6, -121.7, -111, 24.2, 25); s.forEach(x => slot(x, -121.06)); }
  box(peach2, -92.2, -57.9, -133.7, -113, 13.6, 14.4); box(peach, -91.5, -58.6, -133, -113, 11.6, 13.6); box(peach, -91.3, -58.8, -132.7, -113, 14.4, 17.7);
  for (const x of [-91.3, -88.1, -64.2, -61]) for (const y of [-132.8, -121.5]) { box(peach, x, x + 2.2, y, y + 1.9, 2, 11.7); box(granite, x - .1, x + 2.3, y - .1, y + 2, 0, 2); }
  box(tint, -87.5, -62.6, -113.2, -113, 0, 11.6); box(granite, -86, -64, -132.6, -130.6, 0, 1.5); solid(X0, X1, -121, -98, 36); solid(-91.5, -58.6, -133, -121, 17);
  for (const z of [5]) { const g = new T.ShapeGeometry((() => { const s = new T.Shape(); s.moveTo(-1.1, z); s.lineTo(1.1, z); s.lineTo(1.1, 21); s.absarc(0, 21, 1.1, 0, Math.PI); return s; })()); g.rotateY(Math.PI / 2); g.translate(-49.5, 0, 117.5); add(dark, g); }
  // tall side wall along the lane
  box(peach, -60.6, X1, -98, -48, 0, 56.6); box(peach2, -61, X1 + .6, -98.4, -47.6, 56.6, 57.6); box(peach, -66, -60.6, -94, -48, 0, 55.6); box(peach, -58, X1 + .1, -116.6, -98, 0, 35.3); box(peach2, -58, X1 + 1, -117.2, -97.5, 35.3, 36.4);
  for (const [a, b] of [[-115.2, -107.1], [-103.3, -98.5]]) box(tint, X1 - .2, X1 + .25, a, b, 0, 35);
  const win = (y0, y1, z0, z1) => { box(white, X1 - .2, X1 + .12, y0 - .3, y1 + .3, z0 - .3, z1 + .3); box(tint, X1 - .2, X1 + .18, y0, y1, z0, z1); };
  for (const z of [12.2, 23, 34.6, 46.6]) win(-93.6, -87.2, z - .65, z + .65); for (const z of [23.5, 35.5, 47.5]) win(-56.5, -52.2, z - 2.6, z + 2.6);
  box(peach, -56, X1, -49, -28, 0, 20.5); win(-46.6, -43.4, 8.6, 10.2); win(-38.6, -35.4, 8.6, 10.2); solid(-70, X1, -117, -28, 57);

  /* long building with arches and the green wall */
  const arch = (z0, zs, za, w) => {
    const h = new T.Path(), n = 34, side = s => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, x = u * u * w + 2 * u * t * w * .92, z = u * u * zs + 2 * u * t * (zs + (za - zs) * .72) + t * t * za, c = t < .97 ? Math.abs(Math.sin(t * Math.PI * 5.5)) * .42 : 0; return [s * Math.max(0, x - c), z - c * .5 * t]; });
    const R = side(1), Lf = side(-1).reverse(); h.moveTo(-w, z0); h.lineTo(w, z0); R.forEach(p => h.lineTo(...p)); Lf.forEach(p => h.lineTo(...p)); h.lineTo(-w, z0); return h;
  };
  const BAY = 12.8, NB = 7, Y0 = -28;
  for (let i = 0; i < NB; i++) {
    const s = new T.Shape(); s.moveTo(-BAY / 2, 0); s.lineTo(BAY / 2, 0); s.lineTo(BAY / 2, 40); s.lineTo(-BAY / 2, 40); s.lineTo(-BAY / 2, 0);
    s.holes.push(arch(15.6, 20.6, 25.2, 4.1), arch(28, 32.6, 37, 4.1)); const g = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 4 }), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) / 8, u.getY(k) / 8);
    const y = Y0 + BAY * (i + .5); g.rotateY(Math.PI / 2); g.translate(-52.5, 0, -y); add(peach, g);
    box(peach2, -51.1, -50.3, y - BAY / 2 - .7, y - BAY / 2 + .7, 14, 41.4);
    for (const z of [15.6, 28]) { box(M2glass(), -51.9, -51.8, y - 4.1, y + 4.1, z, z + 2.9); box(steel, -51.95, -51.75, y - 4.1, y + 4.1, z + 2.9, z + 3.05); box(tint, -57.2, -57, y - 2.6, y + 2.6, z, z + 7); }
    for (let k = 0; k < 6; k++) box(peach2, -51.1, -50.2, y - 5.6 + k * 2.1, y - 4.8 + k * 2.1, 38.4, 39.8);
  }
  function M2glass() { return rail; }
  box(peachDk, -58.2, -57.2, Y0, 62, 0, 40); for (const z of [14.6, 27]) box(peach2, -57.2, -51.1, Y0, 62, z, z + 1); box(peach, -57.2, -51, Y0, 62, 39.4, 40.2); box(peach2, -58, -50, Y0, 62, 40, 41.4); box(peach, -90, -58.2, Y0, 62, 0, 38);
  box(pachai, -51.2, -49.9, Y0, 61.6, 1, 14.2, 11, 8.5); solid(-90, -48.2, Y0, 62, 41);
  for (let y = -48; y < 60; y += 4.1) box(red, -49.8, -48.2, y, y + 3.8, 0, 1.25, 4);

  /* tower block at the sea end */
  box(peach, -54, -27, 62, 97, 0, 41); box(peach2, -54.6, -26.4, 61.4, 97.6, 41, 42.4); solid(-60, -27, 62, 97, 42);
  for (const x of [-54, -28.4]) box(peach2, x, x + 1.6, 61.7, 62, 0, 41); box(peach2, -27.2, -26.6, 62, 63.6, 0, 41); box(peach2, -27.2, -26.6, 95.4, 97, 0, 41);
  box(blueDoor, -43.5, -37, 61.75, 62, 0, 8.6); box(blueDoor, -27, -26.75, 87, 93, 0, 8.6); for (const y of [67, 74]) { box(white, -27, -26.8, y - .3, y + 3.3, 0, 7.4); box(wood, -27, -26.7, y, y + 3, 0, 7); }
  for (const z of [17, 29]) for (const [a, b] of [[66, 78], [81, 93]]) { box(white, -27, -26.7, a - .5, b + .5, z - .5, z + 8.5); box(z > 20 || a > 80 ? shutter : tint, -27, -26.6, a, b, z, z + 8); box(steel, -26.5, -26.3, a, b, z + 2.6, z + 2.8); }
  for (const x of [-48, -36]) for (const y of [70, 86]) bar(steel, [x, y, 42], [x, y, 53 + (y > 80 ? 3 : 0)], .28); { const g = new T.BoxGeometry(17, .4, 21); g.rotateX(.17); g.translate(-42, 54.6, -78); add(grey, g); } box(shutter, -47, -42, 72, 80, 42.4, 46.5); box(grey, -40, -37, 73, 79, 42.4, 45.5);
  /* the wooden gate to the beach stands open, both halves swung outwards */ for (const [x, s] of [[-26.5, 1], [-13.1, -1]]) { box(wood, x - .2, x + .2, 96.3, 102.8, .25, 6.8, 3); for (const z of [1.4, 5.6]) box(dark, Math.min(x, x + s * .32), Math.max(x, x + s * .32), 96.3, 102.8, z, z + .3); solid(x - .4, x + .4, 96, 103, 7); } box(white, -13, -11.6, 95.6, 97, 0, 8);

  /* the mandapam */
  const HX = 17, HX1 = 100, HY0 = -70, HY1 = 38, RH = 19.6;
  box(tanLo, HX - .42, HX1 + .4, HY0 - .42, HY1 + .42, 20.2, 20.4);
  // the room itself comes from deco.js; these are its walls, open at the entrance (y 0..9)
  solid(16.7, 17.5, HY0, -41.6, 11); solid(16.7, 17.5, -32.4, 0, 11); solid(16.7, 17.5, 9.1, HY1, 11); solid(17, 21.8, -41.8, -41.5, 8); solid(17, 21.8, -32.5, -32.2, 8); /* the second glass door (y -41.6..-32.4) stands open too */ solid(17, 21.8, -.2, 0, 8); solid(17, 21.8, 9.1, 9.3, 8); solid(99, 100.6, HY0, HY1, 20); solid(17, 54, 37.6, 38.5, 11); solid(63, 100, 37.6, 38.5, 11);
  // the back door to the garden (x 54..63) stands open: two glass leaves swung outwards
  for (const x of [54, 63]) { box(rail, x - .05, x + .05, 38.1, 42.5, .3, 8.4); for (const y of [38.05, 42.4]) box(dark, x - .11, x + .11, y, y + .2, .05, 8.6); for (const z of [.05, 8.4]) box(dark, x - .11, x + .11, 38.05, 42.6, z, z + .22); bar(steel, [x + (x < 58 ? .3 : -.3), 41.9, 3.2], [x + (x < 58 ? .3 : -.3), 41.9, 5], .06); solid(x - .3, x + .3, 38, 42.6, 8.6); } solid(17, 41.6, HY0, -50, 13); solid(75.4, 100, HY0, -50, 13); solid(41.5, 75.5, HY0, -66.5, 13); solid(41.5, 75.5, HY0, -45.5, 3); solid(52.4, 64.6, -46, -43.8, 2.4);
  for (const y of [-28, -6, 16]) solid(23, 24.6, y - .8, y + .8, 13); for (const [a, b] of [[31.8, 53.7], [63.3, 85.2]]) { solid(a, b, -35, -1.6, 3.8); solid(a, b, 10.6, 30, 3.8); }
  // the real wall panels, straightened from our own photo (34.8 x 6.8 feet per repeat)
  const pt = photo('panel.jpg'), panel = M({ map: pt, color: '#fff3da', emissive: '#ffe9c4', emissiveMap: pt, emissiveIntensity: .55, roughness: .75 }); panel.userData = { eve: .5, night: .34 };
  const face = (w, x, y, turn) => { const g = new T.PlaneGeometry(w, 6.9), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, u.getX(k) * w / 34.8); g.rotateY(turn); g.translate(x, 16.75, -y); add(panel, g); };
  face(HY1 - HY0 + .7, HX - .35, (HY0 + HY1) / 2, -Math.PI / 2); face(HX1 - HX + .7, (HX + HX1) / 2, HY1 + .35, Math.PI); face(HX1 - HX + .7, (HX + HX1) / 2, HY0 - .35, 0);
  const fascia = M({ color: '#a79b78', emissive: '#a79b78', emissiveIntensity: .2, roughness: .6, map: plaster }); box(fascia, HX - .35, HX, HY0 - .35, HY1 + .35, 10.95, 13.3); box(fascia, HX - .35, HX1, HY1, HY1 + .35, 10.95, 13.3); box(fascia, HX - .35, HX1, HY0 - .35, HY0, 10.95, 13.3);
  for (let y = HY0 + 4; y < HY1; y += 12) box(dark, HX - .37, HX - .34, y - .03, y + .03, 10.95, 13.3); box(dark, HX - .38, HX - .3, HY0, HY1, 10.95, 11.1);
  box(M({ color: '#e6dfd6', emissive: '#e6dfd6', emissiveIntensity: .14, map: plaster }), HX - .25, HX, HY0, -50, 0, 11);
  // glass canopy on white steel arms
  const can = new T.MeshStandardMaterial({ color: '#bcd8d2', transparent: true, opacity: .42, roughness: .08, metalness: .1, envMapIntensity: 1.3, side: T.DoubleSide, depthWrite: false });
  const sheet = (p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(q => [q[0], q[2], -q[1]]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const m = new T.Mesh(g, can); m.receiveShadow = true; scene.add(m); };
  sheet([[HX, -71, 12.3], [HX, 38, 12.3], [7.6, 47.4, 11.5], [7.6, -71, 11.5]]); sheet([[HX, 38, 12.3], [100, 38, 12.3], [100, 47.4, 11.5], [7.6, 47.4, 11.5]]);
  const arm = (x, y, dx, dy) => { const L = 9, e = [x + dx * L, y + dy * L]; bar(steel, [x, y, 12.15], [...e, 11.35], .17); bar(steel, [x, y, 9.9], [x + dx * L * .62, y + dy * L * .62, 11.4], .15); bar(steel, [x + dx * 2.6, y + dy * 2.6, 10.6], [x + dx * 2.6, y + dy * 2.6, 11.9], .1); };
  for (let y = -68; y < 37; y += 6) arm(HX, y, -1, 0); for (let x = 20; x < 99; x += 6) arm(x, HY1, 0, 1); bar(steel, [HX, 38, 12.2], [8, 47, 11.4], .18);
  bar(steel, [7.6, -71, 11.45], [7.6, 47.4, 11.45], .14); bar(steel, [7.6, 47.4, 11.45], [100, 47.4, 11.45], .14); bar(steel, [12, -71, 11.85], [12, 43, 11.85], .09); bar(steel, [12, 43, 11.85], [100, 43, 11.85], .09); for (const x of [97, 66]) { box(white, x, x + .8, 46.4, 47.2, 0, 11.3); solid(x, x + .8, 46.4, 47.2, 11); }

  /* flower boxes with the palace name */
  const flowers = [], boxes = [];
  const row = (x0, y0, x1, y1) => {            // logo faces the yard side (left of the direction)
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 2.7), a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; boxes.push([x, y, 1, 1, a]); flowers.push([x + rr(-.3, .3), y + rr(-.3, .3), 1.7, rr(.8, 1.15), rnd() * 6]); }
    solid(Math.min(x0, x1) - 1, Math.max(x0, x1) + 1, Math.min(y0, y1) - 1, Math.max(y0, y1) + 1, 2);
  };
  row(8.6, -43.4, 8.6, -70.4); row(8.6, -1, 8.6, -33); row(8.6, 39, 8.6, 10); row(9, 66, 9, 52); row(9, 97, 9, 74); row(-25.4, 66, -25.4, 84);
  const pot = new T.BoxGeometry(2.6, 2, 1.9), pu = pot.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2; if (f !== 4 && f !== 5) pu.setXY(i, .03 + .06 * pu.getX(i), .05 + .1 * pu.getY(i)); } scene.add(inst(pot, thotti, boxes));
  scene.add(inst(bush(9, 1.1, .75, 1.0), lf3, flowers));
  const sp = new T.TextureLoader(T.DefaultLoadingManager).load('tex/sedi.png'); sp.colorSpace = T.SRGBColorSpace; sp.anisotropy = aniso; const sedi = M({ map: sp, side: T.DoubleSide, alphaTest: .45, emissive: '#ffffff', emissiveMap: sp, emissiveIntensity: .55, envMapIntensity: .3 });
  boxes.forEach(([x, y, , , a], i) => { for (const [off, turn, w] of [[.55, 0, 3], [-.45, 0, 3], [0, .75, 2.3], [0, -.75, 2.3]]) { const k = Math.floor(rnd() * 4), flip = rnd() < .5, g = new T.PlaneGeometry(w, 2.6), u = g.attributes.uv, N = g.attributes.normal; for (let q = 0; q < 4; q++) { const t = u.getX(q); u.setX(q, (k + .02 + .96 * (flip ? 1 - t : t)) / 4); N.setXYZ(q, 0, .9, .4); } g.translate(rr(-.2, .2), 1.3 + rr(-.12, .1), off); g.rotateY(turn); g.rotateY(a); g.translate(x, 1.9, -y); add(sedi, g); } });
  area(soil, 9.6, 12.4, -70, -43.4, .06, 6); area(soil, 9.6, 12.4, -33, -1, .06, 6); area(soil, 9.6, 12.4, 10, 38, .06, 6);

  /* lawn, paths, platform */
  area(kal, 10, 132, 38, 52.5, .015, 6); area(pul, 10, 132, 52.5, 104, .02, 6); flat(kal, [[10, 66.5], [10, 73.5], [22, 78], [40, 86], [70, 92], [104, 92], [132, 90], [132, 86], [104, 87.5], [71, 87], [43, 81.5], [25, 73.5]], .03, 6);
  area(sengal, 88, 98.4, 58, 82, .04, 5); area(sengal, 98, 124, 53, 60.4, .04, 5); box(grey, 98.4, 124, 60.4, 82, 0, 1.05, 5);
  const chk = M({ roughness: .45, map: canvas(256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#8f969c' : '#e6e6e2'; g.fillRect(i * 64, j * 64, 64, 64); } }, true) }); area(chk, 98.4, 124, 60.4, 82, 1.07, 4.2); solid(98.4, 124, 60.4, 82, 1);
  const hedge = (x0, x1, y0, y1, h) => { box(veli, x0, x1, y0, y1, 0, h, 8, h); area(veliTop, x0, x1, y0, y1, h + .02, 5); solid(x0, x1, y0, y1, h); const n = Math.round((x1 - x0 + y1 - y0) / 1.25); for (let i = 0; i < n; i++) tuft.push([rr(x0, x1), rr(y0, y1), h - .55, rr(.8, 1.2), rnd() * 6]); };
  const tuft = [];
  hedge(22, 53, 42.6, 45.6, 3); hedge(64, 84, 42.6, 45.6, 3); area(kal, 55, 62, 52.4, 84.5, .034, 6); hedge(-11, 132, 101, 104.5, 3.8); hedge(127, 130, 56, 98, 3.4); hedge(26, 42, -172, -168, 2.6); hedge(15, 60, -84, -81, 3);
  for (let i = 0; i < 26; i++) { const x = rr(-80, 40); tuft.push([x, rr(-237, -234.4), .2, rr(.9, 1.5), rnd() * 6]); } for (let i = 0; i < 14; i++) tuft.push([rr(-144, -129), rr(-239, -235.6), 1.9, rr(1, 1.6), rnd() * 6]);
  scene.add(inst(bush(9, 1.2, 1, 1), lf3, tuft));
  box(oldWhite, 132, 133, 36, 106, 0, 11, 10); for (let y = 38; y < 107; y += 9) box(oldWhite, 131.6, 133.4, y - .8, y + .8, 0, 13.8, 10); solid(131, 134, 36, 106, 11); box(oldWhite, 100, 132, 36, 37, 0, 11, 10); solid(100, 132, 35, 37.5, 11);

  /* parking side */
  box(white, 7, 17, -76.6, -75.8, 0, 7); solid(7, 20, -77, -70, 7); box(oldWhite, 62, 63, -232, -76, 0, 8, 10); solid(61.5, 64, -232, -70, 8); box(oldWhite, 17, 62, -77, -76, 0, 8, 10); solid(17, 62, -80, -76, 8);
  { const g = new T.CylinderGeometry(13, 13, 66, 18, 1, true, Math.PI - .82, 1.64); g.rotateX(Math.PI / 2); g.translate(27, 1.4, 125); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * 8); add(M({ color: '#eeebe2', side: T.DoubleSide, map: plaster }), g); }
  for (let y = -157; y <= -93; y += 16) for (const x of [18, 36]) { bar(steel, [x, y, 0], [x, y, 10.2], .28); solid(x - .5, x + .5, y - .5, y + .5, 10); }
  const car = (x, y, a, col) => {
    const body = M({ color: col, roughness: .28, metalness: .35, envMapIntensity: 1.1 }), G = new T.Group(), prof = (p, w, m, bev) => { const s = new T.Shape(p.map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -w / 2); const q = new T.Mesh(g, m); q.castShadow = true; G.add(q); };
    prof([[-6.2, 1.1], [6.1, 1.1], [6.3, 2.5], [4.2, 3.1], [-5.9, 3.2], [-6.4, 2.4]], 5, body, .25); prof([[-5.2, 3.2], [3.4, 3.1], [1.4, 4.75], [-3.9, 4.85]], 4.3, tint, .2); prof([[-3.7, 4.9], [1.2, 4.8], [1, 5], [-3.5, 5.05]], 4.2, body, .12);
    for (const p of [-4, 4]) for (const s of [-1, 1]) { const w = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, .7, 18).rotateX(Math.PI / 2), dark); w.position.set(p, 1.1, s * 2.55); G.add(w); const h = new T.Mesh(new T.CylinderGeometry(.62, .62, .74, 12).rotateX(Math.PI / 2), steel); h.position.copy(w.position); G.add(h); }
    G.position.set(x, 0, -y); G.rotation.y = a; scene.add(G); const c = Math.abs(Math.cos(a)) > .7; solid(x - (c ? 6.8 : 3), x + (c ? 6.8 : 3), y - (c ? 3 : 6.8), y + (c ? 3 : 6.8), 5);
  };
  car(27, -148, 0, '#e8e8e6'); car(27, -133, 0, '#3a4a44'); car(27, -117, 0, '#8e1f26'); car(27, -101, 0, '#c9ccd0');   // no car in front of the decorated path
  const lamp = (x, y) => { bar(dark, [x, y, 0], [x, y, 27], .28); for (const a of [0, 1.57, 3.14, 4.71]) { const g = new T.BoxGeometry(1.5, 1, .5); g.rotateX(-.5); g.rotateY(a); g.translate(x + Math.sin(a) * 1.2, 27.4, -y + Math.cos(a) * 1.2); add(steel, g); } solid(x - .5, x + .5, y - .5, y + .5, 27); }; lamp(-1, -86); lamp(118, 97);

  /* plastic road barriers near the gate */
  const bp = new T.Shape([[-.95, 0], [.95, 0], [.95, .55], [.5, 1.5], [.38, 3.1], [-.38, 3.1], [-.5, 1.5], [-.95, .55]].map(p => new T.Vector2(...p))), bg = new T.ExtrudeGeometry(bp, { depth: 6, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }); bg.translate(0, 0, -3); bg.rotateY(Math.PI / 2);
  const ring = Array.from({ length: 8 }, (_, i) => { const a = (45 * i + 12) * Math.PI / 180; return [-82 + 8.3 * Math.sin(a), -163 - 8.3 * Math.cos(a), 0, 1, a]; }); scene.add(inst(bg, M({ color: '#c4202c', roughness: .45 }), ring)); solid(-91, -73, -172, -154, 3);
  const ora = [[-101.5, -152, 0, 1, .12], [-108.5, -153, 0, 1, .05], [-95.2, -150.5, 0, 1, .5], [-118, -178, 0, 1, 1.2]]; scene.add(inst(bg, M({ color: '#ea921d', roughness: .45 }), ora)); ora.forEach(o => solid(o[0] - 3, o[0] + 3, o[1] - 1.6, o[1] + 1.6, 3));

  /* planters and palms */
  for (const [a, b, c, d] of [[-57.6, -46.6, -131.5, -126], [-109, -93.2, -129.5, -124]]) { box(granite, a, b, c, d, 0, 2.3, 4); solid(a, b, c, d, 6); }
  const areca = crown(26, 7.5, 2.4, 1.45, 1.1), ar = []; for (const [x, y] of [[-55, -129], [-51.8, -128], [-48.8, -129], [-106, -127], [-102, -126.4], [-98, -127.4], [-94.6, -126.6]]) ar.push([x, y, 2, rr(.9, 1.15), rnd() * 6]); scene.add(inst(areca, fr2, ar));
  flat(soil, oval(-41, -96, 6, 11), .35, 5); { const p = oval(-41, -96, 6.2, 11.2, 34); p.forEach((q, i) => { const n = p[(i + 1) % p.length]; bar(red, [q[0], q[1], .3], [n[0], n[1], .3], .42, 6); }); } solid(-47, -35, -107, -85, 3);
  const date = [], coco = [], far = []; const plant = (arr, x, y, h, s = 1, lean = 0, block = true) => { arr.push([x, y, h, s, lean, rnd() * 6]); if (block) solid(x - .9, x + .9, y - .9, y + .9, 30); };
  plant(date, -42, -101, 24, 1.1); plant(date, -39.5, -92, 21); plant(date, -13, -84, 19, .9);
  for (const [x, y, h, l] of [[26, 96, 27, 5], [50, 97.5, 23, 3], [72, 98.5, 25, 4], [88, 98, 22, 2], [101, 98.5, 24, 4], [114, 98, 22, 3], [5, 110, 26, 5]]) plant(coco, x, y, h, 1, l);
  for (const [x, y] of [[45, -84], [60, -92], [72, -110], [70, -140], [76, -168], [58, -186], [48, -205], [20, -212], [-20, -214], [-40, -206], [104, -60], [112, -20], [108, 12]]) plant(rnd() < .5 ? date : coco, x, y, rr(22, 34), rr(.9, 1.15), rr(-3, 3), x < 62);
  for (const [x, y] of [[-124, -200], [-130, -165], [-126, -135], [-136, -100], [-128, -70]]) plant(coco, x, y, rr(22, 32), 1, rr(-3, 3), true);
  for (const [arr, crn, mat, r0, r1] of [[date, crown(54, 9.5, 2.5, 1.25, 1.75), fr2, 1.15, .95], [coco, crown(30, 13, 4.2, 1.2, 1.9), fr1, .85, .5]]) { scene.add(inst(crn, mat, arr.map(p => [p[0] + p[4], p[1], p[2], p[3], p[5]]))); for (const p of arr) { const g = trunk(p[2] + .6, r0 * p[3], r1 * p[3], p[4]), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * p[2] / 8); g.translate(p[0], 0, -p[1]); add(bark, g); } }
  const tree = [bush(phone ? 150 : 260, 5.2, 11, 17, 9), bush(phone ? 150 : 260, 5, 9.5, 14, 8)], tl = [[], []];
  const put = (x, y, s = 1, block) => { tl[rnd() < .5 ? 0 : 1].push([x, y, 0, s, rnd() * 6]); const g = trunk(13 * s, 1.1 * s, .6 * s, rr(-1, 1)); g.translate(x, 0, -y); add(bark, g); if (block) solid(x - 1, x + 1, y - 1, y + 1, 12); };
  for (let x = -400; x < 400; x += 24) { put(x + rr(-6, 6), -282 + rr(-5, 5), rr(1, 1.6)); if (x < -130 || x > -70) put(x + rr(-6, 6), -224 + rr(-3, 3), rr(.8, 1.2), x > -130 && x < 60); }
  for (let y = -205; y < 90; y += 21) { put(-146 + rr(-7, 7), y, rr(1, 1.5)); put(-172 + rr(-7, 7), y + 9, rr(1.1, 1.7)); } for (let y = -205; y < 30; y += 20) { put(88 + (y > -78 ? 34 : 0) + rr(-6, 6), y, rr(.9, 1.4)); put(120 + (y > -78 ? 30 : 0) + rr(-6, 6), y + 8, rr(1.1, 1.6)); }
  for (const [x, y, q] of [[-154, -238, 1.2], [-70, -236, 1.15], [-36, -236, 1.3], [-172, -237, 1.4], [6, -236, 1.2], [-150, -276, 1.4], [-112, -277, 1.3], [-88, -276, 1.5], [-30, -276, 1.4]]) put(x, y, q, true);
  put(44, -194, 1, true); put(6, -216, 1, true); scene.add(inst(tree[0], lf1, tl[0]), inst(tree[1], lf1, tl[1]));
  const shrub = bush(60, 2.6, 3.4, 6, .6); scene.add(inst(shrub, lf1, [[-44.5, -97, 0, .9, 1], [-38.5, -97.5, 0, .85, 2], [-41, -104, 0, .5, 3], [129, 62, 0, 1, 2], [129, 80, 0, 1.1, 1], [128.5, 93, 0, .9, 4], [40, 99, 0, .7, 2], [14, 99.6, 0, .8, 3]]));
  const hang = []; for (let y = -47; y < -29; y += 1.8) hang.push([X1 + .2, y, 17.4, 1, rnd() * 6]); for (let x = -90; x < -59; x += 2.1) hang.push([x, -133, 15.6, .85, rnd() * 6]); scene.add(inst(bush(16, 1.7, 1.1, 4.2), lf3, hang));

  /* glass railings need their own see-through mesh */
  const seeThrough = new Set([rail]);
  for (const [m, b] of bins) { const q = new T.Mesh(join(b.list), m); q.castShadow = !seeThrough.has(m); q.receiveShadow = true; scene.add(q); } bins.clear();

  /* sea */
  const sea = new T.Mesh(new T.PlaneGeometry(5000, 2600, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { dim: { value: new T.Color(1, 1, 1) }, t: { value: 0 } }, transparent: true, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform vec3 dim;uniform float t;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float d=-w.z-222.;vec2 p=w.xz;float q=n(p*vec2(.035,.11)+vec2(t*.12,t*.5))+.5*n(p*vec2(.12,.3)-vec2(t*.2,-t*.7));float far=clamp(d/900.,0.,1.);
    vec3 c=mix(vec3(.12,.33,.36),vec3(.05,.17,.30),sqrt(far));c+=(q-.75)*.09*(1.-far*.7);float l=0.;for(int i=0;i<3;i++){float y=mod(t*5.+float(i)*26.,78.);float e=d-(70.-y)-6.*n(vec2(w.x*.03+float(i)*7.,t*.1));l+=smoothstep(3.6,0.,abs(e))*smoothstep(0.,14.,y)*(.45+.55*n(p*.35+t*.4));}
    c=mix(c,vec3(.93,.95,.95),clamp(l,0.,1.)*.9);c=mix(c,vec3(.60,.72,.82),smoothstep(.5,1.,far)*.55);float a=smoothstep(-2.,10.,d+5.*n(vec2(w.x*.05,t*.25)));gl_FragColor=vec4(c,a);
    gl_FragColor.rgb*=dim;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); sea.position.set(0, 0, -218 - 1300); scene.add(sea);

  return { sea, tick: t => { sea.material.uniforms.t.value = t; } };
}
const rail = new T.MeshStandardMaterial({ color: '#b9cfcd', transparent: true, opacity: .3, roughness: .1, depthWrite: false });

export function sky() {
  return new T.Mesh(new T.SphereGeometry(3600, 40, 20), new T.ShaderMaterial({
    uniforms: { lo: { value: new T.Color() }, hi: { value: new T.Color() }, ca: { value: new T.Color() }, cb: { value: new T.Color() }, sc: { value: new T.Color() }, sd: { value: new T.Vector3(0, 1, 0) }, wide: { value: .1 }, star: { value: 0 } },
    side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 lo,hi,ca,cb,sc,sd;uniform float wide,star;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(lo,hi,pow(e,.5));vec2 p=v.xz/(e+.16);float k=fb(p*1.15+4.);float m=smoothstep(.56,.80,k)*smoothstep(.02,.16,e)*(1.-.75*smoothstep(.45,.9,e));
    float s=fb(p*1.15+4.+vec2(.10,-.02));c=mix(c,mix(ca,cb,clamp(.55+(k-s)*3.2,0.,1.)),m*.85);float u=max(dot(v,sd),0.);c+=sc*(pow(u,900.)*6.+pow(u,14.)*wide+pow(u,3.)*wide*.5);if(star>0.){vec2 q=v.xz/(e+.3)*90.;float z=h(floor(q));c+=star*step(.985,z)*smoothstep(.35,.05,length(fract(q)-.5))*smoothstep(.05,.3,e);}gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
}
