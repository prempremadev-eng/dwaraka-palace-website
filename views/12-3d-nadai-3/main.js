import * as T from './three.module.min.js';
import { build, sky, solids } from './world.js';
import { person } from './person.js';
import { room, dress, blocks } from './deco.js';
import { vehicle } from './vandi.js';
const $ = s => document.querySelector(s), phone = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600, q = new URLSearchParams(location.search);
const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; $('#kaatchi').appendChild(renderer.domElement);
const scene = new T.Scene(); scene.fog = new T.Fog('#b4c9da', 320, 2300); const cam = new T.PerspectiveCamera(60, 1, .3, 5200);
const dome = sky(), pm = new T.PMREMGenerator(renderer), es = new T.Scene(); es.add(dome); es.add(new T.Mesh(new T.CircleGeometry(3000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), new T.MeshBasicMaterial({ color: '#8f877a' }))); scene.environment = pm.fromScene(es, 0, 1, 5000).texture; scene.add(dome);
const sun = new T.DirectionalLight('#fff0d8', 3.5); sun.position.set(.62 * 300, .78 * 300, -.12 * 300); sun.castShadow = true; const n = phone ? 2048 : 4096; sun.shadow.mapSize.set(n, n); Object.assign(sun.shadow.camera, { left: -205, right: 205, top: 170, bottom: -170, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = phone ? .35 : .2; sun.target.position.set(0, 0, 72); sun.position.add(sun.target.position); scene.add(sun, sun.target, new T.HemisphereLight('#cfe2ff', '#8d8069', .75));
const world = build(scene, renderer, phone), man = person(); scene.add(man.root, man.shadow);

/* where the person stands: X, Y, heading in degrees (0 = towards the sea) */
const places = { left: [-60, -256, -72], right: [-152, -256, 72], gate: [-106, -249, 4], parking: [-27, -139, 0], hall: [-30, -18, 86], path: [.9, -68, 0], inside: [58.5, 20, 180], beach: [20, 62, 62] };
const me = { x: 0, y: 0, h: 0, v: 0, w: 0, view: 0 }; let look = 0, pitch = 0;
const go = k => { const p = places[k]; me.x = p[0]; me.y = p[1]; me.h = me.view = p[2] * Math.PI / 180; me.v = me.w = 0; auto = null; if (on && zone(p[0], p[1])) { on.show(false); on = null; man.sit(null); } look = pitch = 0; snap = true; document.querySelectorAll('#idam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); }; let snap = true, auto = null;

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
const LANE = [[.9, -58], [.9, -8], [1.3, 1], [4.6, 5], [10, 4.6], [24, 4.6], [50, 4.6], [57, 1.5], [58.5, -6], [58.5, -40.5]], FOOT = [[-106, -218], [-84, -196], [-58, -176], [-43, -150], [-28, -122], [-10, -101], [4.5, -91], [2.2, -72], ...LANE], RIDE = [[-122, -254], [-109, -243], [-106, -222], [-92, -200], [-62, -182], [-44, -156], [-28, -126], [-13, -106], [-7, -92], [-7, -73]];
const setAuto = on => { auto = on; $('#ulle').setAttribute('aria-pressed', !!on); }, fade = f => { const v = $('#thirai'); v.classList.add('on'); setTimeout(() => { f(); v.classList.remove('on'); }, 220); };
$('#ulle').addEventListener('click', () => { if (auto) return setAuto(null); document.body.classList.add('thodangiyachu'); fade(() => { if (pick === 'walk') { go('gate'); setAuto({ i: 0, R: FOOT }); } else { go('gate'); me.x = -158; me.y = -254; me.h = me.view = Math.PI / 2; mount(pick); setAuto({ i: 0, R: RIDE, ride: true }); } }); });
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function steer(dt) {
  const A = auto, p = A.R[A.i], dx = p[0] - me.x, dy = p[1] - me.y, end = A.i === A.R.length - 1, l = Math.hypot(dx, dy);
  if (A.wait > 0) { A.wait -= dt; if (A.wait <= 0) { dismount(); setAuto({ i: 0, R: LANE }); } return 1e-6; }
  if (l < (end ? (A.ride ? 1.6 : .7) : A.ride ? 5 : 2)) { if (end) { if (A.ride) A.wait = 1.1; else setAuto(null); return 1e-6; } A.i++; return 1; }
  const d = wrap(Math.atan2(dx, dy) - me.h), t = A.ride ? 1.15 : 1.5; me.h += Math.max(-t * dt, Math.min(t * dt, d)); return A.ride ? Math.min(1, (end ? .12 + l / 26 : 1)) * (Math.abs(d) > .5 ? .5 : 1) : Math.abs(d) > .9 ? .45 : A.R === FOOT && A.i < 8 ? 1.4 : 1;     // a little faster on the long way from the gate
}

/* riding: pick is what the buttons say, on is what he sits on now, left is what stands parked */
let pick = 'walk', on = null, parked = null; const zone = (x, y) => (x > -5.5 && x < 17 && y > -66 && y < 42) || (x > 15 && y > -70);
const vchip = () => document.querySelectorAll('#vandi button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick));
function mount(k) { if (parked) { parked.show(false); parked = null; } if (on) on.show(false); on = vehicle(scene, k); on.riding(true); on.show(true); man.sit(on); me.v = 0; snap = true; }
function dismount() { if (!on) return; const v = on; on = null; parked = v; v.riding(false); v.at(me.x, me.y, me.h); v.shade(); man.sit(null); me.v = 0; const c = Math.cos(me.h), n = Math.sin(me.h), w = v.R + 1.5; me.x += c * w; me.y -= n * w; }
document.querySelectorAll('#vandi button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.v; setAuto(null); if (k === pick && k !== 'walk' && on) return; pick = k; vchip(); document.body.classList.add('thodangiyachu'); if (k === 'walk') return dismount(); fade(() => { if (zone(me.x, me.y)) { const keep = pick; go('parking'); pick = keep; } mount(k); }); }));

/* decorations */
let decoNow = ''; const chip = k => document.querySelectorAll('#alan button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === k));
async function wear(k) { decoNow = k; chip(k); document.body.classList.add('varudhu'); try { await dress(scene, k); if (decoNow === k) shade(); } catch (e) { console.error(e); if (decoNow === k) { decoNow = 'none'; chip('none'); } } if (decoNow === k || decoNow === 'none') document.body.classList.remove('varudhu'); }
const shade = () => { renderer.shadowMap.needsUpdate = true; };
document.querySelectorAll('#alan button').forEach(b => b.addEventListener('click', () => wear(b.dataset.d)));

/* walls */
const all = () => { const S = solids.concat(blocks()); if (parked) { const r = parked.R; S.push([parked.x - r * .8, parked.x + r * .8, parked.y - r * 1.6, parked.y + r * 1.6, 4]); } return S; }; function push() { const R = on ? on.R : 1.25, S = all(); for (let i = 0; i < 3; i++) for (const [a, b, c, d] of S) { const x = Math.max(a, Math.min(b, me.x)), y = Math.max(c, Math.min(d, me.y)), dx = me.x - x, dy = me.y - y, l = Math.hypot(dx, dy); if (l >= R) continue; if (l > 1e-4) { me.x = x + dx / l * R; me.y = y + dy / l * R; } else { const o = [[me.x - a, -1, 0], [b - me.x, 1, 0], [me.y - c, 0, -1], [d - me.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; me.x += o[1] * (o[0] + R); me.y += o[2] * (o[0] + R); } } me.x = Math.max(-190, Math.min(130, me.x)); me.y = Math.max(-262, Math.min(100, me.y)); }
let wall = []; const free = (x, y, z) => !wall.some(([a, b, c, d, h]) => z < h && x > a - .5 && x < b + .5 && y > c - .5 && y < d + .5);
let dist = 15, base = .2; const eye = new T.Vector3(), at = new T.Vector3();
function frame(dt, t) { wall = all();
  const g = auto ? steer(dt) : 0, f = g || Math.max(key.f, press.f) - Math.max(key.b, press.b), r = Math.max(key.r, press.r) - Math.max(key.l, press.l), e = (a, k) => 1 - Math.exp(-dt * k);
  me.v += ((f > 0 ? (on ? on.speed : 7.2) * f : f < 0 ? (on ? -5 : -3.4) : 0) - me.v) * e(0, on ? 1.7 : 5); if (Math.abs(me.v) < .02) me.v = 0; me.w += (r * (on ? Math.min(1.1, .25 + Math.abs(me.v) / 11) : 1.25) - me.w) * e(0, 8); me.h += me.w * dt;
  const ox = me.x, oy = me.y; me.x += Math.sin(me.h) * me.v * dt; me.y += Math.cos(me.h) * me.v * dt; push(); if (on && !auto && zone(me.x, me.y)) { me.x = ox; me.y = oy; pick = 'walk'; vchip(); dismount(); } const real = Math.hypot(me.x - ox, me.y - oy) / Math.max(dt, 1e-3) * Math.sign(me.v || 1);
  me.view += (me.h - me.view) * (snap ? 1 : e(0, 5.5)); if (on) { on.at(me.x, me.y, me.h); on.step(Math.abs(real) < 25 ? real * dt : 0, dt); on.shade(); man.ride(on, me.x, me.y, me.h, t); } else { man.root.position.x = me.x; man.root.position.z = -me.y; man.root.rotation.y = -me.h; man.step(dt, Math.abs(real) < 11 ? real : me.v, .04); }
  // camera stays behind the person and comes closer if a wall is in the way
  const tall = cam.aspect < 1, room_ = me.x > 15 && me.x < 100 && me.y > -70 && me.y < 38, lane = me.x > -4 && me.x < 16 && me.y > -66 && me.y < 16, want = on ? on.far + (tall ? 3 : 0) : room_ ? 12 : lane ? 12.5 : tall ? 15.5 : 15, s = Math.sin(me.view), c = Math.cos(me.view), side = tall ? 0 : 1, hx = me.x + c * side * .4, hy = me.y - s * side * .4; base += ((room_ ? .13 : lane ? .07 : .2) - base) * (snap ? 1 : e(0, 1.6)); let D = want; for (let d = 1.5; d <= want; d += .5) { const z = 5.6 + d * (base + pitch * .5); if (!free(hx - s * d, hy - c * d, z)) { D = Math.max(2.6, d - .8); break; } } dist += (D - dist) * (snap ? 1 : e(0, D < dist ? 12 : 2.5));
  eye.set(hx - s * dist + c * side * .6, Math.max(1.2, 5.6 + dist * (base + pitch * .5)), -(hy - c * dist - s * side * .6)); at.set(me.x + s * 14 + c * side, (tall ? 5 : 4.6) - pitch * 13, -(me.y + c * 14 - s * side)); cam.position.copy(eye); cam.lookAt(at); man.root.visible = dist > 3.2; dome.position.copy(cam.position); snap = false; world.tick(t); renderer.render(scene, cam);
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio)); renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); } let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2); addEventListener('resize', size); size();

pick = ['car', 'horse', 'bike'].includes(q.get('v')) ? q.get('v') : 'walk'; vchip(); go(q.get('p') in places ? q.get('p') : 'gate'); room(scene).then(shade); wear(['none', 'pink', 'white', 'green', 'screens', 'rings'].includes(q.get('d')) ? q.get('d') : 'pink');
T.DefaultLoadingManager.onLoad = () => {
  if (frame.on) return; frame.on = true; shade(); if (pick !== 'walk') mount(pick); frame(.016, 0); renderer.shadowMap.autoUpdate = false; document.body.classList.add('ready');
  let last = performance.now(), slow = 0, cnt = 0; const loop = now => { const raw = now - last; last = now; if (!window.__hold) frame(Math.min(.05, raw / 1000), now / 1000); if (++cnt > 30 && raw < 400) { slow = slow * .96 + raw * .04; if (slow > 34 && ratio > .8 && cnt > 90) { ratio = Math.max(.8, ratio * .82); cnt = 31; slow = 20; size(); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
};
window.__t = { cam, scene, get on() { return on && on.k; }, get parked() { return parked && parked.k; }, zone, get auto() { return auto; }, get deco() { return decoNow; }, all, me, frame, renderer, go, get ratio() { return ratio; }, snap() { snap = true; } };
