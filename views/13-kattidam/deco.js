// The room inside the hall and the five decorations, packed from the Blender model. Same feet, same axes as world.js.
import * as T from './three.module.min.js';
const AT = '../11-pink-valaivu/five/', mats = {}, sets = {}, loader = new T.TextureLoader(), W = new T.Group(); W.rotation.x = -Math.PI / 2; let cur = 'none';
/* what you cannot walk through, for each decoration: [x0,x1,y0,y1,height] */
const at = (xs, ys, r, h) => xs.flatMap(x => ys.map(y => [x - r, x + r, y - r, y + r, h])), feet = at([-3.8, 5.6], [-44, -28.5, -13], 1.5, 2);
const B = {
  vazhaiy: [...at([-3.8, 5.6], [-66, -50, -34, -18, -2, 13, 27], .7, 2), [.2, 3.7, 11.4, 14.8, 4]], vazhain: [[.2, 3.7, 11.4, 14.8, 4]], chola: [...at([-4.2, 6.0], [-66, -53.2, -40.4, -27.6, -14.8, -2], .8, 3), ...at([-5.1, 6.9], [-70.5], .8, 3), [-.6, 4.5, 11.5, 15.5, 4]], modern: [...at([-3.8, 5.6], [-66, -50, -34, -18, -2], .5, 2), [.3, 3.6, 11.4, 14.6, 4]],
  none: [], pink: [...feet, ...at([6.9], [-.4, 9.4], .3, 2), [3.1, 6.5, 11, 15.1, 2], [4.6, 6.5, -3.6, -1.7, 2], [-3.5, 2.5, 13.9, 15.9, 5]],
  white: [...feet, ...at([-3.6, 5.4], [-36, -20.7], .6, 4), [-4.1, -1.8, -50.5, -49.5, 4], [-.3, 2.1, 13.8, 14.5, 5]],
  green: [...at([-3.8, 5.6], [0, 1, 2, 3, 4, 5, 6, 7].map(i => -47 + 8.6 * i), .5, 2), [-3.9, 2.7, 13.6, 15.2, 4]],
  screens: [[-4.5, -3.1, -46, 3.6, 9], [4.9, 6.3, -46, 3.6, 9], ...at([-3, 4.8], [8, 14], .8, 2), [-.3, 2.1, 12.8, 13.4, 5]],
  rings: [...at([-3.8, 5.6], [-47, -34, -21, -8], .6, 2), ...at([13.4], [-.9, 9.9], .7, 2), [-3.3, 4.3, 13.2, 14.8, 4]]
};
const warm = new T.Color(1, .985, .955);
export const blocks = () => B[cur];
function material(J, k) {
  if (mats[k]) return mats[k]; const q = J.mat[k], o = { color: new T.Color().setRGB(...q.c.map(v => Math.min(1, v))), roughness: q.r, metalness: q.m, side: T.DoubleSide, envMapIntensity: .55 }; let m;
  if (k === 'glass') m = new T.MeshStandardMaterial({ color: '#31404a', roughness: .04, metalness: .6, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.1 });
  else m = new T.MeshStandardMaterial(q.a < 1 ? { ...o, transparent: true, opacity: .3, depthWrite: false } : o);
  if (q.t) { const t = loader.load((q.t.startsWith('v_') ? './' : AT) + 'tex/' + q.t); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; m.map = t; if (q.e > 0) m.emissiveMap = t; }
  if (q.e > 0) { m.emissive.copy(m.color); if (q.t) m.color.set('#555'); m.emissiveIntensity = { bulb: .6, 'ceiling light': 1.3, crystal: .7, 'cove light': 1, 'crystal drop': .8 }[k] ?? 1; }
  if (k === 'crystal') { m.roughness = 1; m.envMapIntensity = 0; }
  return mats[k] = m;
}
function geometry(b, buf) {
  const g = new T.BufferGeometry(), f = (a, C, n, z) => g.setAttribute(z, new T.BufferAttribute(new C(buf, a[0], a[1]), n, C === Int8Array));
  f(b.p, Float32Array, 3, 'position'); f(b.n, Int8Array, 3, 'normal'); if (b.u) f(b.u, Float32Array, 2, 'uv'); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, b.i[0], b.i[1]), 1)); return g;
}
const ours = n => n.startsWith('vazhai') || n === 'modern' || n === 'chola', base = n => ours(n) ? './' : AT;
const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r; });
async function load(name) {
  const [J, buf] = await Promise.all([get(`${base(name)}m/${name}.json`).then(r => r.json()), get(`${base(name)}m/${name}.bin`).then(r => r.arrayBuffer())]), G = new T.Group();
  if (ours(name)) { const M = {}; for (const k in J.mat) M[name + ':' + k] = J.mat[k]; J.mat = M; for (const b of [...J.baked, ...J.inst]) b.m = name + ':' + b.m; }
  for (const b of J.baked) { const m = new T.Mesh(geometry(b, buf), material(J, b.m)), clear = m.material.transparent; m.castShadow = !clear && !['crystal', 'hall floor'].includes(b.m); m.receiveShadow = !clear; if (clear) m.renderOrder = 2; G.add(m); }
  for (const b of J.inst) { if (b.dot) continue; const m = new T.InstancedMesh(geometry(b, buf), material(J, b.m), b.k); m.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(buf, b.x[0], b.x[1]), 16); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); G.add(m); }
  if (name === 'hall') G.traverse(m => { if (m.material && !m.material.transparent) { m.material.envMapIntensity = .12; if (!m.material.map) m.material.color.multiply(warm); } }); G.visible = false; G.name = name; W.add(G); return G;
}
export async function room(scene) {
  scene.add(W);
  const H = await load('hall'); H.visible = true; door(H);
}
/* the second glass door on the front (y -41.6..-32.4) stands open, both leaves swung inwards like the entrance */
function door(H) {
  const cut = { glass: [16.9, 17.1, -50.1, 0, -.1, 11.1], mullion: [16.8, 17.15, -37.2, -36.8, -.1, 8.65], steel: [16.6, 16.8, -37.6, -36.4, 2.4, 5.4] };
  H.traverse(m => { const k = m.isMesh && !m.isInstancedMesh && Object.keys(mats).find(n => mats[n] === m.material && cut[n]); if (!k) return; const [x0, x1, y0, y1, z0, z1] = cut[k], P = m.geometry.attributes.position, I = m.geometry.index.array, keep = [], inn = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); return x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1; };
    for (let t = 0; t < I.length; t += 3) if (!(inn(I[t]) && inn(I[t + 1]) && inn(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]); if (keep.length < I.length) m.geometry.setIndex(keep); });
  const G = new T.Group(), quad = (m, a, b, c, d) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); const o = new T.Mesh(g, m); if (m.transparent) o.renderOrder = 2; G.add(o); }, bx = (m, x0, x1, y0, y1, z0, z1) => { const o = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = true; G.add(o); };
  const gl = mats.glass, ln = mats.mullion, st = mats.steel, pane = (a, b, z0) => quad(gl, [17, a, z0], [17, b, z0], [17, b, 11], [17, a, 11]);
  pane(-50, -41.6, 0); pane(-32.4, -.1, 0); pane(-41.6, -32.4, 8.6);
  if (gl) for (const y of [-41.62, -32.38]) { quad(gl, [17.2, y, .1], [21.7, y, .1], [21.7, y, 8.4], [17.2, y, 8.4]); if (ln) { bx(ln, 17.2, 21.7, y - .05, y + .05, 8.3, 8.4); bx(ln, 21.6, 21.7, y - .05, y + .05, .1, 8.4); } if (st) bx(st, 20.96, 21.04, y + (y < -37 ? .2 : -.2) - .04, y + (y < -37 ? .2 : -.2) + .04, 2.6, 5.2); }
  H.add(G);
}
export async function dress(scene, k) { cur = k; if (k !== 'none' && !sets[k]) { sets[k] = load(k); sets[k].catch(() => delete sets[k]); } if (k !== 'none') await sets[k]; for (const n in sets) (await sets[n]).visible = n === cur; shine(lv); }

/* lamps: small ones on strings and plants, big ones on poles and walls */
const spark = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.16, '#ffe6ba'); r.addColorStop(.38, 'rgba(255,175,80,.3)'); r.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
export function lamps(scene) {
  const small = [], big = [], q = (a, b) => a + (b - a) * Math.random(); for (let i = 0; i < 104; i++) for (let k = 0, n = [3, 5, 7][i % 3]; k < n; k++) small.push([7.6, -51 + .88 * i, 11.3 - .3 * k]); for (let i = 0; i < 480; i++) { const y = q(-70, 38); if (!(y > -1 && y < 10) && !(y > -43 && y < -33)) small.push([8.6 + q(-.9, .9), y, q(2, 3.3)]); }
  for (let i = 0; i < 120; i++) small.push([-117.4 + 23.4 * i / 119, -234, 16.6 + .12 * Math.sin(i)]); big.push([-1, -86, 27.6], [118, 97, 27.6], [-190, -242.4, 26.4], [-80, -242.4, 26.4], [22, -242.4, 26.4], [-117.5, -234.6, 17.4], [-94, -234.6, 17.4], [-127.5, -234, 15.2], [-84, -234, 15.2]); for (let i = 0; i < 7; i++) big.push([-49.4, -21.6 + 12.8 * i, 14.9]);
  const map = spark(), all = [[small, .75], [big, 5.5]].map(([L, size]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.flatMap(p => [p[0], p[2], -p[1]]), 3)); const m = new T.Points(g, new T.PointsMaterial({ map, size, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; });
  return on => all.forEach(m => m.visible = on);
}
/* lamps inside the decorations and the hall: day, evening, night */
const GL = { bulb: [.6, 2, 4.5], 'ceiling light': [1.3, 1.5, 1.8], crystal: [.7, .75, .85], 'cove light': [1, 1.1, 1.3], 'crystal drop': [.8, 1.6, 2.6], 'stage light': [.15, .4, .8] }; let lv = 0;
export const shine = n => { lv = n; for (const k in GL) if (mats[k]) mats[k].emissiveIntensity = GL[k][n]; }; export const decoRoot = W;
