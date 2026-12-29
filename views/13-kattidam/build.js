// The place builds itself: every piece starts high in the sky, spins down and lands in its real spot.
// The mandapam comes first, then the buildings around it, the trees last. The decoration lands after that.
// Works on the GPU: each piece knows its own centre (attribute aPc, or the instance position).
import * as T from './three.module.min.js';

export const U = { uB: { value: 1e4 }, uLateAt: { value: 8.5 } };   // uB = seconds since the build started
const HUGE = 150;                                                      // ground, sand and roads are already there

// centre of one piece, in the mesh's own coordinates; huge flat pieces get y = -999 (never move)
export function centre(g) {
  g.computeBoundingBox(); const b = g.boundingBox, s = new T.Vector3(); b.getSize(s);
  const c = new T.Vector3(); b.getCenter(c); if (Math.max(s.x, s.z) > HUGE) c.y = -999; return c;
}

const CODE = `
#ifdef USE_INSTANCING
  mat4 MM = modelMatrix * instanceMatrix; vec3 pc = vec3(0.);
#else
  mat4 MM = modelMatrix; vec3 pc = aPc;
#endif
  if (pc.y > -500.) {
    vec3 wc = (MM * vec4(pc, 1.)).xyz;
    float dd = length(wc.xz - vec2(58., 16.));
    float rn = fract(sin(dot(wc.xz + wc.y, vec2(12.9898, 78.233))) * 43758.5453);
    float dl = uLate * uLateAt + min(dd / 240., 1.) * 5. + clamp(wc.y / 45., 0., 1.) * 1.1 + rn * (.9 + uLate * .8);
    float e = clamp((uB - dl) / 1.35, 0., 1.), k = 1. - e;
    vec3 r = vec3(MM[0].y, MM[1].y, MM[2].y), ax = normalize(r), up = r / max(dot(r, r), 1e-6);
    float a = k * k * 3.2, s = smoothstep(0., .2, e);
    vec3 q = (transformed - pc) * s;
    q = q * cos(a) + cross(ax, q) * sin(a) + ax * dot(ax, q) * (1. - cos(a));
    transformed = pc + q + up * (95. * k * k);
  }
`;

function patchMat(m, late) {
  if (!m || m.userData.vfx !== undefined || !m.isMeshStandardMaterial) return;
  m.userData.vfx = late; const L = { value: late };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uB: U.uB, uLateAt: U.uLateAt, uLate: L });
    sh.vertexShader = 'uniform float uB, uLateAt, uLate;\nattribute vec3 aPc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CODE);
  };
  m.customProgramCacheKey = () => 'vfx' + late; m.needsUpdate = true;
}

// walk the scene and get every new mesh ready; skip = objects to leave alone (the person, the sky)
export function prepare(scene, skip, isLate) {
  scene.traverse(o => {
    if (!o.isMesh || o.userData.vfxDone) return;
    for (let p = o; p; p = p.parent) if (skip.includes(p)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material]; if (!mats.some(m => m && m.isMeshStandardMaterial)) return;
    const g = o.geometry;
    if (!g.attributes.aPc) { const c = centre(g), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z], i * 3); g.setAttribute('aPc', new T.BufferAttribute(a, 3)); }
    const late = isLate(o) ? 1 : 0; mats.forEach(m => patchMat(m, late));
    o.frustumCulled = false; o.userData.vfxDone = true;
  });
}
