import * as T from './three.module.min.js';
import { build, sky, solids } from './world.js';
import { person } from './person.js';
const $ = s => document.querySelector(s), phone = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600, q = new URLSearchParams(location.search);
const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; $('#kaatchi').appendChild(renderer.domElement);
const scene = new T.Scene(); scene.fog = new T.Fog('#b4c9da', 320, 2300); const cam = new T.PerspectiveCamera(60, 1, .3, 5200);
const dome = sky(), pm = new T.PMREMGenerator(renderer), es = new T.Scene(); es.add(dome); es.add(new T.Mesh(new T.CircleGeometry(3000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), new T.MeshBasicMaterial({ color: '#8f877a' }))); scene.environment = pm.fromScene(es, 0, 1, 5000).texture; scene.add(dome);
const sun = new T.DirectionalLight('#fff0d8', 3.5); sun.position.set(.62 * 300, .78 * 300, -.12 * 300); sun.castShadow = true; const n = phone ? 2048 : 4096; sun.shadow.mapSize.set(n, n); Object.assign(sun.shadow.camera, { left: -205, right: 205, top: 170, bottom: -170, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = phone ? .35 : .2; sun.target.position.set(0, 0, 72); sun.position.add(sun.target.position); scene.add(sun, sun.target, new T.HemisphereLight('#cfe2ff', '#8d8069', .75));
const world = build(scene, renderer, phone), man = person(); scene.add(man.root, man.shadow);

/* where the person stands: X, Y, heading in degrees (0 = towards the sea) */
const places = { gate: [-106, -249, 4], parking: [-27, -139, 0], hall: [-30, -18, 86], beach: [20, 62, 62] };
const me = { x: 0, y: 0, h: 0, v: 0, w: 0, view: 0 }; let look = 0, pitch = 0;
const go = k => { const p = places[k]; me.x = p[0]; me.y = p[1]; me.h = me.view = p[2] * Math.PI / 180; me.v = me.w = 0; look = pitch = 0; snap = true; document.querySelectorAll('#idam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); }; let snap = true;

/* buttons, keys, swipe */
const key = { f: 0, b: 0, l: 0, r: 0 }, map = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const used = () => document.body.classList.add('thodangiyachu');
addEventListener('keydown', e => { const k = map[e.code]; if (k && !e.ctrlKey && !e.metaKey && !e.altKey) { key[k] = 1; e.preventDefault(); used(); } }); addEventListener('keyup', e => { const k = map[e.code]; if (k) key[k] = 0; });
const press = { f: 0, b: 0, l: 0, r: 0 }, clear = () => { for (const k in key) key[k] = press[k] = 0; document.querySelectorAll('.pad button').forEach(b => b.classList.remove('on')); }; addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
document.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.k, off = () => { press[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press[k] = 1; b.classList.add('on'); used(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off); b.addEventListener('contextmenu', e => e.preventDefault()); });
let drag = null; const el = renderer.domElement; el.addEventListener('pointerdown', e => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); used(); });
el.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; me.h += (e.clientX - drag.x) / innerWidth * (phone ? 2.6 : 3.4); pitch = Math.max(-.22, Math.min(.5, pitch + (e.clientY - drag.y) / innerHeight * 1.1)); drag.x = e.clientX; drag.y = e.clientY; }); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (drag && drag.id === e.pointerId) drag = null; });
document.querySelectorAll('#idam button').forEach(b => b.addEventListener('click', () => { const v = $('#thirai'); v.classList.add('on'); setTimeout(() => { go(b.dataset.p); v.classList.remove('on'); }, 220); }));

/* walls */
const R = 1.25; function push() { for (let i = 0; i < 3; i++) for (const [a, b, c, d] of solids) { const x = Math.max(a, Math.min(b, me.x)), y = Math.max(c, Math.min(d, me.y)), dx = me.x - x, dy = me.y - y, l = Math.hypot(dx, dy); if (l >= R) continue; if (l > 1e-4) { me.x = x + dx / l * R; me.y = y + dy / l * R; } else { const o = [[me.x - a, -1, 0], [b - me.x, 1, 0], [me.y - c, 0, -1], [d - me.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; me.x += o[1] * (o[0] + R); me.y += o[2] * (o[0] + R); } } me.x = Math.max(-150, Math.min(130, me.x)); me.y = Math.max(-262, Math.min(100, me.y)); }
const free = (x, y, z) => !solids.some(([a, b, c, d, h]) => z < h && x > a - .5 && x < b + .5 && y > c - .5 && y < d + .5);
let dist = 15; const eye = new T.Vector3(), at = new T.Vector3();
function frame(dt, t) {
  const f = Math.max(key.f, press.f) - Math.max(key.b, press.b), r = Math.max(key.r, press.r) - Math.max(key.l, press.l), e = (a, k) => 1 - Math.exp(-dt * k);
  me.v += ((f > 0 ? 7.2 : f < 0 ? -3.4 : 0) - me.v) * e(0, 5); if (Math.abs(me.v) < .02) me.v = 0; me.w += (r * 1.25 - me.w) * e(0, 8); me.h += me.w * dt;
  const ox = me.x, oy = me.y; me.x += Math.sin(me.h) * me.v * dt; me.y += Math.cos(me.h) * me.v * dt; push(); const real = Math.hypot(me.x - ox, me.y - oy) / Math.max(dt, 1e-3) * Math.sign(me.v || 1);
  me.view += (me.h - me.view) * (snap ? 1 : e(0, 5.5)); man.root.position.x = me.x; man.root.position.z = -me.y; man.root.rotation.y = -me.h; man.step(dt, Math.abs(real) < 8 ? real : me.v, .04);
  // camera stays behind the person and comes closer if a wall is in the way
  const tall = cam.aspect < 1, want = tall ? 15.5 : 15, s = Math.sin(me.view), c = Math.cos(me.view), side = tall ? 0 : 1, hx = me.x + c * side * .4, hy = me.y - s * side * .4; let D = want; for (let d = 1.5; d <= want; d += .5) { const z = 5.6 + d * (.2 + pitch * .5); if (!free(hx - s * d, hy - c * d, z)) { D = Math.max(2.6, d - .8); break; } } dist += (D - dist) * (snap ? 1 : e(0, D < dist ? 12 : 2.5));
  eye.set(hx - s * dist + c * side * .6, Math.max(1.2, 5.6 + dist * (.2 + pitch * .5)), -(hy - c * dist - s * side * .6)); at.set(me.x + s * 14 + c * side, (tall ? 5 : 4.6) - pitch * 13, -(me.y + c * 14 - s * side)); cam.position.copy(eye); cam.lookAt(at); man.root.visible = dist > 3.2; dome.position.copy(cam.position); snap = false; world.tick(t); renderer.render(scene, cam);
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio)); renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); } let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2); addEventListener('resize', size); size();

go(q.get('p') in places ? q.get('p') : 'gate');
T.DefaultLoadingManager.onLoad = () => {
  if (frame.on) return; frame.on = true; renderer.shadowMap.needsUpdate = true; frame(.016, 0); man.root.visible = man.shadow.visible = false; world.mirror(); man.root.visible = man.shadow.visible = true; renderer.shadowMap.autoUpdate = false; document.body.classList.add('ready');
  let last = performance.now(), slow = 0, cnt = 0; const loop = now => { const raw = now - last; last = now; if (!window.__hold) frame(Math.min(.05, raw / 1000), now / 1000); if (++cnt > 30 && raw < 400) { slow = slow * .96 + raw * .04; if (slow > 34 && ratio > .8 && cnt > 90) { ratio = Math.max(.8, ratio * .82); cnt = 31; slow = 20; size(); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
};
window.__t = { me, frame, renderer, go, get ratio() { return ratio; }, snap() { snap = true; } };
