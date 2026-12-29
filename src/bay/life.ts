import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, GLSL3, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Object3D, PlaneGeometry, Points, Quaternion, RawShaderMaterial, Vector3, Vector4 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { air, glsl } from './light';
import { ball, celLight, drawn, hose, lanternBox, part, rod, type V3 } from './cel';
import { hull } from './boat';
import { at, heading, REACH } from './way';

/* Everything on the bay that lives and drifts, and that answers when it is touched. */

let seed = 4711;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rnd = (a = 1, b?: number) => (b === undefined ? chance() * a : a + chance() * (b - a));
const ease = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const paint = (h: string) => { const c = new Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b] as V3; };

/* ---------- a flower of petals: `u` runs from the heart to the tip ---------- */
const flower = (rings: [count: number, size: number, lift: number, turn: number][]) => {
  const p: number[] = [];
  const c: number[] = [];
  const idx: number[] = [];
  const n = 5;
  for (const [count, size, lift, turn] of rings)
    for (let k = 0; k < count; k++) {
      const a = ((k + turn) / count) * Math.PI * 2;
      const base = p.length / 3;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const w = Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * u ** 0.75)) * 0.115 * size + 0.004;
        const r = (0.05 + 0.27 * u ** 0.9) * size;
        const y = 0.03 + (0.1 * u + 0.26 * lift * u ** 1.8) * size;
        for (const s of [-1, 0, 1]) {
          p.push(Math.cos(a) * (r + (s ? 0.018 : 0)) - Math.sin(a) * w * s, y + (s ? 0.03 * size * u : 0), Math.sin(a) * (r + (s ? 0.018 : 0)) + Math.cos(a) * w * s);
          c.push(1, 1, 1, 1 - 0.72 * u);
        }
        if (i < n) for (const s of [0, 1]) { const q = base + i * 3 + s; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(c), 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const tinted = (fragment: string, extra: Partial<ConstructorParameters<typeof RawShaderMaterial>[0]> = {}, vertex = '') =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: { ...air },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip, uTime; in mat4 instanceMatrix; in vec4 aTint; in vec3 position, normal; in vec4 color; out vec3 vP, vN, vL; out vec4 vC; flat out vec4 vT;
void main() { vec3 q = position; ${vertex} vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.); vL = position; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vN.y *= uFlip; vP = vec3(w.x, w.y * uFlip, w.z); vC = color; vT = aTint; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${glsl}${celLight} in vec3 vP, vN, vL; in vec4 vC; flat in vec4 vT; out vec4 O;\nvoid main() { if (uFlip < 0. && vP.y < 0.) discard; ${fragment} }`,
    ...extra,
  });
/* light that is added: halos in the air, warm patches on the water */
const glow = (flat: boolean) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { ...air },
    vertexShader: `precision highp float; uniform mat4 viewMatrix, projectionMatrix; in mat4 instanceMatrix; in vec4 aTint; in vec3 position; out vec2 vQ; out vec3 vP; flat out vec4 vT; void main() { vec3 c = instanceMatrix[3].xyz; float s = length(instanceMatrix[0].xyz); vQ = position.xy; ${flat ? 'vec3 w = vec3(c.x, .02, c.z) + vec3(position.x * 1.5, 0., position.y * 2.3) * s;' : 'vec3 w = c + vec3(0., .25 * s, 0.) + (vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x) * position.x + vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y) * position.y) * 1.7 * s;'} vP = w; vT = aTint; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `${glsl} in vec2 vQ; in vec3 vP; flat in vec4 vT; out vec4 O; void main() { float r = dot(vQ, vQ); if (r > 1.) discard; float k = (1. - r) * (1. - r); ${flat ? 'vec2 b = texture(uStroke, vP.xz * vec2(.067, .15) + vec2(-.0062, .015) * uTime).yz; k *= .3 + .9 * smoothstep(.42, .7, b.y * .7 + b.x * .3); k *= .5;' : 'k = k * k * .5;'} k *= min(uLamps, 1.25) * (.5 + .5 * uStars) * (.8 + vT.a * 1.3); O = vec4(mix(vT.rgb, vec3(.95, .5, .24), .55) * k * exp(-distance(vP, uEye) * .024), 1.); }`,
  });

/* ---------- boats and houses farther away ---------- */
const sail = (w: number, h: number, color: string, at0: V3) => {
  const out: BufferGeometry[] = [];
  const n = 6;
  const left = (t: number) => -0.16 * w * Math.sin(t * 2.6);
  const right = (t: number) => w * (0.72 + 0.34 * Math.sin(t * 2.5 + 0.25)) * (1 - 0.42 * t * t);
  const low = (t: number, x: number) => h * t + x * 0.16 * (1 - t) + x * 0.3 * t;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    const p: number[] = [];
    const m = 6;
    const spot = (t: number, f: number, hang: number): V3 => { const x = left(t) + (right(t) - left(t)) * f; return [at0[0] + Math.sin(f * 3.1) * 0.16 * w + hang * 0.1, at0[1] + low(t, x), at0[2] - x]; };
    for (let j = 0; j < m; j++) { const [f, g] = [j / m, (j + 1) / m]; const mid = (a + b) / 2; for (const [t0, t1, h0, h1] of [[a, mid, 0, 1], [mid, b, 1, 0]] as const) p.push(...spot(t0, f, h0), ...spot(t0, g, h0), ...spot(t1, g, h1), ...spot(t0, f, h0), ...spot(t1, g, h1), ...spot(t1, f, h1)); }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.computeVertexNormals();
    const back = g.clone();
    const q = back.attributes.position.array as Float32Array;
    for (let k = 0; k < q.length; k += 9) for (let c = 0; c < 3; c++) { const t = q[k + 3 + c]; q[k + 3 + c] = q[k + 6 + c]; q[k + 6 + c] = t; }
    back.computeVertexNormals();
    out.push(part(g, color), part(back, color), part(hose([spot(a, 0, 0), spot(a, 0.5, 0), spot(a, 1, 0)], 0.035, 6), '#5d3526'));
  }
  return out;
};
export const junk = (color = '#c4553a') => {
  return drawn([
    part(hull(false, '#7a4630'), '#7a4630', [0, 0.45, 0], [2.7, 3.6, 2.6]), part(hull(true, '#a4683f'), '#a4683f', [0, 1.0, 0], [2.7, 1.2, 2.6]), part(rod(0.7, 0.7, 0.1, 4), '#a4683f', [0, 1.35, 0], [2.6, 1, 6.6], [0, Math.PI / 4, 0].map(() => 0) as V3), part(rod(0.7, 0.7, 1, 4), '#8a5232', [0, 1.95, 2.3], [2, 1.2, 2.6], [0, Math.PI / 4, 0]), part(rod(0.2, 0.86, 0.5, 4), '#5a3428', [0, 2.78, 2.3], [2, 1, 2.6], [0, Math.PI / 4, 0]),
    ...[-0.6, 0.1, 0.8].map((z) => part(rod(0.24, 0.24, 0.42, 4), '#ffd27a', [-0.98, 1.95, 2.2 + z], [0.3, 1, 1], [0, Math.PI / 4, 0], 0.95)), ...[-0.6, 0.1, 0.8].map((z) => part(rod(0.24, 0.24, 0.42, 4), '#ffd27a', [0.98, 1.95, 2.2 + z], [0.3, 1, 1], [0, Math.PI / 4, 0], 0.95)),
    part(rod(0.07, 0.11, 7.6, 8), '#5d3526', [0, 4.6, 0]), part(rod(0.06, 0.09, 5.4, 8), '#5d3526', [0, 3.6, -3]), ...sail(3.1, 5.4, color, [0.12, 2.5, 0.7]), ...sail(2.1, 3.7, color, [0.12, 2.3, -2.4]), part(ball(0.16, 10), '#ffb14e', [0, 3.4, 4.2], [1, 1.2, 1], [0, 0, 0], 1), part(rod(0.02, 0.02, 1.4, 5), '#5d3526', [0, 2.7, 4.2]),
  ]);
};
export const house = (roof = '#4d6f8c') =>
  drawn([
    part(rod(0.71, 0.71, 0.22, 4), '#8a5a3a', [0, 0.32, 0], [4.6, 1, 3.8], [0, Math.PI / 4, 0]), ...[-1.35, -0.45, 0.45, 1.35].map((x) => part(rod(0.26, 0.26, 3.4, 10), '#3f74a0', [x, 0.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
    part(rod(0.71, 0.71, 1.4, 4), '#b98a5e', [0.2, 1.12, 0], [2.7, 1, 2.3], [0, Math.PI / 4, 0]), part(rod(0.05, 0.86, 0.85, 4), roof, [0.2, 2.2, 0], [3.1, 1, 2.9], [0, Math.PI / 4, 0]),
    ...[-0.65, 0.35].map((x) => part(rod(0.3, 0.3, 0.6, 4), '#ffd27a', [x + 0.2, 1.2, 1.17], [1, 1, 0.12], [0, Math.PI / 4, 0], 0.95)), part(rod(0.3, 0.3, 0.6, 4), '#ffd27a', [-1.18, 1.2, 0], [0.12, 1, 1], [0, Math.PI / 4, 0], 0.95),
    part(rod(0.03, 0.03, 1.7, 5), '#5d3526', [-1.9, 1.2, 1.3]), part(ball(0.13, 10), '#ff9e45', [-1.9, 2.0, 1.3], [1, 1.2, 1], [0, 0, 0], 1),
  ]);

const COLORS = ['#ffa63d', '#ff8245', '#ff9db0', '#ffb84e', '#ff7f86', '#ffc46b', '#ff9446', '#f7a8c4'].map(paint);
export type Ground = { p: Vector3; dir: Vector3; s: number; speed: number };
export type Life = ReturnType<typeof createLife>;

export const createLife = (whirls: Vector4[], ring: (x: number, z: number, power?: number) => void, quiet = false) => {
  /** `world` is mirrored in the water, `above` is not */
  const world = new Group();
  const above = new Group();
  const o = new Object3D();
  const v = new Vector3();
  const spot = new Vector3();
  const way = new Vector3();
  let clock = 0;

  /* ---------- lanterns ---------- */
  const COUNT = 72;
  const BACK = 14;
  const SPAN = 128;
  type Lantern = { d: number; e: number; x: number; z: number; y: number; ox: number; oz: number; vx: number; vz: number; vy: number; flare: number; fly: number; size: number; phase: number; lotus: boolean; slot: number; color: V3; shown: number };
  const lanterns: Lantern[] = [];
  let slots = [0, 0];
  for (let i = 0; i < COUNT; i++) {
    const lotus = i % 5 < 3;
    lanterns.push({ d: (i / COUNT) * SPAN + rnd(1.6), e: (i % 2 ? -1 : 1) * (2.7 + rnd() ** 1.6 * 10), x: 0, z: 0, y: 0, ox: 0, oz: 0, vx: 0, vz: 0, vy: 0, flare: 0, fly: 0, size: rnd(0.95, 1.4), phase: rnd(20), lotus, slot: slots[lotus ? 0 : 1]++, color: COLORS[(i * 5) % COLORS.length], shown: 0 });
  }
  const paper = 'float k = vC.a, f = .9 + .1 * sin(uTime * 7. + vT.r * 40. + vP.x) + vT.a * .5; vec3 c = k > .01 ? mix(vT.rgb * vec3(.86, .74, .78), mix(vT.rgb, vec3(1., .93, .7), .78), clamp(pow(k, 1.6) * f, 0., 1.)) : celPaint(vC.rgb, normalize(vN), vP, 0., .02); O = vec4(distant(c, vP), 1.);';
  const many = (g: BufferGeometry, m: RawShaderMaterial, n: number, home: Group) => {
    const mesh = new InstancedMesh(g, m, n);
    const tint = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    tint.setUsage(DynamicDrawUsage);
    mesh.geometry.setAttribute('aTint', tint);
    mesh.frustumCulled = false;
    home.add(mesh);
    return { mesh, tint };
  };
  const box = lanternBox();
  const kinds = [many(flower([[9, 1.28, 0.55, 0], [7, 0.98, 1.05, 0.5]]), tinted(paper), slots[0], world), many(box, tinted(paper), slots[1], world)];
  const quad = () => new PlaneGeometry(2, 2);
  const halos = many(quad(), glow(false), COUNT, above);
  const pools = many(quad(), glow(true), COUNT, above);
  pools.mesh.renderOrder = 6;
  halos.mesh.renderOrder = 8;
  const near: { i: number; q: number }[] = [];

  /* ---------- fireflies and drops ---------- */
  const dots = (n: number, fragment: string, size: string) => {
    const g = new BufferGeometry();
    const p = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    const a = new BufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage);
    g.setAttribute('position', p);
    g.setAttribute('aOn', a);
    const mesh = new Points(g, new RawShaderMaterial({
      glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...air },
      vertexShader: `precision highp float; uniform mat4 viewMatrix, projectionMatrix; uniform vec2 uRes; in vec3 position; in float aOn; out float vA; void main() { vec4 q = viewMatrix * vec4(position, 1.); vA = aOn; gl_Position = projectionMatrix * q; gl_PointSize = clamp(${size} * uRes.y / -q.z, 1.5, 64.); }`,
      fragmentShader: `${glsl} in float vA; out vec4 O; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1. || vA < .01) discard; ${fragment} }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 9;
    above.add(mesh);
    return { p, a };
  };
  const FLIES = 170;
  const flies = Array.from({ length: FLIES }, () => ({ d: rnd(62), e: (rnd() < 0.42 ? -1 : 1) * (2 + rnd() ** 0.8 * 10), h: 0.35 + rnd() ** 1.5 * 4.4, a: rnd(6.28), b: rnd(0.4, 1.1), o: new Vector3(), v: new Vector3(), pull: 0 }));
  const flyDots = dots(FLIES, 'float core = smoothstep(.07, .0, r), halo = (1. - r) * (1. - r); O = vec4((vec3(1., 1., .72) * core + vec3(.72, .8, .2) * halo * halo) * vA, 1.);', '.36');
  const DROPS = 90;
  const drops = Array.from({ length: DROPS }, () => ({ p: new Vector3(0, -9, 0), v: new Vector3(), t: 9, life: 1 }));
  const dropDots = dots(DROPS, 'O = vec4(mix(haze, vec3(.86, .93, 1.), .7) * smoothstep(1., .25, r) * vA * .8, 1.);', '.05');
  let nextDrop = 0;
  const splash = (x: number, z: number, n: number, power: number, spread = 0.12, y = 0.02) => {
    for (let i = 0; i < n; i++) {
      const d = drops[nextDrop++ % DROPS];
      const a = rnd(6.28);
      d.p.set(x + Math.cos(a) * spread, y, z + Math.sin(a) * spread);
      d.v.set(Math.cos(a) * rnd(0.2, 0.9) * power, rnd(1.4, 3.1) * power, Math.sin(a) * rnd(0.2, 0.9) * power);
      d.t = 0;
      d.life = 1.4;
    }
  };

  /* ---------- petals in the wind ---------- */
  const PETALS = 110;
  const leaf = new PlaneGeometry(0.16, 0.22, 2, 3);
  { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y] = [p.getX(i), p.getY(i)]; p.setXYZ(i, x * (1 - 0.55 * Math.abs(y / 0.11) ** 1.5), y, 0.05 * Math.cos(x * 16) - 0.9 * y * y); } leaf.computeVertexNormals(); leaf.setAttribute('color', new BufferAttribute(new Float32Array(p.count * 4).fill(1), 4)); }
  const petals = Array.from({ length: PETALS }, () => ({ p: new Vector3(rnd(-20, 20), rnd(0, 9), rnd(-20, 20)), v: new Vector3(), q: new Quaternion(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), spin: new Vector3(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2)), rest: 0, size: rnd(0.55, 1) }));
  const petalMesh = many(leaf, tinted('O = vec4(distant(mix(vT.rgb * mix(figShade, vec3(1.), .62), vT.rgb * mix(figLit, vec3(1.), .3), smoothstep(-.1, .1, dot(normalize(gl_FrontFacing ? vN : -vN), normalize(vec3(.3, 1., -.5))))), vP), 1.);'), PETALS, above);
  for (let i = 0; i < PETALS; i++) petalMesh.tint.setXYZW(i, ...paint(['#ffc4d0', '#ffb0c4', '#ffd9dc', '#ff9db4'][i % 4]), 1);
  const wind = new Vector3(0.5, 0, 0.35);
  const gust = new Vector3();

  /* ---------- egrets ---------- */
  const BIRDS = 9;
  const wing = (s: number) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.17, s * 0.62, 0.02, -0.2, s * 0.6, 0.02, 0.1, 0, 0, -0.17, s * 0.6, 0.02, 0.1, 0, 0, 0.2, s * 0.62, 0.02, -0.2, s * 1.25, 0, 0.08, s * 0.6, 0.02, 0.1]), 3)); g.computeVertexNormals(); return part(g, '#ffffff'); };
  const bird = mergeGeometries([part(ball(0.13, 10), '#ffffff', [0, 0, 0], [0.75, 0.7, 2.5]), part(ball(0.07, 8), '#ffffff', [0, 0.05, -0.36]), part(rod(0.002, 0.024, 0.2, 5), '#f0a030', [0, 0.05, -0.5], [1, 1, 1], [-Math.PI / 2, 0, 0]), part(rod(0.012, 0.012, 0.34, 4), '#5a4a50', [0, -0.02, 0.45], [1, 1, 1], [Math.PI / 2, 0, 0]), wing(-1), wing(1)])!;
  const flock = many(bird, tinted('vec3 n = normalize(gl_FrontFacing ? vN : -vN); O = vec4(distant(mix(figShade * 1.05, figLit * 1.04, smoothstep(-.15, .05, n.y + .1)), vP), 1.);', {}, 'float k = abs(q.x); if (k > .11) { float a = sin(uTime * aTint.y + aTint.x) * aTint.z; q.y += a * k * .85 - max(k - .62, 0.) * a * .5; }'), BIRDS, world);
  const birds = Array.from({ length: BIRDS }, (_, i) => ({ p: new Vector3(0, -50, 0), v: new Vector3(), side: ((i % 2 ? -1 : 1) * Math.ceil(i / 2)) as number, on: 0, phase: rnd(6), scatter: 0 }));
  let nextFlight = 2.5;

  /* ---------- a fish that jumps ---------- */
  const fish = new Group();
  {
    const tail = (g: BufferGeometry, pts: number[]) => { g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); g.computeVertexNormals(); return g; };
    const fin = (pts: number[]) => [part(tail(new BufferGeometry(), pts), '#ff9a5c'), part(tail(new BufferGeometry(), [...pts.slice(0, 3), ...pts.slice(6, 9), ...pts.slice(3, 6)]), '#ff9a5c')];
    fish.add(drawn([part(ball(0.13, 16), '#fff3e6', [0, 0, 0], [0.72, 0.95, 2.3]), part(ball(0.125, 14), '#f2662f', [0, 0.035, -0.13], [0.74, 0.86, 0.95]), part(ball(0.12, 14), '#f2662f', [0, 0.035, 0.14], [0.62, 0.8, 0.7]), ...fin([0, 0, 0.26, 0, 0.17, 0.5, 0, 0.0, 0.42]), ...fin([0, 0, 0.26, 0, 0.0, 0.42, 0, -0.15, 0.5]), ...fin([0, 0.1, -0.06, 0, 0.23, 0.08, 0, 0.09, 0.14]), ...[-1, 1].map((s) => part(ball(0.017, 6), '#2a1a1e', [s * 0.075, 0.03, -0.22]))]));
    fish.scale.setScalar(1.5);
    fish.visible = false;
    world.add(fish);
  }
  const leap = { t: 9, a: 0, x: 0, z: 0 };
  let nextLeap = 7;
  const jump = (x: number, z: number) => {
    if (leap.t < 1.2) return false;
    Object.assign(leap, { t: 0, a: rnd(6.28), x, z });
    splash(x, z, 7, 0.9);
    ring(x, z, 0.8);
    return true;
  };

  /* ---------- lotus around the last stop, junks and floating houses ---------- */
  const PADS = 34;
  const pad = new BufferGeometry();
  { const p: number[] = []; for (let i = 0; i < 15; i++) { const [a, b] = [0.22 + (i / 15) * 5.9, 0.22 + ((i + 1) / 15) * 5.9]; p.push(0, 0.035, 0, Math.cos(b) * 0.62, 0.05 + 0.02 * Math.sin(b * 5), Math.sin(b) * 0.62, Math.cos(a) * 0.62, 0.05 + 0.02 * Math.sin(a * 5), Math.sin(a) * 0.62); } pad.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); pad.computeVertexNormals(); pad.setAttribute('color', new BufferAttribute(new Float32Array(p.length / 3 * 4).fill(1), 4)); }
  const pads = many(pad, tinted('float r = length(vL.xz), a = atan(vL.z, vL.x); vec3 c = tones(.5 + .2 * uDirect + .18 * sin(a * 9.) * smoothstep(.1, .5, r) - smoothstep(.56, .62, r) * .3 + vT.a * .2, leafDark, leafMid, leafLit, leafHi); O = vec4(distant(c, vP), 1.);'), PADS, world);
  const blooms = many(flower([[8, 1.25, 0.5, 0], [8, 1.05, 0.9, 0.5], [5, 0.7, 1.4, 0.2]]), tinted('vec3 n = normalize(gl_FrontFacing ? vN : -vN); vec3 c = mix(vec3(1., .95, .9), vec3(.98, .5, .62), smoothstep(.95, .25, vC.a)); O = vec4(distant(mix(c * figShade, c * figLit, smoothstep(-.1, .15, dot(n, normalize(vec3(.2, .8, -.5))))), vP), 1.);', { uniforms: { ...air, uOpen: { value: 0 } } }, 'float u = 1. - color.a; vec2 d = normalize(q.xz + 1e-5); float r = length(q.xz); float close = 1. - uOpen; q.xz = d * mix(r, r * .34, close * smoothstep(0., .4, u)); q.y = mix(q.y, q.y * .6 + r * 1.05, close);'), 12, world);
  (blooms.mesh.material as RawShaderMaterial).vertexShader = (blooms.mesh.material as RawShaderMaterial).vertexShader.replace('uniform float uFlip', 'uniform float uOpen, uFlip');
  const place = (d: number, e: number, out: Vector3) => { at(d, out); heading(d, way); return out.set(out.x - way.z * e, 0, out.z + way.x * e); };
  {
    const q = [1, 2, 3, 5, 8, 13, 21].map((n) => n * 0.618);
    for (let i = 0; i < PADS; i++) {
      const cluster = i % 7;
      const f = (n: number) => { const t = (i * 0.754 + q[n]) % 1; return t; };
      place(REACH - 9 + cluster * 5.2 + (f(0) - 0.5) * 4.4, (cluster % 2 ? -1 : 1) * (4.6 + f(1) * 5.4), spot);
      o.position.copy(spot);
      o.rotation.set(0, f(2) * 6.28, 0);
      o.scale.setScalar(0.75 + f(3) * 0.8);
      o.updateMatrix();
      pads.mesh.setMatrixAt(i, o.matrix);
      pads.tint.setXYZW(i, 1, 1, 1, f(4) - 0.5);
      if (i < 12) { o.position.x += 0.3; o.position.y = 0.06; o.scale.setScalar(1.1 + f(5) * 0.6); o.updateMatrix(); blooms.mesh.setMatrixAt(i, o.matrix); }
    }
  }
  const boats = [[20, -13.5, 1.15, '#cf5a3c', 1], [66, -16, 1.95, '#c27a44', 0.9], [132, -16, 1.2, '#cf5a3c', 1]].map(([d, e, a, c, s]) => { const j = junk(c as string); place(d as number + 34, e as number, j.position); j.rotation.y = a as number; j.scale.setScalar(s as number); world.add(j); return j; });
  const homes = [[74, 14, 0.3, '#4d6f8c'], [80, 17, -0.4, '#8a4f3d'], [88, -14, 2.6, '#3f7a70'], [118, -15, 2.9, '#4d6f8c'], [124, -17.5, 2.4, '#8a4f3d']].map(([d, e, a, c]) => { const h = house(c as string); place(d as number, e as number, h.position); h.rotation.y = a as number; world.add(h); return h; });

  /* ---------- time passes ---------- */
  const m = new Matrix4();
  const hidden = m.clone().makeScale(0, 0, 0);
  const turn = new Quaternion();
  const axis = new Vector3();
  const pointer = { on: false, ray: new Vector3(), at: new Vector3(), move: new Vector3() };
  const step = (dt: number, boat: Ground, eye: Vector3) => {
    clock += dt;
    const k = boat.s / REACH;
    const night = air.uStars.value;
    const lamp = Math.min(1, Math.max(0.42, night * 1.15 + 0.12) * (1 - 0.62 * ease(0.8, 1, k)));

    near.length = 0;
    const base = Math.floor((boat.s - BACK) / SPAN);
    lanterns.forEach((l, i) => {
      l.d -= dt * (0.32 + 0.1 * Math.sin(l.phase)); /* they drift towards the visitor, with the stream */
      let d = (((l.d - boat.s + BACK) % SPAN) + SPAN) % SPAN - BACK + boat.s;
      if (Math.abs(d - (l as { last?: number }).last!) > 20) { l.fly = l.y = l.vy = l.ox = l.oz = l.vx = l.vz = 0; l.shown = 0; }
      (l as { last?: number }).last = d;
      place(d, l.e + Math.sin(clock * 0.16 + l.phase) * 0.7, spot);
      l.x = spot.x + l.ox;
      l.z = spot.z + l.oz;
      /* the boat pushes them aside */
      let [dx, dz] = [l.x - boat.p.x, l.z - boat.p.z];
      let q = Math.hypot(dx, dz);
      if (q < 3.1 && !l.fly) { const f = ((3.1 - q) * (2.2 + Math.abs(boat.speed) * 0.9) * dt) / (q + 0.01); l.vx += dx * f; l.vz += dz * f; }
      /* whirlpools turn them round */
      for (const w of whirls) {
        [dx, dz] = [l.x - w.x, l.z - w.y];
        q = Math.hypot(dx, dz);
        if (w.z > 0.05 && q < 9 && !l.fly) { const f = (w.z * dt * (9 - q)) / (9 * (q + 0.3)); l.vx += (-dz * 1.5 + dx * (q < 4.9 ? 2.6 : -0.5)) * f; l.vz += (dx * 1.5 + dz * (q < 4.9 ? 2.6 : -0.5)) * f; }
      }
      /* and the pointer stirs the water */
      if (pointer.on) { [dx, dz] = [l.x - pointer.at.x, l.z - pointer.at.z]; q = Math.hypot(dx, dz); if (q < 1.8) { l.vx += pointer.move.x * dt * (1.8 - q) * 2.4; l.vz += pointer.move.z * dt * (1.8 - q) * 2.4; } }
      const drag = Math.exp(-dt * 0.9);
      l.vx *= drag; l.vz *= drag;
      l.ox += l.vx * dt; l.oz += l.vz * dt;
      if (l.fly) { l.fly += dt; l.vy += (1.5 - l.vy) * dt * 0.7; l.y += l.vy * dt * ease(0.25, 1.6, l.fly); l.ox += Math.sin(clock * 0.8 + l.phase) * dt * 0.35 + wind.x * dt * 0.5; if (l.y > 46) { l.fly = l.y = l.vy = l.ox = l.oz = 0; l.shown = 0; l.d += SPAN * 0.4; } }
      l.flare = Math.max(l.fly ? 0.55 : 0, l.flare - dt * 0.8);
      l.shown += ((i * 0.618) % 1 < lamp ? 1 - l.shown : -l.shown) * Math.min(1, dt * 1.1);
      const dip = l.flare > 0.55 && !l.fly ? Math.sin((1 - l.flare) * 14) * 0.09 : 0;
      /* those right in front of the eye would only be in the way */
      const size = l.size * l.shown * (l.fly ? 1 : ease(7, 9.5, Math.hypot(l.x - eye.x, l.z - eye.z)));
      o.position.set(l.x, l.y + 0.03 * Math.sin(clock * 1.3 + l.phase) - dip, l.z);
      o.rotation.set(Math.sin(clock * 1.1 + l.phase) * 0.07 + l.vz * 0.12, l.phase + clock * 0.12, Math.cos(clock * 0.9 + l.phase) * 0.07 - l.vx * 0.12);
      o.scale.setScalar(Math.max(0.0001, size));
      o.updateMatrix();
      const set = kinds[l.lotus ? 0 : 1];
      set.mesh.setMatrixAt(l.slot, o.matrix);
      set.tint.setXYZW(l.slot, ...l.color, l.flare);
      halos.mesh.setMatrixAt(i, o.matrix);
      halos.tint.setXYZW(i, ...l.color, l.flare);
      pools.mesh.setMatrixAt(i, l.y > 3 ? hidden : o.matrix);
      pools.tint.setXYZW(i, ...l.color, l.flare - Math.min(0.6, l.y * 0.2));
      const away = Math.hypot(l.x - boat.p.x - boat.dir.x * 3, l.z - boat.p.z - boat.dir.z * 3);
      if (away < 20 && l.shown > 0.05) near.push({ i, q: away });
    });
    for (const s of [...kinds, halos, pools]) { s.mesh.instanceMatrix.needsUpdate = true; s.tint.needsUpdate = true; }
    near.sort((a, b) => a.q - b.q);
    for (let i = 0; i < 6; i++) {
      const n = near[i];
      const L = air.uLight.value[i + 2];
      if (!n) { L.w = 0; continue; }
      const l = lanterns[n.i];
      L.set(l.x, l.y + 0.35, l.z, (0.34 + l.flare * 0.5) * l.shown * ease(20, 11, n.q) * ease(4, 1, l.y));
    }

    /* fireflies gather around the pointer */
    const lively = ease(0.35, 0.95, night) * 0.9 + 0.1 * ease(0.1, 0.4, night);
    axis.copy(eye).addScaledVector(pointer.ray, 11.5);
    flies.forEach((f, i) => {
      const d = (((f.d - boat.s + 5) % 62) + 62) % 62 - 5 + boat.s;
      place(d, f.e, spot);
      spot.y = f.h;
      spot.x += Math.sin(clock * f.b + f.a) * 1.1 + Math.sin(clock * f.b * 2.3 + f.a * 2) * 0.35;
      spot.y += Math.sin(clock * f.b * 1.4 + f.a * 3) * 0.45;
      spot.z += Math.cos(clock * f.b * 0.9 + f.a) * 1.1;
      v.copy(spot).add(f.o);
      if (pointer.on && lively > 0.2) {
        const q = v.distanceTo(axis);
        const want = i % 3 === 0 && q < 9 && q > 0.35 ? 1 : 0;
        if (want) f.v.addScaledVector(v.subVectors(axis, v).normalize(), dt * (5.5 + 2 * Math.sin(i)));
      }
      f.v.addScaledVector(f.o, -dt * (pointer.on ? 0.25 : 1.1)).multiplyScalar(Math.exp(-dt * 1.5));
      f.o.addScaledVector(f.v, dt);
      v.copy(spot).add(f.o);
      flyDots.p.setXYZ(i, v.x, Math.max(0.12, v.y), v.z);
      flyDots.a.setX(i, lively * ease(-0.35, 0.7, Math.sin(clock * (1.1 + f.b) + f.a * 5)) * (i / FLIES < 0.35 + lively ? 1 : 0));
    });
    flyDots.p.needsUpdate = flyDots.a.needsUpdate = true;

    drops.forEach((d, i) => {
      d.t += dt;
      if (d.t < d.life) { d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0) { d.t = 9; if (i % 4 === 0) ring(d.p.x, d.p.z, 0.22); } }
      dropDots.p.setXYZ(i, d.p.x, d.p.y, d.p.z);
      dropDots.a.setX(i, d.t < d.life ? 1 : 0);
    });
    dropDots.p.needsUpdate = dropDots.a.needsUpdate = true;

    /* petals: a box of air around the visitor */
    gust.multiplyScalar(Math.exp(-dt * 0.9));
    const blow = 0.75 + 0.5 * Math.sin(clock * 0.31) + 0.25 * Math.sin(clock * 0.83);
    air.uWind.value.z += (Math.min(1, 0.32 + 0.14 * blow + Math.abs(boat.speed) * 0.12 + gust.length() * 0.05) - air.uWind.value.z) * Math.min(1, dt * 2);
    const heart = v.copy(eye).addScaledVector(boat.dir, 13).setY(0).clone();
    const amount = 0.5 * ease(0.2, 0, k) + 0.22 + 0.78 * ease(0.66, 0.9, k);
    petals.forEach((p, i) => {
      if (p.rest > 0) { p.rest -= dt; p.p.x += wind.x * dt * 0.12; if (p.rest <= 0) p.p.y = rnd(6, 9.5); }
      else {
        spot.set(wind.x * blow + gust.x + Math.sin(clock * 0.9 + i) * 0.35, -0.42 + 0.3 * Math.sin(clock * 1.3 + i * 1.7) + gust.y, wind.z * blow + gust.z + Math.cos(clock * 0.7 + i * 2.1) * 0.35);
        if (pointer.on) { axis.subVectors(p.p, eye); const far = axis.dot(pointer.ray); if (far > 2 && far < 30) { const q = axis.addScaledVector(pointer.ray, -far).length(); if (q < 2.6) p.v.addScaledVector(pointer.move, dt * (2.6 - q) * 1.9).y += dt * (2.6 - q) * pointer.move.length() * 0.7; } }
        p.v.lerp(spot, 1 - Math.exp(-dt * 1.6));
        p.p.addScaledVector(p.v, dt);
        turn.setFromAxisAngle(axis.copy(p.spin).normalize(), p.spin.length() * dt * (0.5 + p.v.length() * 0.5));
        p.q.premultiply(turn).normalize();
        if (p.p.y < 0.03) { p.p.y = 0.03; p.rest = rnd(3, 8); p.q.setFromAxisAngle(axis.set(1, 0, 0), -Math.PI / 2 + 0.1); }
      }
      for (const c of ['x', 'z'] as const) { const q = p.p[c] - heart[c]; if (Math.abs(q) > 20) p.p[c] = heart[c] + ((((q + 20) % 40) + 40) % 40) - 20; }
      petalMesh.mesh.setMatrixAt(i, (i * 0.618) % 1 < amount ? m.compose(p.p, p.q, axis.setScalar(p.size * ease(3.4, 9, p.p.distanceTo(eye)))) : hidden);
    });
    petalMesh.mesh.instanceMatrix.needsUpdate = true;

    /* birds fly at dusk and at sunrise */
    nextFlight -= dt;
    if (nextFlight < 0 && birds.every((b) => !b.on)) {
      nextFlight = rnd(16, 26);
      if (k < 0.16 || k > 0.74) flight(boat);
    }
    birds.forEach((b, i) => {
      if (b.on > 0) {
        b.on -= dt;
        b.p.addScaledVector(b.v, dt);
        if (b.scatter > 0) { b.scatter -= dt; b.v.y += dt * 1.2; }
        o.position.copy(b.p);
        o.position.y += Math.sin(clock * 1.1 + i) * 0.25;
        o.rotation.set(0, Math.atan2(-b.v.x, -b.v.z), 0);
        o.scale.setScalar(1.45);
        o.updateMatrix();
        flock.mesh.setMatrixAt(i, o.matrix);
        /* they glide now and then */
        flock.tint.setXYZW(i, b.phase, b.scatter > 0 ? 13 : 6.4, b.scatter > 0 ? 1 : 0.35 + 0.65 * ease(-0.2, 0.4, Math.sin(clock * 0.5 + i * 0.4)), 1);
      } else flock.mesh.setMatrixAt(i, hidden);
    });
    flock.mesh.instanceMatrix.needsUpdate = flock.tint.needsUpdate = true;

    nextLeap -= dt;
    if (nextLeap < 0 && !quiet) { nextLeap = rnd(6, 12); place(boat.s + rnd(7, 16), rnd(-1, 1) < 0 ? -rnd(2, 5) : rnd(3, 7), spot); jump(spot.x, spot.z); }
    if (leap.t < 1.3) {
      const was = leap.t;
      leap.t += dt;
      const f = leap.t / 0.95;
      fish.visible = f < 1.08;
      const [cx, cz] = [Math.cos(leap.a), Math.sin(leap.a)];
      fish.position.set(leap.x + cx * f * 2.1, 5.2 * f * (1 - f) - 0.12, leap.z + cz * f * 2.1);
      const climb = Math.atan2(5.2 * (1 - 2 * f), 2.1);
      fish.rotation.set(climb, Math.atan2(-cx, -cz), 0, 'YXZ');
      if (was < 0.95 && leap.t >= 0.95) { splash(leap.x + cx * 2.1, leap.z + cz * 2.1, 9, 1); ring(leap.x + cx * 2.1, leap.z + cz * 2.1, 1); }
    } else fish.visible = false;

    boats.forEach((j, i) => { j.position.y = Math.sin(clock * 0.7 + i) * 0.06; j.rotation.z = Math.sin(clock * 0.55 + i * 2) * 0.018; });
    homes.forEach((h, i) => { h.position.y = Math.sin(clock * 0.8 + i * 1.7) * 0.03; });
    (blooms.mesh.material as RawShaderMaterial).uniforms.uOpen.value = ease(0.8, 0.98, k);
    pads.mesh.visible = blooms.mesh.visible = k > 0.5;
    void base;
  };
  const flight = (boat: Ground) => {
    const s = rnd() < 0.5 ? -1 : 1;
    const right = way.set(-boat.dir.z, 0, boat.dir.x).clone();
    const start = boat.p.clone().addScaledVector(right, -s * 42).addScaledVector(boat.dir, rnd(34, 52)).setY(rnd(9, 14));
    const go = right.clone().multiplyScalar(s * 5.4).addScaledVector(boat.dir, 1.4);
    const back = go.clone().normalize();
    birds.forEach((b) => { b.p.copy(start).addScaledVector(back, -Math.abs(b.side) * 1.9).addScaledVector(axis.set(-back.z, 0, back.x), b.side * 1.25); b.p.y += Math.abs(b.side) * 0.25; b.v.copy(go); b.on = 19; b.scatter = 0; });
  };

  /* ---------- answers ---------- */
  const toRay = (p: Vector3, eye: Vector3, ray: Vector3) => { v.subVectors(p, eye); const far = v.dot(ray); return { far, q: far > 0.5 ? v.addScaledVector(ray, -far).length() : 99 }; };
  return {
    world, above, step, splash, jump, pointer, wind,
    puff(x: number, y: number, z: number) { gust.set(x, y, z); },
    /** what lies under the pointer, the nearest first */
    find(eye: Vector3, ray: Vector3) {
      let best: { kind: 'lantern' | 'bird' | 'fish' | 'firefly' | 'junk'; i: number; far: number } | null = null;
      const take = (kind: NonNullable<typeof best>['kind'], i: number, far: number) => { if (!best || far < best.far) best = { kind, i, far }; };
      lanterns.forEach((l, i) => { if (l.shown < 0.3) return; const { far, q } = toRay(spot.set(l.x, l.y + 0.25, l.z), eye, ray); if (far < 75 && q < 0.42 * l.size + far * 0.007) take('lantern', i, far); });
      birds.forEach((b, i) => { if (b.on <= 0) return; const { far, q } = toRay(b.p, eye, ray); if (q < 0.9 + far * 0.008) take('bird', i, far); });
      if (fish.visible) { const { far, q } = toRay(fish.position, eye, ray); if (q < 0.7) take('fish', 0, far); }
      boats.forEach((j, i) => { const { far, q } = toRay(spot.copy(j.position).setY(3), eye, ray); if (q < 3) take('junk', i, far); });
      return best as { kind: 'lantern' | 'bird' | 'fish' | 'firefly' | 'junk'; i: number; far: number } | null;
    },
    /** a touched lantern dips, flares and then flies up into the sky */
    light(i: number) { const l = lanterns[i]; l.flare = 1; if (!l.fly) l.fly = 0.001; ring(l.x, l.z, 0.9); splash(l.x, l.z, 3, 0.5); return l; },
    scare() { birds.forEach((b) => { if (b.on > 0) { b.scatter = 2; b.v.x += rnd(-2.4, 2.4); b.v.z += rnd(-2.4, 2.4); b.v.y += rnd(0.4, 1.6); } }); },
    scatter() { let n = 0; axis.copy(pointer.ray).multiplyScalar(11.5); flies.forEach((f) => { if (f.o.length() > 0.9) { f.v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 8)); n++; } }); return n; },
    sway(i: number) { boats[i].rotation.z += 0.05; },
    flight,
  };
};
