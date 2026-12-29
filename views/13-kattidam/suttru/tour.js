// 360° tour: each spot is one equirectangular Blender Cycles render. World frame: X toward the hall, Y toward the sea, Z up (feet).
// A Blender panorama with yaw Y puts world heading Y at the image centre; we draw it on a sphere with a shader that maps direction -> uv.
import * as T from '../three.module.min.js';

const CHOLA = {
  v0: { n: 'முன்பக்கம் (முழுதும்)', p: [-30, -14, 5.4], yaw: -90, photo: 'chola-cwide', go: ['v1'] },
  v1: { n: 'தொடக்க வாசல்', p: [.9, -82, 5.4], yaw: 0, photo: 'chola-cwide', go: ['v0', 'v2'] },
  v2: { n: 'தங்க வழித்தடம்', p: [.9, -44, 5.4], yaw: 0, photo: 'chola-cright', go: ['v1', 'v3'] },
  v3: { n: 'பிள்ளையார் & வாசல்', p: [5.5, 3.5, 5.4], yaw: 0, photo: 'chola-cgod', go: ['v2', 'v4'] },
  v4: { n: 'மண்டபம் உள்ளே', p: [58.5, -4, 5.4], yaw: 180, photo: 'chola-cstage', go: ['v3', 'v5', 'v7'] },
  v5: { n: 'மேடை முன்', p: [58.5, -40, 5.6], yaw: 180, photo: 'chola-cstage', go: ['v4', 'v6'] },
  v6: { n: 'தாலி மண்டப்', p: [58.5, -50.5, 8.4], yaw: 180, photo: 'chola-cmana', go: ['v5'] },
  v7: { n: 'கடல் பக்க புல்வெளி', p: [58, 84, 5.4], yaw: 0, look: 35, photo: 'chola-coonjal', go: ['v4', 'v8'] },
  v8: { n: 'தாமரை தோட்டம்', p: [107, 71, 6.5], yaw: -90, photo: 'chola-clotus', go: ['v7'] },
};
// Ivory (modern) design: day light, 8K renders split into two 4096 halves (hi: true) so zoom stays sharp.
const IVORY = {
  m0: { n: 'முன்பக்கம் (ஐவரி)', p: [-13, -26, 5.4], yaw: -90, photo: 'modern-pwide', hi: true, go: [] },
};
const D = new URLSearchParams(location.search).get('d') === 'chola' ? 'chola' : 'modern';
const SPOTS = D === 'chola' ? CHOLA : IVORY;
const R = Math.PI / 180, $ = s => document.querySelector(s);
const renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); document.body.prepend(renderer.domElement);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(75, 1, .1, 1000);
const mat = new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false,
  uniforms: { map: { value: null }, map2: { value: null }, mapL: { value: null }, mapR: { value: null }, hi: { value: 0 }, yaw: { value: 0 }, yaw2: { value: 0 }, mixv: { value: 1 } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D map, map2, mapL, mapR; uniform float yaw, yaw2, mixv, hi; varying vec3 d;
    vec2 uvOf(vec3 w, float y){ float h = atan(-w.x, w.y); float u = .5 + (y - h) / 6.2831853; return vec2(fract(u), .5 + asin(clamp(w.z / length(w), -1., 1.)) / 3.1415927); }
    void main(){ vec3 w = vec3(d.x, -d.z, d.y); vec2 q = uvOf(w, yaw); vec4 a = texture2D(map, q), b = texture2D(map2, uvOf(w, yaw2));
      if (hi > .5) a = q.x < .5 ? texture2D(mapL, vec2(q.x * 2., q.y)) : texture2D(mapR, vec2(q.x * 2. - 1., q.y));
      gl_FragColor = mix(b, a, mixv);
    #include <colorspace_fragment>
    }`,
});
scene.add(new T.Mesh(new T.SphereGeometry(500, 96, 48), mat));
const loader = new T.TextureLoader(), cache = {};
const load = f => cache[f] || (cache[f] = new Promise((ok, no) => loader.load(`360/${f}?v=3`, t => { t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.wrapS = T.ClampToEdgeWrapping; ok(t); }, undefined, no)));
const tex = k => load(`${D}-${k}.jpg`);
let hiFor = null;
const minF = () => mat.uniforms.hi.value ? 28 : 50;     // sharp 8K picture can zoom in more without breaking
function sharp(k) {                                        // after the quick picture, swap in the two sharp halves
  if (!SPOTS[k].hi) return;
  $('#load').textContent = 'தெளிவான படம் ஏற்றுகிறது…';
  Promise.all([load(`${D}-${k}-L.jpg`), load(`${D}-${k}-R.jpg`)]).then(([l, r]) => {
    if (cur !== k) return; mat.uniforms.mapL.value = l; mat.uniforms.mapR.value = r; mat.uniforms.hi.value = 1; hiFor = k; $('#load').textContent = '';
  }).catch(() => { $('#load').textContent = ''; });
}

let cur = null, head = 0, pitch = 0, fov = 75, hots = [];
const dirOf = (from, to) => { const dx = to[0] - from[0], dy = to[1] - from[1]; return Math.atan2(-dx, dy); };
function build() {
  hots.forEach(h => h.el.remove()); hots = [];
  for (const k of SPOTS[cur].go) {
    const el = document.createElement('button'); el.className = 'hot'; el.innerHTML = `<i>➜</i>${SPOTS[k].n}`;
    el.onclick = () => goTo(k); document.body.append(el); hots.push({ el, h: dirOf(SPOTS[cur].p, SPOTS[k].p), k });
  }
  $('#peyar').textContent = SPOTS[cur].n;
  document.querySelectorAll('#keezh button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cur));
}
async function goTo(k, first) {
  if (k === cur) return; $('#load').textContent = 'ஏற்றுகிறது…';
  const t = await tex(k); $('#load').textContent = '';
  head = (SPOTS[k].look ?? SPOTS[k].yaw) * R;                               // always arrive facing the spot's best view
  mat.uniforms.map2.value = mat.uniforms.map.value || t; mat.uniforms.yaw2.value = mat.uniforms.yaw.value;
  mat.uniforms.map.value = t; mat.uniforms.yaw.value = SPOTS[k].yaw * R; mat.uniforms.mixv.value = first ? 1 : 0; mat.uniforms.hi.value = 0;
  cur = k; pitch = 0; build(); history.replaceState(null, '', '#' + k);
  sharp(k); SPOTS[k].go.forEach(tex);                      // sharp version, then preload next spots
}
const kz = $('#keezh');
for (const k in SPOTS) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.k = k; b.textContent = SPOTS[k].n; b.onclick = () => goTo(k); kz.append(b); }

// look around: drag, wheel / pinch zoom, arrow keys
let drag = null, pts = new Map(), pinch = 0, idle = 0;
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; idle = 0; hideHelp(); });
el.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) fov = Math.min(95, Math.max(minF(), fov * pinch / dd)); pinch = dd; return; }
  const k = fov / innerHeight; head += (e.clientX - drag[0]) * k * R; pitch = Math.max(-80 * R, Math.min(80 * R, pitch + (e.clientY - drag[1]) * k * R)); drag = [e.clientX, e.clientY];
});
const up = e => { pts.delete(e.pointerId); pinch = 0; };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
addEventListener('wheel', e => { fov = Math.min(95, Math.max(minF(), fov + e.deltaY * .04)); }, { passive: true });
addEventListener('keydown', e => { const s = 4 * R; if (e.key === 'ArrowLeft') head += s; if (e.key === 'ArrowRight') head -= s; if (e.key === 'ArrowUp') pitch += s; if (e.key === 'ArrowDown') pitch -= s; if (e.key === 'Escape') $('#padam').hidden = true; });
function hideHelp() { $('#udhavi').style.opacity = 0; }
setTimeout(hideHelp, 5000);

// real (AI) photo of this spot
$('#nijamBtn').onclick = () => { const s = SPOTS[cur], p = $('#padam'); p.querySelector('img').src = `../nijam/${s.photo}.jpg`; p.querySelector('img').alt = s.n; p.querySelector('span').textContent = `${s.n}: நிஜத்தில் இப்படி இருக்கும் (AI படம்) · தொட்டால் மூடும்`; p.hidden = false; };
{ const i = document.createElement('img'); i.alt = ''; $('#padam').prepend(i); }
$('#padam').onclick = () => { $('#padam').hidden = true; };

// music: starts only when the visitor taps the button
const song = new Audio(D === 'chola' ? '../isai/nadaswaram.m4a' : '../isai/cheery-monday.m4a'); song.loop = true; song.volume = .5;
$('#isaiBtn').onclick = () => { const on = song.paused; on ? song.play() : song.pause(); $('#isaiBtn').setAttribute('aria-pressed', on); };
document.addEventListener('visibilitychange', () => { if (document.hidden) song.pause(); });

const v = new T.Vector3();
function resize() { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; }
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(.1, (now - last) / 1000); last = now; idle += dt;
  if (idle > 8 && !pts.size) head += dt * 2.5 * R;            // slow auto-turn when nobody touches it
  const u = mat.uniforms.mixv; if (u.value < 1) u.value = Math.min(1, u.value + dt * 2.2);
  cam.fov += (fov - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix();
  const cp = Math.cos(pitch); cam.lookAt(-Math.sin(head) * cp, Math.sin(pitch), -Math.cos(head) * cp);
  for (const h of hots) {                                       // place arrows on screen, a little below the horizon
    v.set(-Math.sin(h.h) * .97, -.25, -Math.cos(h.h) * .97).project(cam);
    const show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    h.el.style.display = show ? '' : 'none';
    if (show) h.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`;
  }
  renderer.render(scene, cam);
});
document.querySelector('#mel small').textContent = (D === 'chola' ? 'சோழ ராயல் நைட்' : 'ஐவரி மாடர்ன் (பகல்)') + ' · 360° (Blender 3D, சரியான அளவு)';
document.title = 'Dwaraka Palace: ' + (D === 'chola' ? 'சோழ ராயல் நைட்' : 'ஐவரி மாடர்ன்') + ' 360° சுற்றுலா';
if (D !== 'chola') $('#credit').textContent = 'இசை: “Cheery Monday”, Kevin MacLeod (incompetech.com), CC BY 4.0';
goTo(location.hash.slice(1) in SPOTS ? location.hash.slice(1) : Object.keys(SPOTS)[0], true);
