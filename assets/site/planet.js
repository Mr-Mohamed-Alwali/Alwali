/* كوكب الأرض — three.js، نفس أسلوب مخ الجوهري: كرة داكنة، قارات نقاط، هالة، سحاب، جزيئات.
   جودة تلقائية، إيقاف عند إخفاء التاب، احترام reduced-motion، fallback لو WebGL مش متاح. */
import * as THREE from 'three';

const wrap = document.querySelector('.pl-wrap');
const canvas = document.getElementById('pl');
const fallback = document.querySelector('.pl-fallback');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;

function tier() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const small = Math.min(innerWidth, innerHeight) < 700;
  if (small || mem <= 2 || cores <= 2) return 'low';
  if (mem >= 8 && cores >= 8) return 'high';
  return 'medium';
}
const Q = tier();
const CFG = {
  high:   { seg: [128, 84], dots: 14000, stars: 1400, dust: 260, pr: 2.0,  cloud: 4 },
  medium: { seg: [96, 64],  dots: 9000,  stars: 900,  dust: 170, pr: 1.6,  cloud: 3 },
  low:    { seg: [64, 44],  dots: 5200,  stars: 420,  dust: 80,  pr: 1.25, cloud: 2 },
}[Q];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: Q !== 'low', alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  wrap.classList.add('no-gl');
  throw e;
}
if (!renderer.getContext()) { wrap.classList.add('no-gl'); throw new Error('no webgl'); }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CFG.pr));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
camera.position.set(0, 0, 4.9);

const root = new THREE.Group();          // الكوكب + الغلاف + السحاب
const tilt = new THREE.Group();          // ميل الماوس
tilt.add(root); scene.add(tilt);

/* ---------- نسيج القارات: نقرا صورة الخريطة ونحوّلها لقناع ---------- */
const R = 1;
const loader = new THREE.TextureLoader();
const mapTex = await loader.loadAsync('assets/real/earth-map.jpg');
mapTex.colorSpace = THREE.NoColorSpace;
mapTex.anisotropy = 1;

function landMask(tex, w = 512, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(tex.image, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const lum = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
    out[p] = lum > 0.34 ? 255 : 0;
  }
  return { mask: out, w, h };
}
const LM = landMask(mapTex);

/* ---------- مادة السطح ---------- */
const uniforms = {
  uMap: { value: mapTex },
  uTime: { value: 0 },
  uOcean: { value: new THREE.Color('#0e3a63') },
  uLand: { value: new THREE.Color('#3d9ad4') },
  uRim: { value: new THREE.Color('#e9b84c') },
  uRim2: { value: new THREE.Color('#5fa8ff') },
};
const surf = new THREE.Mesh(
  new THREE.SphereGeometry(R, CFG.seg[0], CFG.seg[1]),
  new THREE.ShaderMaterial({
    uniforms, transparent: true,
    vertexShader: `
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){ vUv = uv; vN = normalize(normalMatrix * normal);
        vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uOcean, uLand, uRim, uRim2; uniform float uTime;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);
        float lum = texture2D(uMap, vUv).r * 0.6 + texture2D(uMap, vUv).g * 0.4;
        float land = smoothstep(0.26, 0.44, lum);
        vec3 col = mix(uOcean, uLand, land * 0.95);
        float lit = max(dot(n, normalize(vec3(-0.55, 0.55, 0.72))), 0.0);
        col *= 0.66 + 0.80 * lit;
        col += uRim2 * fres * 1.10 + uRim * fres * fres * 0.60;
        col += uRim2 * pow(1.0 - fres, 2.0) * 0.17;
        gl_FragColor = vec4(col, 0.96);
      }`,
  })
);
root.add(surf);

/* ---------- نقاط القارات ---------- */
function dotSprite() {
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.45, 'rgba(255,255,255,.75)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sprite = dotSprite();
const landPts = [];
const want = CFG.dots;
let guard = 0;
while (landPts.length < want * 3 && guard < want * 40) {
  guard++;
  const u = Math.random(), vv = Math.random();
  const x = Math.floor(u * LM.w), y = Math.floor(vv * LM.h);
  if (!LM.mask[y * LM.w + x]) continue;
  const phi = u * Math.PI * 2, theta = Math.acos(1 - 2 * vv);
  const r = R * 1.006;
  landPts.push(
    r * Math.sin(theta) * Math.cos(phi),
    r * Math.cos(theta),
    r * Math.sin(theta) * Math.sin(phi)
  );
}
const dotGeo = new THREE.BufferGeometry();
dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(landPts, 3));
const dotMat = new THREE.PointsMaterial({
  size: 0.042, map: sprite, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, color: 0xf7dd9c, sizeAttenuation: true, opacity: 0.98,
});
root.add(new THREE.Points(dotGeo, dotMat));

/* ---------- السحاب ---------- */
const cloudMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 vP; void main(){ vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform float uTime; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      float a = mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
                    mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y), f.z);
      return a; }
    float fbm(vec3 p){ float s = 0.0, a = 0.5;
      for(int i=0;i<4;i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }
    void main(){
      vec3 p = normalize(vP) * 2.6;
      float f = fbm(p + vec3(uTime*0.02, 0.0, uTime*0.013));
      float m = smoothstep(0.52, 0.78, f);
      gl_FragColor = vec4(vec3(0.86,0.92,1.0), m * 0.20);
    }`,
});
const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, Math.max(48, CFG.seg[0] / 2), Math.max(32, CFG.seg[1] / 2)), cloudMat);
root.add(clouds);

/* ---------- الهالة ---------- */
const atmo = new THREE.Mesh(
  new THREE.SphereGeometry(R * 1.12, 64, 48),
  new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: new THREE.Color('#6fb4ff') }, uB: { value: new THREE.Color('#e9b84c') } },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      void main(){ vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position,1.0);
        vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uA, uB; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
        float f = pow(clamp(dot(n, v), 0.0, 1.0), 2.6);
        gl_FragColor = vec4(mix(uA, uB, 0.25), f * 0.55); }`,
  })
);
root.add(atmo);

/* ---------- هالة ناعمة (bloom وهمي) ---------- */
function glowSprite(color, size) {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  rg.addColorStop(0, color.replace('ALPHA', '.55'));
  rg.addColorStop(0.35, color.replace('ALPHA', '.20'));
  rg.addColorStop(1, color.replace('ALPHA', '0'));
  g.fillStyle = rg; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sp.scale.set(size, size, 1); return sp;
}
root.add(glowSprite('rgba(95,168,255,ALPHA)', 3.4));
root.add(glowSprite('rgba(233,184,76,ALPHA)', 2.1));

/* ---------- نجوم + غبار ---------- */
function shell(n, r0, r1, size, color, op) {
  const a = [];
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - 2 * Math.random()), p = Math.random() * Math.PI * 2;
    const r = r0 + Math.random() * (r1 - r0);
    a.push(r * Math.sin(t) * Math.cos(p), r * Math.cos(t), r * Math.sin(t) * Math.sin(p));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({
    size, map: sprite, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color, opacity: op, sizeAttenuation: true,
  }));
}
scene.add(shell(CFG.stars, 9, 22, 0.05, 0x9fc4ff, 0.55));
const dust = shell(CFG.dust, 1.35, 2.4, 0.028, 0xe9d3a0, 0.45);
scene.add(dust);

/* ---------- مقاس ---------- */
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize, { passive: true });

/* ---------- ميل الماوس ---------- */
let tx = 0, ty = 0, cx = 0, cy = 0;
const MAX_Y = THREE.MathUtils.degToRad(1.5);
const MAX_X = THREE.MathUtils.degToRad(2.0);
if (hover && !reduced) {
  addEventListener('mousemove', (e) => {
    tx = (e.clientX / innerWidth - 0.5) * 2 * MAX_Y;
    ty = (e.clientY / innerHeight - 0.5) * 2 * MAX_X;
  }, { passive: true });
}

/* ---------- الرندر ---------- */
let raf = 0, last = performance.now(), t0 = performance.now();
let visible = true;
document.addEventListener('visibilitychange', () => {
  visible = !document.hidden;
  if (visible) { last = performance.now(); loop(); } else cancelAnimationFrame(raf);
});

function loop() {
  cancelAnimationFrame(raf);
  if (!visible) return;
  raf = requestAnimationFrame(loop);
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const t = (now - t0) / 1000;
  uniforms.uTime.value = t; cloudMat.uniforms.uTime.value = t;

  if (!reduced) {
    root.rotation.y += dt * 0.035;
    clouds.rotation.y += dt * 0.012;
    dust.rotation.y -= dt * 0.018;
    const k = 1 + 0.006 * Math.sin(t * 0.63);
    root.scale.setScalar(k);
    // lerp 2.4 / ث
    const a = 1 - Math.exp(-2.4 * dt);
    cx += (tx - cx) * a; cy += (ty - cy) * a;
    tilt.rotation.y = cx; tilt.rotation.x = cy;
  }
  renderer.render(scene, camera);
}
loop();
document.documentElement.classList.add('pl-ok');
wrap.dataset.tier = Q;
