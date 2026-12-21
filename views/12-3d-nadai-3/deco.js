// The room inside the hall and the five decorations, packed from the Blender model. Same feet, same axes as world.js.
import * as T from './three.module.min.js';
const AT = '../11-pink-valaivu/five/', mats = {}, sets = {}, loader = new T.TextureLoader(), W = new T.Group(); W.rotation.x = -Math.PI / 2; let cur = 'none';
/* what you cannot walk through, for each decoration: [x0,x1,y0,y1,height] */
const at = (xs, ys, r, h) => xs.flatMap(x => ys.map(y => [x - r, x + r, y - r, y + r, h])), feet = at([-3.8, 5.6], [-44, -28.5, -13], 1.5, 2);
const B = {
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
  if (q.t) { const t = loader.load(AT + 'tex/' + q.t); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; m.map = t; if (q.e > 0) m.emissiveMap = t; }
  if (q.e > 0) { m.emissive.copy(m.color); if (q.t) m.color.set('#555'); m.emissiveIntensity = { bulb: .6, 'ceiling light': 1.3, crystal: .7, 'cove light': 1, 'crystal drop': .8 }[k] ?? 1; }
  if (k === 'crystal') { m.roughness = 1; m.envMapIntensity = 0; }
  return mats[k] = m;
}
function geometry(b, buf) {
  const g = new T.BufferGeometry(), f = (a, C, n, z) => g.setAttribute(z, new T.BufferAttribute(new C(buf, a[0], a[1]), n, C === Int8Array));
  f(b.p, Float32Array, 3, 'position'); f(b.n, Int8Array, 3, 'normal'); if (b.u) f(b.u, Float32Array, 2, 'uv'); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, b.i[0], b.i[1]), 1)); return g;
}
const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r; });
async function load(name) {
  const [J, buf] = await Promise.all([get(`${AT}m/${name}.json`).then(r => r.json()), get(`${AT}m/${name}.bin`).then(r => r.arrayBuffer())]), G = new T.Group();
  for (const b of J.baked) { const m = new T.Mesh(geometry(b, buf), material(J, b.m)), clear = m.material.transparent; m.castShadow = !clear && !['crystal', 'hall floor'].includes(b.m); m.receiveShadow = !clear; if (clear) m.renderOrder = 2; G.add(m); }
  for (const b of J.inst) { if (b.dot) continue; const m = new T.InstancedMesh(geometry(b, buf), material(J, b.m), b.k); m.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(buf, b.x[0], b.x[1]), 16); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); G.add(m); }
  if (name === 'hall') G.traverse(m => { if (m.material && !m.material.transparent) { m.material.envMapIntensity = .12; if (!m.material.map) m.material.color.multiply(warm); } }); G.visible = false; W.add(G); return G;
}
export async function room(scene) {
  scene.add(W); for (const [x, y, z, i, d] of [[58.5, -52, 10.5, 150, 46], [58.5, -16, 11, 170, 70], [58.5, 20, 11, 170, 60]]) { const l = new T.PointLight('#fff1de', i, d, 1.6); l.position.set(x, z, -y); scene.add(l); }
  (await load('hall')).visible = true;
}
export async function dress(scene, k) { cur = k; if (k !== 'none' && !sets[k]) { sets[k] = load(k); sets[k].catch(() => delete sets[k]); } if (k !== 'none') await sets[k]; for (const n in sets) (await sets[n]).visible = n === cur; }
