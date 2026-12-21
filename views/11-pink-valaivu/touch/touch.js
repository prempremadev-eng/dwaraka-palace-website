// The Blender model in the browser: drag to turn, two fingers (or wheel) to come near, two-finger drag to move. Units are feet.
import * as T from './three.module.min.js';
const $ = s => document.querySelector(s), cv = $('#c'), hint = $('#h'), phone = matchMedia('(pointer:coarse)').matches;
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 2)); R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 1500), W = new T.Group(); W.rotation.x = -Math.PI / 2; S.add(W);
const P = (x, y, z) => new T.Vector3(x, z, -y);              // model feet to screen world

/* sky, and a soft reflection of it for the gold and the glass */
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 d;void main(){float e=normalize(d).y;gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,e)),1.);\n#include <colorspace_fragment>\n}' });
const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 16), skyM); S.add(sky);
const flat = (c, x0, x1, y0, y1, z) => { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), new T.MeshStandardMaterial({ color: c, roughness: 1 })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.receiveShadow = false; W.add(m); return m; };
flat('#7d8560', -900, 900, -900, 106, -1); flat('#dccba4', -900, 900, 106, 232, -.6); const sea = flat('#3f8296', -900, 900, 232, 1100, -.4); sea.material.roughness = .35;
const hemi = new T.HemisphereLight('#dcecff', '#a89a88', 1), sun = new T.DirectionalLight('#fff0d8', 3); sun.position.copy(P(-70, -55, 110)); sun.target.position.copy(P(5, -14, 0));
sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1536 : 3072, phone ? 1536 : 3072); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 62, bottom: -62, near: 20, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; S.add(hemi, sun, sun.target);
const night = []; const lamp = (x, y, z, c, i, d) => { const l = new T.PointLight(c, i, d, 1.6); l.position.copy(P(x, y, z)); S.add(l); night.push(l); };
for (const y of [-44, -28.5, -13]) lamp(.9, y - 3.4, 3, '#ffe0cf', 95, 24);
lamp(-1, 10, 3.4, '#ffd59a', 90, 20); for (const y of [-52, -20, 14]) lamp(5.5, y, 10, '#ffb766', 110, 46); lamp(30, -6, 8, '#a9c6ff', 620, 75); lamp(-26, -20, 15, '#ffdcb8', 260, 90);

/* the packed model */
const opp = [], glow = [], loader = new T.TextureLoader(), mats = {}; let pend = 0;
const need = () => { if (!anim) anim = requestAnimationFrame(frame); }; let anim = 0;
function material(J, k) {
  if (mats[k]) return mats[k]; const q = J.mat[k], o = { color: new T.Color().setRGB(...q.c.map(v => Math.min(1, v))), roughness: q.r, metalness: q.m, side: T.DoubleSide, envMapIntensity: .55 }; let m;
  if (k === 'glass') { m = new T.MeshStandardMaterial({ color: '#31404a', roughness: .04, metalness: .6, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.2 }); }
  else if (q.a < 1) { m = new T.MeshStandardMaterial({ ...o, transparent: true, opacity: .3, depthWrite: false }); }
  else m = new T.MeshStandardMaterial(o);
  if (q.t) { const t = loader.load('tex/' + q.t, need); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; }
  if (q.e > 0) { m.emissive.copy(m.color); glow.push([m, k]); }
  return mats[k] = m;
}
function geometry(b, buf) {
  const g = new T.BufferGeometry(), f = (a, C, n, z) => g.setAttribute(z, new T.BufferAttribute(new C(buf, a[0], a[1]), n, C === Int8Array));
  f(b.p, Float32Array, 3, 'position'); f(b.n, Int8Array, 3, 'normal'); if (b.u) f(b.u, Float32Array, 2, 'uv'); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, b.i[0], b.i[1]), 1)); return g;
}
let dots = [];
async function load() {
  const [J, buf] = await Promise.all([fetch('m.json').then(r => r.json()), fetch('m.bin').then(r => r.arrayBuffer())]);
  for (const b of J.baked) { const m = new T.Mesh(geometry(b, buf), material(J, b.m)), clear = m.material.transparent; m.castShadow = !clear && b.m !== 'paving' && !b.opp; m.receiveShadow = !clear; if (clear) m.renderOrder = 2; if (b.opp) opp.push(m); W.add(m); }
  for (const b of J.inst) {
    const x = new Float32Array(buf, b.x[0], b.x[1]);
    if (b.dot) {                                               // small lamps: a soft round glow for each
      const p = new Float32Array(b.k * 3); for (let i = 0; i < b.k; i++) p.set(x.subarray(i * 16 + 12, i * 16 + 15), i * 3);
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffe2b0'); r.addColorStop(.4, 'rgba(255,170,70,.28)'); r.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); const d = new T.Points(G, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: .7, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); d.renderOrder = 3; dots.push(d); W.add(d); continue;
    }
    const m = new T.InstancedMesh(geometry(b, buf), material(J, b.m), b.k); m.instanceMatrix = new T.InstancedBufferAttribute(x, 16); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; W.add(m);
  }
}

/* day and night */
const pm = new T.PMREMGenerator(R); let dark = false;
function setNight(v) {
  dark = v; skyM.uniforms.a.value.set(v ? '#0a1630' : '#4f86c0'); skyM.uniforms.b.value.set(v ? '#182542' : '#cfdeea'); hemi.intensity = v ? .2 : 1.05; sun.intensity = v ? 0 : 2.7; sun.castShadow = !v; R.toneMappingExposure = v ? 1.15 : .85; sea.material.color.set(v ? '#0c1c2c' : '#3f8296');
  night.forEach(l => l.visible = v); dots.forEach(d => d.visible = v); const g = { bulb: [.5, 5], 'ceiling light': [.25, 3], 'stage light': [.15, .8] }; glow.forEach(([m, k]) => m.emissiveIntensity = (g[k] || [1, 1])[+v]);
  if (mats.glass) { mats.glass.opacity = v ? .2 : .5; }
  const e = new T.Scene(); e.add(sky.clone()); S.environment = pm.fromScene(e, 0, 1, 2000).texture; S.environmentIntensity = v ? .35 : .8;
  $('#n').textContent = v ? 'பகல்' : 'இரவு'; $('#n').classList.toggle('on', v); need();
}

/* turning by hand: at = point looked at, a = round, e = height angle, d = distance */
const V = { front: [4, -16, 4.5, 180, 7, 62], in: [.9, -30, 5, 270, 2.5, 27], top: [3, -14, 0, 222, 38, 84], god: [-1.2, 15, 4.2, 268, 8, 12] };
const now = { at: P(4, -16, 4), a: 230, e: 30, d: 110 }, to = { at: now.at.clone(), a: 222, e: 24, d: 80 }; let spin = true;
function view(k) { const q = V[k], w = innerWidth < innerHeight ? 1.45 : 1; to.at = P(q[0], q[1], q[2]); to.a = q[3] + 360 * Math.round((now.a - q[3]) / 360); to.e = q[4]; to.d = q[5] * (k === 'front' || k === 'top' ? w : 1); spin = false; mark(k); hint.classList.add('off'); need(); }
const mark = k => document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === k));
const clampTo = () => { to.e = Math.min(88, Math.max(1.5, to.e)); to.d = Math.min(190, Math.max(5, to.d)); to.at.x = Math.min(40, Math.max(-45, to.at.x)); to.at.z = Math.min(75, Math.max(-60, to.at.z)); to.at.y = Math.min(16, Math.max(.5, to.at.y)); };
const F = new Map(); let last = null;
const two = () => { const [p, q] = [...F.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, r: Math.hypot(p.x - q.x, p.y - q.y) }; };
function pan(dx, dy) { const k = to.d * 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight, r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), f = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), r); to.at.addScaledVector(r, -dx * k); to.at.addScaledVector(f, dy * k * (to.e > 25 ? 1 : 0)); if (to.e <= 25) to.at.y += dy * k; }
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); F.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button || e.shiftKey }); last = F.size === 2 ? two() : null; spin = false; hint.classList.add('off'); cv.classList.add('g'); });
cv.addEventListener('pointermove', e => {
  const p = F.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (F.size === 1) { if (p.b) pan(dx, dy); else { to.a -= dx * (phone ? .32 : .25); to.e += dy * .22; } }
  else if (F.size === 2) { const t = two(); if (last) { to.d *= last.r / Math.max(20, t.r); pan(t.x - last.x, t.y - last.y); } last = t; }
  mark(''); clampTo(); need();
});
const up = e => { F.delete(e.pointerId); last = F.size === 2 ? two() : null; if (!F.size) cv.classList.remove('g'); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); spin = false; hint.classList.add('off'); to.d *= Math.exp(Math.sign(e.deltaY) * Math.min(.25, Math.abs(e.deltaY) * .0015)); clampTo(); need(); }, { passive: false });
addEventListener('keydown', e => { const k = { ArrowLeft: [6, 0, 1], ArrowRight: [-6, 0, 1], ArrowUp: [0, 4, 1], ArrowDown: [0, -4, 1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14] }[e.key]; if (!k) return; spin = false; hint.classList.add('off'); to.a += k[0]; to.e += k[1]; to.d *= k[2]; clampTo(); need(); });
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => view(b.dataset.v)); $('#n').onclick = () => setNight(!dark);

let t0 = 0;
function frame(t) {
  anim = 0; const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; if (spin) to.a += dt * 5; const k = 1 - Math.exp(-dt * 9);
  now.a += (to.a - now.a) * k; now.e += (to.e - now.e) * k; now.d += (to.d - now.d) * k; now.at.lerp(to.at, k);
  const a = now.a * Math.PI / 180, e = now.e * Math.PI / 180, c = Math.cos(e) * now.d; let x = now.at.x + Math.cos(a) * c, y = now.at.y + Math.sin(e) * now.d, z = now.at.z - Math.sin(a) * c; y = Math.max(1.2, y);
  if (x > 15.5 && x < 102 && z > -39.5 && z < 71.5) y = Math.max(y, 23);      // never end up inside the hall
  cam.position.set(x, y, z); cam.lookAt(now.at); sky.position.copy(cam.position); const out = x < -47; opp.forEach(m => m.visible = !out);   // look through the building opposite
  R.render(S, cam); const mv = Math.abs(to.a - now.a) + Math.abs(to.e - now.e) + Math.abs(to.d - now.d) + to.at.distanceTo(now.at); window.__n = (window.__n || 0) + 1;
  if (spin || mv > .02) need();
}
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix(); need(); }
addEventListener('resize', size);
load().then(() => { setNight(false); size(); hint.innerHTML = phone ? 'ஒரு விரலால் இழுத்துத் திருப்புங்கள்<span>இரண்டு விரலால் கிட்டே, தூரம்</span>' : 'மவுஸால் இழுத்துத் திருப்புங்கள்<span>சக்கரத்தை உருட்டினால் கிட்டே, தூரம்</span>'; window.__ok = { to, now, view, setNight, cam, info: () => R.info.render }; if (location.hash.slice(1) in V) view(location.hash.slice(1)); }).catch(e => { console.error(e); hint.textContent = 'திறக்க முடியவில்லை. பக்கத்தை மறுபடி திறந்து பாருங்கள்.'; });

/* leaving the page: give the graphics memory back at once; coming back with the back button: start fresh */
addEventListener('pagehide', () => { cancelAnimationFrame(anim); anim = 1; R.dispose(); R.forceContextLoss(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
