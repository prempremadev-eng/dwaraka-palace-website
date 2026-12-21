// One venue, five decorations. Two ways to look: turn it by hand from outside, or walk (yard, path, through the door, hall, stage). Units are feet.
import * as T from './three.module.min.js';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), cv = $('#c'), hint = $('#h'), phone = matchMedia('(pointer:coarse)').matches;
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 1500), W = new T.Group(); W.rotation.x = -Math.PI / 2; S.add(W);
const P = (x, y, z) => new T.Vector3(x, z, -y), SX = 58.5;      // model feet to screen world; SX = middle of the hall
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 d;void main(){float e=normalize(d).y;gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,e)),1.);\n#include <colorspace_fragment>\n}' });
const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 16), skyM); S.add(sky);
const flat = (c, x0, x1, y0, y1, z) => { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), new T.MeshStandardMaterial({ color: c, roughness: 1 })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); W.add(m); return m; };
flat('#7d8560', -900, 900, -900, 106, -1); flat('#dccba4', -900, 900, 106, 232, -.6); const sea = flat('#3f8296', -900, 900, 232, 1100, -.4); sea.material.roughness = .35;
const hemi = new T.HemisphereLight('#dcecff', '#a89a88', 1), sun = new T.DirectionalLight('#fff0d8', 3); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1536 : 3072, phone ? 1536 : 3072); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 62, bottom: -62, near: 10, far: 280 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; S.add(hemi, sun, sun.target);
const L = Array.from({ length: 6 }, () => { const l = new T.PointLight('#fff', 0, 50, 1.6); S.add(l); return l; });
const YARD = [[.9, -54, 5, '#ffe0cf', 190, 34], [.9, -31.5, 3, '#ffe0cf', 95, 26], [.9, -16, 3, '#ffe0cf', 95, 26], [-1, 9, 3.6, '#ffd59a', 110, 24], [5.5, -14, 10.5, '#ffb766', 170, 80], [38, -6, 8, '#cfe0ff', 480, 80]];
const HALL = [[SX, -52, 10.5, '#ffe9d2', 190, 46], [SX - 11, -45, 9.5, '#ffe2c4', 85, 34], [SX + 11, -45, 9.5, '#ffe2c4', 85, 34], [SX, -18, 11, '#fff6e8', 260, 70], [SX, 18, 11, '#fff6e8', 260, 70], [28, 4, 10, '#fff6e8', 130, 44]];

/* the packed models */
const opp = [], glow = [], dots = [], loader = new T.TextureLoader(), mats = {}; let anim = 0;
const need = () => { if (!anim) anim = requestAnimationFrame(frame); };
function material(J, k) {
  if (mats[k]) return mats[k]; const q = J.mat[k], o = { color: new T.Color().setRGB(...q.c.map(v => Math.min(1, v))), roughness: q.r, metalness: q.m, side: T.DoubleSide, envMapIntensity: .55 }; let m;
  if (k === 'glass') m = new T.MeshStandardMaterial({ color: '#31404a', roughness: .04, metalness: .6, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.2 });
  else if (q.a < 1) m = new T.MeshStandardMaterial({ ...o, transparent: true, opacity: .3, depthWrite: false });
  else m = new T.MeshStandardMaterial(o);
  if (q.t) { const t = loader.load('tex/' + q.t, need); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; if (q.e > 0) m.emissiveMap = t; }
  if (q.e > 0) { m.emissive.copy(m.color); if (q.t) m.color.set('#555'); glow.push([m, k]); }
  if (k === 'crystal') { m.roughness = 1; m.metalness = 0; m.envMapIntensity = 0; }
  return mats[k] = m;
}
function geometry(b, buf) {
  const g = new T.BufferGeometry(), f = (a, C, n, z) => g.setAttribute(z, new T.BufferAttribute(new C(buf, a[0], a[1]), n, C === Int8Array));
  f(b.p, Float32Array, 3, 'position'); f(b.n, Int8Array, 3, 'normal'); if (b.u) f(b.u, Float32Array, 2, 'uv'); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, b.i[0], b.i[1]), 1)); return g;
}
const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r; });
async function load(name) {
  const [J, buf] = await Promise.all([get(`m/${name}.json`).then(r => r.json()), get(`m/${name}.bin`).then(r => r.arrayBuffer())]), G = new T.Group();
  for (const b of J.baked) { const m = new T.Mesh(geometry(b, buf), material(J, b.m)), clear = m.material.transparent; m.castShadow = !clear && !['paving', 'lawn', 'crystal', 'hall floor'].includes(b.m) && !b.opp; m.receiveShadow = !clear; if (clear) m.renderOrder = 2; if (b.opp) opp.push(m); G.add(m); }
  for (const b of J.inst) {
    const x = new Float32Array(buf, b.x[0], b.x[1]);
    if (b.dot) {
      const p = new Float32Array(b.k * 3); for (let i = 0; i < b.k; i++) p.set(x.subarray(i * 16 + 12, i * 16 + 15), i * 3);
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffe2b0'); r.addColorStop(.4, 'rgba(255,170,70,.28)'); r.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(p, 3)); const d = new T.Points(q, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: .7, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); d.renderOrder = 3; dots.push(d); G.add(d); continue;
    }
    const m = new T.InstancedMesh(geometry(b, buf), material(J, b.m), b.k); m.instanceMatrix = new T.InstancedBufferAttribute(x, 16); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); G.add(m);
  }
  W.add(G); return G;
}

/* light: day or night, outside or inside */
const pm = new T.PMREMGenerator(R); let dark = false, inside = false, env = {};
function light() {
  const v = dark, i = inside; skyM.uniforms.a.value.set(v ? '#0a1630' : '#4f86c0'); skyM.uniforms.b.value.set(v ? '#182542' : '#cfdeea'); sea.material.color.set(v ? '#0c1c2c' : '#3f8296');
  hemi.color.set(i ? '#fffaf2' : '#dcecff'); hemi.groundColor.set(i ? '#b9ab98' : '#a89a88'); hemi.intensity = i ? (v ? .5 : .72) : v ? .34 : 1.05; sun.intensity = v ? 0 : i ? 1.6 : 2.7; R.toneMappingExposure = i ? .9 : v ? 1.15 : .85;
  const c = i ? [50, -8] : [5, -14]; sun.position.copy(P(c[0] - 75, c[1] - 41, 110)); sun.target.position.copy(P(c[0], c[1], 0));
  L.forEach((l, n) => { const q = (i ? HALL : YARD)[n]; l.position.copy(P(q[0], q[1], q[2])); l.color.set(q[3]); l.distance = q[5]; l.intensity = i ? q[4] * (v ? 1 : .55) : v ? q[4] : n === 5 ? 260 : 0; });
  dots.forEach(d => d.visible = v); const g = { bulb: [.5, 5], 'ceiling light': [1, 2.2], crystal: [.62, .9], 'cove light': [.9, 1.3], 'crystal drop': [.7, 2.6], 'stage light': [.15, .8] }; glow.forEach(([m, k]) => m.emissiveIntensity = (g[k] || [1, 1])[+v]);
  if (mats.glass) { mats.glass.opacity = i ? .1 : v ? .2 : .45; }
  if (!env[+v]) { const e = new T.Scene(); e.add(sky.clone()); env[+v] = pm.fromScene(e, 0, 1, 2000).texture; }
  S.environment = env[+v]; S.environmentIntensity = i ? .3 : v ? .35 : .8; $('#n').textContent = v ? 'பகல்' : 'இரவு'; $('#n').classList.toggle('on', v); R.shadowMap.needsUpdate = true; need();
}

/* choosing a decoration */
const sets = {}; let cur = '';
async function design(k) {
  cur = k; $$('[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === k)); if (!sets[k]) { hint.textContent = 'வருகிறது…'; hint.classList.remove('off'); try { sets[k] = load(k); await sets[k]; } catch (e) { console.error(e); delete sets[k]; hint.textContent = 'இந்த அலங்காரம் வரவில்லை. மறுபடி அழுத்துங்கள்.'; return; } }
  for (const n in sets) { const g = await sets[n]; g.visible = n === cur; } if (cur === k) { hint.classList.add('off'); history.replaceState(null, '', '#' + k); light(); }
}

/* looking from outside: at = point looked at, a = round, e = height angle, d = distance */
const V = { front: [4, -16, 4.5, 180, 7, 62], top: [3, -14, 0, 222, 38, 84] };
const now = { at: P(4, -16, 4), a: 230, e: 30, d: 110 }, to = { at: now.at.clone(), a: 222, e: 24, d: 80 }; let spin = true, walk = false;
/* walking: x,y on the floor, a = facing, e = up/down */
const me = { x: .9, y: -60, a: 90, e: 2, h: 5.4 }, mt = { ...me }; let step = 0, tour = null;
const WV = { in: [.9, -58, 90, 1], hall: [SX, 31, 270, 5], stage: [SX, -35.5, 270, 4] };
const FREE = [[-48, 6.9, -88, 62], [5, 18, 1.2, 7.8], [17, 98, 1.3, 8.1], [SX - 4, SX + 4, -42, 36.5], [18.3, 98, -43, -36.6], [18.3, 98, 33.6, 36.5], [18.3, 22, -43, 36.5], [25.6, 30.8, -43, 36.5], [87, 98, -43, 36.5], [55, 62, 30, 52], [5, 110, 47, 58], [SX - 4.6, SX + 4.6, -58, -40]];
const ok = (x, y) => FREE.some(f => x >= f[0] && x <= f[1] && y >= f[2] && y <= f[3]);
const floor = (x, y) => Math.abs(x - SX) < 17 && y < -43.8 && x > 40 ? y < -46 ? 3 : y < -44.9 ? 2.4 : 1.5 : 0;
const mark = k => $$('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === k)), hush = () => { spin = false; hint.classList.add('off'); };
function mode(w) { walk = w; $('#w').classList.toggle('s', w); fov(); }
function stop() { tour = null; $('#go').classList.remove('on'); }
function view(k) {
  hush(); stop(); mark(k); if (WV[k]) { const q = WV[k]; Object.assign(mt, { x: q[0], y: q[1], a: q[2], e: q[3] }); Object.assign(me, mt); me.h = 5.4 + floor(me.x, me.y); mode(true); }
  else { const q = V[k], w = innerWidth < innerHeight ? 1.45 : 1; mode(false); to.at = P(q[0], q[1], q[2]); to.a = q[3] + 360 * Math.round((now.a - q[3]) / 360); to.e = q[4]; to.d = q[5] * w; } need();
}
/* the guided walk: yard, along the path, turn to the door, in, centre aisle, stage */
const curve = new T.CatmullRomCurve3([[.9, -72], [.9, -58], [.9, -40], [.9, -20], [.9, -6], [2.6, 2.2], [9, 4.5], [18, 4.6], [34, 4.6], [50, 4.2], [57, .5], [SX, -8], [SX, -22], [SX, -36]].map(p => new T.Vector3(p[0], p[1], 0)), false, 'centripetal'), LEN = curve.getLength();
$('#go').onclick = () => { if (tour) { stop(); return; } hush(); mark(''); mode(true); tour = { s: 0 }; $('#go').classList.add('on'); me.a = mt.a = 90; me.e = mt.e = 1; need(); };
const near = (a, b) => b + 360 * Math.round((a - b) / 360);
function walkFrame(dt) {
  if (tour) {
    const left = LEN - tour.s; tour.v = Math.min(8.5, (tour.v || 0) + dt * 5, .8 + left * .9); tour.s = Math.min(LEN, tour.s + tour.v * dt); const p = curve.getPointAt(tour.s / LEN), q = curve.getPointAt(Math.min(1, (tour.s + 7) / LEN)), end = left < 7;
    mt.x = me.x = p.x; mt.y = me.y = p.y; mt.a = near(me.a, end ? 270 : Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI); mt.e = end ? 4 : 1.5; if (left < .05) { stop(); mark('stage'); }
    const k = 1 - Math.exp(-dt * 2.6); me.a += (mt.a - me.a) * k; me.e += (mt.e - me.e) * k;
  } else {
    if (step) { const a = mt.a * Math.PI / 180, d = step * 8.5 * dt, nx = mt.x + Math.cos(a) * d, ny = mt.y + Math.sin(a) * d; if (ok(nx, ny) || !ok(mt.x, mt.y)) { mt.x = nx; mt.y = ny; } else if (ok(nx, mt.y)) mt.x = nx; else if (ok(mt.x, ny)) mt.y = ny; mark(''); }
    const k = 1 - Math.exp(-dt * 10); me.x += (mt.x - me.x) * k; me.y += (mt.y - me.y) * k; me.a += (mt.a - me.a) * k; me.e += (mt.e - me.e) * k;
  }
  me.h += (5.4 + floor(me.x, me.y) - me.h) * (1 - Math.exp(-dt * 7)); const a = me.a * Math.PI / 180, e = me.e * Math.PI / 180;
  cam.position.copy(P(me.x, me.y, me.h)); cam.lookAt(P(me.x + Math.cos(a) * Math.cos(e), me.y + Math.sin(a) * Math.cos(e), me.h + Math.sin(e)));
  return tour || step || Math.abs(mt.a - me.a) + Math.abs(mt.e - me.e) + Math.abs(mt.x - me.x) + Math.abs(mt.y - me.y) + Math.abs(5.4 + floor(me.x, me.y) - me.h) > .01;
}
const clampTo = () => { to.e = Math.min(88, Math.max(1.5, to.e)); to.d = Math.min(190, Math.max(5, to.d)); to.at.x = Math.min(40, Math.max(-45, to.at.x)); to.at.z = Math.min(75, Math.max(-60, to.at.z)); to.at.y = Math.min(16, Math.max(.5, to.at.y)); mt.e = Math.min(70, Math.max(-60, mt.e)); };
const F = new Map(); let last = null;
const two = () => { const [p, q] = [...F.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, r: Math.hypot(p.x - q.x, p.y - q.y) }; };
function pan(dx, dy) { const k = to.d * 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight, r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), f = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), r); to.at.addScaledVector(r, -dx * k); to.at.addScaledVector(f, dy * k * (to.e > 25 ? 1 : 0)); if (to.e <= 25) to.at.y += dy * k; }
const go = d => { const a = mt.a * Math.PI / 180, x = mt.x + Math.cos(a) * d, y = mt.y + Math.sin(a) * d; if (ok(x, y)) { mt.x = x; mt.y = y; } };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); F.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button || e.shiftKey }); last = F.size === 2 ? two() : null; if (sets[cur]) hush(); if (tour) { stop(); Object.assign(mt, me); } cv.classList.add('g'); });
cv.addEventListener('pointermove', e => {
  const p = F.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (F.size === 1) { if (walk) { mt.a += dx * (phone ? .24 : .16); mt.e += dy * .16; } else if (p.b) pan(dx, dy); else { to.a -= dx * (phone ? .32 : .25); to.e += dy * .22; } }
  else if (F.size === 2) { const t = two(); if (last) { if (walk) go((t.r - last.r) * .05); else { to.d *= last.r / Math.max(20, t.r); pan(t.x - last.x, t.y - last.y); } } last = t; }
  mark(''); clampTo(); need();
});
const up = e => { F.delete(e.pointerId); last = F.size === 2 ? two() : null; if (!F.size) cv.classList.remove('g'); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); hush(); if (tour) { stop(); Object.assign(mt, me); } if (walk) go(-Math.sign(e.deltaY) * 2); else to.d *= Math.exp(Math.sign(e.deltaY) * Math.min(.25, Math.abs(e.deltaY) * .0015)); clampTo(); need(); }, { passive: false });
const pace = s => { if (s && tour) { stop(); Object.assign(mt, me); } step = s; need(); };
$$('[data-w]').forEach(b => { b.onpointerdown = e => { b.setPointerCapture(e.pointerId); pace(+b.dataset.w); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => pace(0); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') pace(+b.dataset.w); }; b.onkeyup = b.onblur = () => pace(0); });
addEventListener('keydown', e => {
  const q = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key], z = { '+': .88, '=': .88, '-': 1.14 }[e.key]; if (!q && !z) return; hush(); if (tour) { stop(); Object.assign(mt, me); }
  if (walk) { if (q) { if (q[1]) step = Math.sign(q[1]); else mt.a += q[0]; } } else if (q) { to.a += q[0]; to.e += q[1]; } else to.d *= z; clampTo(); need();
});
addEventListener('keyup', e => { if (/ArrowUp|ArrowDown/.test(e.key)) step = 0; }); addEventListener('blur', () => step = 0);
$$('[data-v]').forEach(b => b.onclick = () => view(b.dataset.v)); $$('[data-d]').forEach(b => b.onclick = () => design(b.dataset.d)); $('#n').onclick = () => { dark = !dark; light(); };

let t0 = 0;
function frame(t) {
  anim = 0; const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; let more;
  if (walk) more = walkFrame(dt);
  else {
    if (spin) to.a += dt * 5; const k = 1 - Math.exp(-dt * 9); now.a += (to.a - now.a) * k; now.e += (to.e - now.e) * k; now.d += (to.d - now.d) * k; now.at.lerp(to.at, k);
    const a = now.a * Math.PI / 180, e = now.e * Math.PI / 180, c = Math.cos(e) * now.d; let x = now.at.x + Math.cos(a) * c, y = now.at.y + Math.sin(e) * now.d, z = now.at.z - Math.sin(a) * c; y = Math.max(1.2, y);
    if (x > 15.5 && x < 102 && z > -39.5 && z < 71.5) y = Math.max(y, 23); cam.position.set(x, y, z); cam.lookAt(now.at); more = spin || Math.abs(to.a - now.a) + Math.abs(to.e - now.e) + Math.abs(to.d - now.d) + to.at.distanceTo(now.at) > .02;
  }
  const q = cam.position, i = walk && q.x > 15 && q.x < 100 && -q.z < 38 && -q.z > -70; if (i !== inside) { inside = i; light(); }
  sky.position.copy(q); opp.forEach(m => m.visible = q.x > -47); R.render(S, cam); window.__n = (window.__n || 0) + 1; if (more) need();
}
function fov() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = walk ? (w < h ? 74 : 60) : w < h ? 62 : 50; cam.updateProjectionMatrix(); need(); }
function size() { R.setSize(innerWidth, innerHeight, false); fov(); } addEventListener('resize', size);
size(); const h0 = location.hash.slice(1), first = document.querySelector(`[data-d="${/^[a-z]+$/.test(h0) ? h0 : 'pink'}"]`) ? h0 || 'pink' : 'pink';
load('venue').then(async () => { light(); await design(first); if (!sets[cur]) return; hint.innerHTML = phone ? 'ஒரு விரலால் இழுத்துத் திருப்புங்கள்<span>அலங்காரம், இரவு மாற்ற: ☰</span>' : 'மவுஸால் இழுத்துத் திருப்புங்கள்<span>அலங்காரம், இரவு மாற்ற: ☰</span>'; if (spin) hint.classList.remove('off'); window.__ok = { to, now, me, mt, ok, view, design, info: () => R.info.render, st: () => ({ walk, tour: tour && tour.s, inside, cur }) }; }).catch(e => { console.error(e); hint.textContent = 'திறக்க முடியவில்லை. பக்கத்தை மறுபடி திறந்து பாருங்கள்.'; });

/* leaving the page: give the graphics memory back at once; coming back with the back button: start fresh */
addEventListener('pagehide', () => { cancelAnimationFrame(anim); anim = 1; R.dispose(); R.forceContextLoss(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
