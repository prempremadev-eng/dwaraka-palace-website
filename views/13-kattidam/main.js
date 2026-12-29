import * as T from './three.module.min.js';
import { build, sky, solids } from './world.js?v=6';
import { person } from './person.js?v=5';
import { room, dress, blocks, lamps, shine, decoRoot } from './deco.js?v=6';
import { vehicle, slant } from './vandi.js?v=5';
import { sound } from './sound.js?v=5';
import { U, prepare } from './build.js';
const $ = s => document.querySelector(s), phone = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600, q = new URLSearchParams(location.search);
const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; $('#kaatchi').appendChild(renderer.domElement);
const scene = new T.Scene(); scene.fog = new T.Fog('#b4c9da', 320, 2300); const cam = new T.PerspectiveCamera(60, 1, .3, 5200);
const dome = sky(), pm = new T.PMREMGenerator(renderer), es = new T.Scene(), under = new T.Mesh(new T.CircleGeometry(3000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), new T.MeshBasicMaterial()); scene.add(dome);
const sun = new T.DirectionalLight('#fff', 1); sun.castShadow = true; const n = phone ? 2048 : 4096; sun.shadow.mapSize.set(n, n); Object.assign(sun.shadow.camera, { left: -205, right: 205, top: 170, bottom: -170, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = phone ? .35 : .2; sun.target.position.set(0, 0, 72); const hemi = new T.HemisphereLight('#fff', '#888', .7); scene.add(sun, sun.target, hemi);
const world = build(scene, renderer, phone), man = person(); scene.add(man.root, man.shadow);

/* day, evening (the sun goes down behind the road), night */
const C = (o, k, v) => o.uniforms[k].value.setRGB(...v), MODES = {
  day: { sun: ['#fff0d8', 3.5, [.62, .78, -.12]], hemi: ['#cfe2ff', '#8d8069', .75], exp: .92, fog: '#b4c9da', under: '#8f877a', lo: [.47, .67, .88], hi: [.07, .23, .60], ca: [.70, .75, .82], cb: [1.05, 1.03, 1], sc: [1, .93, .8], at: [.62, .78, -.12], wide: .1, star: 0, sea: [1, 1, 1], glow: 1, sh: .46, lamp: 0 },
  eve: { sun: ['#ff9548', 3.4, [-.42, .46, .78]], hemi: ['#e3b4b8', '#7b5a4c', .62], exp: .95, fog: '#d8a58c', under: '#7a5a4c', lo: [.98, .52, .30], hi: [.20, .20, .46], ca: [.55, .30, .36], cb: [1.15, .62, .40], sc: [1.2, .62, .25], at: [-.40, .13, .90], wide: .55, star: 0, sea: [.95, .66, .58], glow: .7, sh: .40, lamp: .55 },
  night: { sun: ['#9db8ff', .34, [.62, .78, -.12]], hemi: ['#40588c', '#231f22', .42], exp: 1.12, fog: '#0d1729', under: '#14151b', lo: [.030, .052, .105], hi: [.006, .012, .038], ca: [.02, .03, .06], cb: [.05, .065, .11], sc: [.5, .6, .8], at: [.45, .62, -.64], wide: .03, star: .8, sea: [.10, .14, .22], glow: .16, sh: .30, lamp: 1 } };
const envs = {}, lampsOn = lamps(scene), five = Array.from({ length: 5 }, () => { const l = new T.PointLight('#fff', 0, 50, 1.6); scene.add(l); return l; });
const IN = [[58.5, -52, 10.5, '#fff1de', 150, 46], [58.5, -16, 11, '#fff1de', 170, 70], [58.5, 20, 11, '#fff1de', 170, 60], [27, 4.6, 10.5, '#fff1de', 70, 40]], OUT = [[.9, -53, 6.5, '#ffd9b8', 230, 40], [.9, -22, 6.5, '#ffd9b8', 230, 40], [5, 5, 8, '#ffd2a0', 220, 38], [40, -6, 9, '#fff1de', 330, 80]];
let mode = 'day', wasIn = null;
function light(inside) {
  wasIn = inside; const m = MODES[mode], d = m.sun[2]; hemi.color.set(inside ? '#fff6ec' : m.hemi[0]); hemi.groundColor.set(inside ? '#a89a88' : m.hemi[1]); hemi.intensity = inside ? .72 : m.hemi[2];
  scene.environment = envs[inside ? 'day' : mode] || envs[mode]; scene.environmentIntensity = inside ? .7 : 1; const a = inside ? [-.35, .1, .22] : [-d[0] / d[1], -d[2] / d[1], m.sh]; man.slant(...a); slant(-d[0] / d[1], -d[2] / d[1], m.sh);
  (inside ? IN : OUT).forEach((q, i) => { const l = five[i]; l.position.set(q[0], q[2], -q[1]); l.color.set(q[3]); l.distance = q[5]; l.intensity = q[4] * (inside ? 1 : i === 3 ? Math.max(.55, m.lamp) : m.lamp); }); five[4].color.set('#ffe3c2'); five[4].distance = 60; five[4].intensity = inside ? 0 : mode === 'night' ? 190 : 0;
}
function sky3(k) { const m = MODES[k], u = dome.material; for (const c of ['lo', 'hi', 'ca', 'cb', 'sc']) C(u, c, m[c]); u.uniforms.sd.value.set(...m.at).normalize(); u.uniforms.wide.value = m.wide; u.uniforms.star.value = m.star; }
function setMode(k) {
  for (const e of new Set([k, 'day'])) if (!envs[e]) { sky3(e); under.material.color.set(MODES[e].under); const p = dome.position.clone(); dome.position.set(0, 0, 0); es.add(dome, under); envs[e] = pm.fromScene(es, 0, 1, 5000).texture; scene.add(dome); dome.position.copy(p); }
  mode = k; const m = MODES[k]; sky3(k); sun.color.set(m.sun[0]); sun.intensity = m.sun[1]; sun.position.set(...m.sun[2]).multiplyScalar(300).add(sun.target.position); scene.fog.color.set(m.fog); renderer.toneMappingExposure = m.exp; world.sea.material.uniforms.dim.value.setRGB(...m.sea);
  world.sea.parent.traverse(o => { let p = o; while (p) { if (p === decoRoot || p.userData.own) return; p = p.parent; } const q = o.material; if (!q || !q.emissive || q.emissive.getHex() === 0) return; q.userData.e0 ??= q.emissiveIntensity; q.emissiveIntensity = q.userData[k] ?? q.userData.e0 * m.glow; });
  shine(['day', 'eve', 'night'].indexOf(k)); lampsOn(k !== 'day'); light(!!wasIn); renderer.shadowMap.needsUpdate = true; document.querySelectorAll('#neram button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === k));
}
document.querySelectorAll('#neram button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));

/* where the person stands: X, Y, heading in degrees (0 = towards the sea) */
const places = { left: [-60, -256, -72], right: [-152, -256, 72], gate: [-106, -249, 4], parking: [-27, -139, 0], hall: [-30, -18, 86], path: [.9, -68, 0], inside: [58.5, 20, 180], back: [58.5, 22, 0], beach: [20, 62, 62], sand: [-19.8, 80, 0] };
let revView = null; const snd = sound(); const me = { x: 0, y: 0, h: 0, v: 0, w: 0, view: 0 }; let look = 0, pitch = 0;
const go = k => { const p = places[k]; me.x = p[0]; me.y = p[1]; me.h = me.view = p[2] * Math.PI / 180; me.v = me.w = 0; auto = null; if (on && zone(p[0], p[1])) { on.show(false); on = null; hornFor(null); man.sit(null); } look = pitch = 0; snap = true; revView = null; tour(k === 'inside' || k === 'back'); document.querySelectorAll('#idam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); }; let snap = true, auto = null;

/* buttons, keys, swipe */
const key = { f: 0, b: 0, l: 0, r: 0 }, map = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const used = () => { document.body.classList.add('thodangiyachu'); auto = null; $('#ulle').setAttribute('aria-pressed', false); };
addEventListener('keydown', e => { const k = map[e.code]; if (k && !e.ctrlKey && !e.metaKey && !e.altKey) { key[k] = 1; e.preventDefault(); used(); } }); addEventListener('keyup', e => { const k = map[e.code]; if (k) key[k] = 0; });
const press = { f: 0, b: 0, l: 0, r: 0 }, clear = () => { for (const k in key) key[k] = press[k] = 0; document.querySelectorAll('.pad button').forEach(b => b.classList.remove('on')); }; addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
document.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.k, off = () => { press[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press[k] = 1; b.classList.add('on'); used(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off); b.addEventListener('contextmenu', e => e.preventDefault()); });
let drag = null; const el = renderer.domElement; el.addEventListener('pointerdown', e => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); used(); });
el.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; me.h += (e.clientX - drag.x) / innerWidth * (phone ? 2.6 : 3.4); pitch = Math.max(-.22, Math.min(.5, pitch + (e.clientY - drag.y) / innerHeight * 1.1)); drag.x = e.clientX; drag.y = e.clientY; }); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (drag && drag.id === e.pointerId) drag = null; });
document.querySelectorAll('#idam button').forEach(b => b.addEventListener('click', () => { const v = $('#thirai'); v.classList.add('on'); setTimeout(() => { go(b.dataset.p); v.classList.remove('on'); }, 220); }));

/* he walks in by himself: from the main gate, past the parking, along the path, through the door, up the middle aisle to the stage */
const LANE = [[.9, -58], [.9, -8], [1.3, 1], [4.6, 5], [10, 4.6], [24, 4.6], [50, 4.6], [57, 1.5], [58.5, -6], [58.5, -40.5]], LOOK = [[-40, -16, 90], [-24, -50], [-8, -70], [.9, -72], ...LANE], FOOT = [[-106, -218], [-84, -196], [-58, -176], [-43, -150], [-28, -122], [-27, -92], [-31, -50], ...LOOK], RIDE = [[-122, -254], [-109, -243], [-106, -222], [-92, -200], [-62, -182], [-44, -156], [-28, -126], [-24, -100], [-25, -62], [-37, -24], [-42.6, 2], [-42.6, 39]], CAR = [...RIDE.slice(0, 8), [-23, -66], [-23, -20], [-23, 53]], SEAWAY = [[58.5, 30], [58.5, 50], [52, 62], [26, 70], [9, 70], [-8, 72], [-19.8, 86], [-19.8, 104], [-12, 130], [2, 176]], BACK = [[-30, 30], ...LOOK];
const setAuto = on => { auto = on; $('#ulle').setAttribute('aria-pressed', !!on); }, fade = f => { const v = $('#thirai'); v.classList.add('on'); setTimeout(() => { f(); v.classList.remove('on'); }, 220); };
let out = false; function tour(b) { out = b; $('#ulle').textContent = b ? '▶ பின் கேட் வழியா பீச்சுக்கு' : '▶ கேட் முதல் மேடை வரை'; }
$('#ulle').addEventListener('click', () => { if (auto) return setAuto(null); if (out && me.x > 17 && me.x < 100 && me.y > -46 && me.y < 38) { document.body.classList.add('thodangiyachu'); const f = () => setAuto({ i: me.y > 28 ? 1 : 0, R: SEAWAY }); return Math.abs(me.x - 58.5) < 3 ? f() : fade(() => { me.x = 58.5; me.h = me.view = 0; snap = true; f(); }); } document.body.classList.add('thodangiyachu'); fade(() => { if (pick === 'walk') { go('gate'); setAuto({ i: 0, R: FOOT }); } else { go('gate'); me.x = -158; me.y = -254; me.h = me.view = Math.PI / 2; mount(pick); setAuto({ i: 0, R: pick === 'car' ? CAR : RIDE, ride: true, horn: 1 }); } }); });
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function steer(dt) {
  const A = auto, p = A.R[A.i], dx = p[0] - me.x, dy = p[1] - me.y, end = A.i === A.R.length - 1, l = Math.hypot(dx, dy);
  // the car goes straight past its place, stops, and backs in: its tail to the wall, its front to the mandapam
  if (A.rev) { A.rev += dt; if (A.rev < 1.7) return 1e-6; if (A.rev > 25 || (me.h > 1.5 && me.x < -37.2)) { A.rev = 0; A.wait = 1.6; return 1e-6; } me.h = Math.min(Math.PI / 2, me.h + Math.max(0, -me.v) * dt / 13); return -1; }
  if (A.horn && me.y > -212) { A.horn = 0; snd.horn(on && on.k); }
  // at the front he stops, turns to the mandapam and looks at it for a moment before walking on
  if (A.look > 0) { A.look -= dt; const tall = cam.aspect < 1, f = tall ? A.face + .5 * Math.sin(Math.min(1, (A.full - A.look) / (A.full - .6)) * Math.PI * 2) * Math.min(1, (A.full - A.look) / .8) : A.face, d = wrap(f - me.h); me.h += Math.max(-1.3 * dt, Math.min(1.3 * dt, d)); if (A.look <= 0) A.i++; return 1e-6; }
  if (A.wait > 0) { A.wait -= dt; if (A.wait <= 0) { dismount(); setAuto({ i: 0, R: BACK }); } return 1e-6; }
  if (l < (end ? (A.ride ? 2 : .7) : A.ride ? 5 : p[2] !== undefined ? .8 : 2)) { if (p[2] !== undefined && !end) { A.look = A.full = cam.aspect < 1 ? 6 : 3.4; A.face = p[2] * Math.PI / 180; return 1e-6; } if (end) { if (A.R === CAR) { A.rev = 1; me.h = wrap(me.h); revView = -1.95; } else if (A.ride) A.wait = 1.1; else { setAuto(null); tour(A.R !== SEAWAY); } return 1e-6; } A.i++; return 1; }
  const d = wrap(Math.atan2(dx, dy) - me.h), t = A.ride ? 1.15 : 1.5; me.h += Math.max(-t * dt, Math.min(t * dt, d)); return A.ride ? Math.min(1, (end ? .12 + l / 26 : 1)) * (Math.abs(d) > .5 ? .5 : 1) : Math.abs(d) > .9 ? .45 : (A.R === FOOT || A.R === BACK) && !LANE.includes(p) ? 1.4 : 1;     // a little faster on the long way from the gate
}

/* riding: pick is what the buttons say, on is what he sits on now, left is what stands parked */
let pick = 'walk', on = null, parked = null; const zone = (x, y) => (x > -5.5 && x < 17 && y > -66 && y < 42) || (x > 15 && y > -70 && y < 105);
const vchip = () => document.querySelectorAll('#vandi button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick));
function mount(k) { if (parked) { parked.show(false); parked = null; } if (on) on.show(false); on = vehicle(scene, k); on.riding(true); on.show(true); hornFor(k); man.sit(on); me.v = 0; snap = true; }
const hornFor = k => { const b = $('#horn'); b.hidden = $('#irangu').hidden = !k; b.textContent = k === 'horse' ? 'கனைப்பு' : 'ஹார்ன்'; };
function dismount() { if (!on) return; hornFor(null); const v = on; on = null; parked = v; v.riding(false); v.at(me.x, me.y, me.h); v.shade(); man.sit(null); me.v = 0; snd.door(v.k); revView = null; turn = .9; const c = Math.cos(me.h), n = Math.sin(me.h), w = v.R + 1.5; me.x += c * w; me.y -= n * w; }
document.querySelectorAll('#vandi button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.v; setAuto(null); if (k === pick && k !== 'walk' && on) return; pick = k; vchip(); document.body.classList.add('thodangiyachu'); if (k === 'walk') return dismount(); fade(() => { if (zone(me.x, me.y)) { const keep = pick; go('parking'); pick = keep; } mount(k); }); }));

/* decorations */
let decoNow = ''; const chip = k => document.querySelectorAll('#alan button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === k));
async function wear(k) { if (k === 'chola' && decoNow && decoNow !== 'chola' && mode === 'day') setMode('night'); decoNow = k; chip(k); document.body.classList.add('varudhu'); try { await dress(scene, k); if (decoNow === k) shade(); } catch (e) { console.error(e); if (decoNow === k) { decoNow = 'none'; chip('none'); } } if (decoNow === k || decoNow === 'none') document.body.classList.remove('varudhu'); if (window.music) music(); }
const shade = () => { renderer.shadowMap.needsUpdate = true; };
document.querySelectorAll('#alan button').forEach(b => b.addEventListener('click', () => wear(b.dataset.d)));

/* walls */
const all = () => { const S = solids.concat(blocks()); if (parked) { const r = parked.R, l = parked.k === 'car' ? 7.4 : r * 1.6, w = r * .8, s = Math.abs(Math.sin(parked.h)) > .7, a = s ? l : w, b = s ? w : l; S.push([parked.x - a, parked.x + a, parked.y - b, parked.y + b, 4]); } return S; }; function push() { const R = on ? on.R : 1.25, S = all(); for (let i = 0; i < 3; i++) for (const [a, b, c, d] of S) { const x = Math.max(a, Math.min(b, me.x)), y = Math.max(c, Math.min(d, me.y)), dx = me.x - x, dy = me.y - y, l = Math.hypot(dx, dy); if (l >= R) continue; if (l > 1e-4) { me.x = x + dx / l * R; me.y = y + dy / l * R; } else { const o = [[me.x - a, -1, 0], [b - me.x, 1, 0], [me.y - c, 0, -1], [d - me.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; me.x += o[1] * (o[0] + R); me.y += o[2] * (o[0] + R); } } me.x = Math.max(-190, Math.min(130, me.x)); me.y = Math.max(-262, Math.min(206, me.y)); }
let wall = []; const free = (x, y, z) => !wall.some(([a, b, c, d, h]) => z < h && x > a - .5 && x < b + .5 && y > c - .5 && y < d + .5);
let dist = 15, base = .2, turn = 5.5; const eye = new T.Vector3(), at = new T.Vector3();
function frame0(dt, t) { wall = all();
  const g = auto ? steer(dt) : 0, f = g || Math.max(key.f, press.f) - Math.max(key.b, press.b), r = Math.max(key.r, press.r) - Math.max(key.l, press.l), e = (a, k) => 1 - Math.exp(-dt * k);
  me.v += ((f > 0 ? (on ? on.speed : 7.2) * f : f < 0 ? (on ? -5 : -3.4) : 0) - me.v) * e(0, on ? 1.7 : 5); if (Math.abs(me.v) < .02) me.v = 0; me.w += (r * (on ? Math.min(1.1, .25 + Math.abs(me.v) / 11) : 1.25) - me.w) * e(0, 8); me.h += me.w * dt;
  const ox = me.x, oy = me.y; me.x += Math.sin(me.h) * me.v * dt; me.y += Math.cos(me.h) * me.v * dt; push(); if (on && !auto && zone(me.x, me.y)) { me.x = ox; me.y = oy; pick = 'walk'; vchip(); dismount(); } const real = Math.hypot(me.x - ox, me.y - oy) / Math.max(dt, 1e-3) * Math.sign(me.v || 1);
  { const far = !parked || on || auto || Math.hypot(me.x - parked.x, me.y - parked.y) > 12, b = $('#yeru'); if (b.hidden !== far) b.hidden = far; }
  turn += (5.5 - turn) * e(0, .8); if (snap) me.view = me.h; else me.view += wrap((revView ?? me.h) - me.view) * e(0, revView === null ? turn : 1.1);
  snd.tick(dt, on && on.k, Math.abs(real) < 25 ? real : 0, me.x > 17 && me.x < 100 && me.y > -70 && me.y < 38 ? 'hall' : me.y > 106 || (me.x > 17 && me.y > 52.5 && me.y < 104) ? 'soft' : 'stone', me.y, !!(auto && auto.rev) && me.v < -.5);
  if (on) { on.at(me.x, me.y, me.h); on.step(Math.abs(real) < 25 ? real * dt : 0, dt); on.shade(); man.ride(on, me.x, me.y, me.h, t); } else { man.root.position.x = me.x; man.root.position.z = -me.y; man.root.rotation.y = -me.h; man.step(dt, Math.abs(real) < 11 ? real : me.v, .04); }
  { const inn = me.x > 15 && me.x < 100 && me.y > -70 && me.y < 38; if (inn !== wasIn) light(inn); if (!inn) five[4].position.set(me.x - Math.sin(me.view) * 7, 12, -(me.y - Math.cos(me.view) * 7)); }
  // camera stays behind the person and comes closer if a wall is in the way
  const tall = cam.aspect < 1, room_ = me.x > 15 && me.x < 100 && me.y > -70 && me.y < 38, lane = me.x > -4 && me.x < 16 && me.y > -66 && me.y < 16, want = auto && auto.look > 0 ? 1 : on ? on.far + (tall ? 3 : 0) : room_ ? 12 : lane ? 12.5 : tall ? 15.5 : 15, s = Math.sin(me.view), c = Math.cos(me.view), side = tall ? 0 : 1, hx = me.x + c * side * .4, hy = me.y - s * side * .4; base += ((room_ ? .13 : lane ? .07 : .2) - base) * (snap ? 1 : e(0, 1.6)); let D = want; for (let d = 1.5; d <= want; d += .5) { const z = 5.6 + d * (base + pitch * .5); if (!free(hx - s * d, hy - c * d, z)) { D = Math.max(2.6, d - .8); break; } } dist += (D - dist) * (snap ? 1 : e(0, D < dist ? 12 : 2.5));
  eye.set(hx - s * dist + c * side * .6, Math.max(1.2, 5.6 + dist * (base + pitch * .5)), -(hy - c * dist - s * side * .6)); at.set(me.x + s * 14 + c * side, (tall ? 5 : 4.6) - pitch * 13, -(me.y + c * 14 - s * side)); cam.position.copy(eye); cam.lookAt(at); man.root.visible = dist > 3.2; dome.position.copy(cam.position); snap = false; world.tick(t); if (intro.on) introStep(dt); renderer.render(scene, cam);
}
/* the build: the place lands piece by piece while the camera circles it once */
const intro = { on: false, t: 0, D: 13.5, chk: 0, end: false, hold: false };
const leave = () => [man.root, man.shadow, dome];
const isLate = o => { for (let p = o; p; p = p.parent) if (p.parent === decoRoot) return p.name !== 'hall'; return false; };
function startIntro() { prepare(scene, leave(), isLate); Object.assign(intro, { on: true, t: 0, chk: 0, end: false, hold: !music.ok }); document.body.classList.toggle('hold', intro.hold); U.uB.value = 0; sun.castShadow = false; setAuto(null); document.body.classList.add('intro'); $('#peyar').classList.remove('on'); }
function endIntro() { intro.on = false; U.uB.value = 1e4; sun.castShadow = true; renderer.shadowMap.needsUpdate = true; man.shadow.visible = true; document.body.classList.remove('intro'); $('#peyar').classList.remove('on'); snap = true; }
function introStep(dt) {
  if (!intro.hold) intro.t += dt; U.uB.value = intro.t; if ((intro.chk += dt) > .5) { intro.chk = 0; prepare(scene, leave(), isLate); }
  // world feet [x, y, height]: high over the sea behind the hall, round over the lawn, down to the front lane
  const u = Math.min(1, intro.t / intro.D), s = u * u * (3 - 2 * u), B = (a, b, c) => (1 - s) * (1 - s) * a + 2 * (1 - s) * s * b + s * s * c;
  const P = [[190, 230, 210], [-40, 150, 120], [-28, -98, 30]], L = [[60, -10, 0], [55, -5, 4], [34, -14, 7]], p = i => B(P[0][i], P[1][i], P[2][i]), l = i => B(L[0][i], L[1][i], L[2][i]);
  cam.position.set(p(0), p(2), -p(1)); cam.lookAt(l(0), l(2), -l(1)); dome.position.copy(cam.position); man.root.visible = man.shadow.visible = false;
  if (intro.t > intro.D - 3) $('#peyar').classList.add('on');
  if (intro.t > intro.D + 1.5 && !intro.end) { intro.end = true; fade(endIntro); }
}
function frame(dt, t) { frame0(dt, t); }
$('#vidu').addEventListener('click', () => { if (intro.on && !intro.end) { intro.end = true; fade(endIntro); } });
$('#meendum').addEventListener('click', () => { if (!intro.on) startIntro(); });
$('#thodangu').addEventListener('click', () => { intro.hold = false; document.body.classList.remove('hold'); });
/* music: two free tracks (credits in the menu); starts with the first touch and follows the sound button */
const songs = { modern: 'isai/cheery-monday.m4a', mela: 'isai/nadaswaram.m4a' }, tune = new Audio(); tune.loop = true; tune.volume = .55; let song = 'auto';
const pickSong = () => song !== 'auto' ? song : /^(vazhai|chola)/.test(String(decoNow)) ? 'mela' : 'modern';
window.music = 1; function music() { const k = pickSong(); document.querySelectorAll('#isai button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === song)); if (k === 'none' || !snd.on || document.hidden) { tune.pause(); return; } const src = songs[k]; if (!tune.src.endsWith(src)) tune.src = src; if (tune.paused && music.ok) tune.play().catch(() => {}); }
for (const k of ['pointerup', 'keydown', 'click']) addEventListener(k, () => { music.ok = true; music(); }, true);
document.querySelectorAll('#isai button').forEach(b => b.addEventListener('click', () => { song = b.dataset.s; music(); }));
document.addEventListener('visibilitychange', () => music());
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio)); renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); } let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2); addEventListener('resize', size); size();

pick = ['car', 'horse', 'bike'].includes(q.get('v')) ? q.get('v') : 'walk'; vchip(); setMode(['day', 'eve', 'night'].includes(q.get('m')) ? q.get('m') : (q.get('d') || 'chola') === 'chola' ? 'night' : 'day'); go(q.get('p') in places ? q.get('p') : 'gate'); room(scene).then(shade); wear(['none', 'chola', 'modern', 'vazhaiy', 'vazhain', 'pink', 'white', 'green', 'screens', 'rings'].includes(q.get('d')) ? q.get('d') : 'chola');
T.DefaultLoadingManager.onLoad = () => {
  if (frame.on) return; frame.on = true; if (q.get('b') !== '0') startIntro(); shade(); if (pick !== 'walk') mount(pick); frame(.016, 0); renderer.shadowMap.autoUpdate = false; document.body.classList.add('ready');
  let last = performance.now(), slow = 0, cnt = 0; const loop = now => { const raw = now - last; last = now; if (!window.__hold) frame(Math.min(.05, raw / 1000), now / 1000); if (++cnt > 30 && raw < 400) { slow = slow * .96 + raw * .04; if (slow > 34 && ratio > .8 && cnt > 90) { ratio = Math.max(.8, ratio * .82); cnt = 31; slow = 20; size(); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
};

/* sound: starts with the first touch; one button for on and off, one for the horn */
const sb = $('#sattham'), hb = $('#horn'), sl = () => { sb.setAttribute('aria-pressed', snd.on); sb.querySelector('span').textContent = snd.on ? 'சத்தம்' : 'சத்தம் இல்லை'; }; sl(); for (const k of ['pointerup', 'keydown', 'click']) addEventListener(k, () => snd.start(), true);
sb.addEventListener('click', () => { snd.toggle(); sl(); music(); }); hb.addEventListener('click', () => { if (!snd.on) { snd.toggle(); sl(); } snd.start(); snd.horn(on && on.k); }); document.addEventListener('visibilitychange', () => snd.sleep(document.hidden)); addEventListener('pagehide', () => snd.close());
$('#irangu').addEventListener('click', () => { setAuto(null); pick = 'walk'; vchip(); document.body.classList.add('thodangiyachu'); dismount(); });
/* near the parked car, horse or bike: a button to get on again, right where it stands */
$('#yeru').addEventListener('click', () => { const p = parked; if (!p || on) return; setAuto(null); const { x, y, h, k } = p; pick = k; vchip(); snd.start(); snd.door(); mount(k); me.x = x; me.y = y; me.h = h; me.view = h; me.w = 0; $('#yeru').hidden = true; });
window.__t = { snd, get mode() { return mode; }, setMode, cam, scene, get on() { return on && on.k; }, get parked() { return parked && parked.k; }, zone, get auto() { return auto; }, get deco() { return decoNow; }, all, me, frame, renderer, go, get ratio() { return ratio; }, snap() { snap = true; } };

/* leaving the page: give the graphics memory back at once; coming back with the back button: start fresh */
addEventListener('pagehide', () => { window.__hold = 1; renderer.dispose(); renderer.forceContextLoss(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
