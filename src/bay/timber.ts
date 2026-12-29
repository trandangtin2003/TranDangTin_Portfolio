import { BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, GLSL3, Mesh, MeshBasicMaterial, RawShaderMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { celLight, inkVertex, type V3 } from './cel';
import { air, glsl } from './light';

/*
 * The boat, plank by plank. It looks along -z; its floor is a little below the water line.
 * Grain, seams, nails, the painted band and the eyes on the bow are drawn by the shader, in the coordinates of each plank.
 */

export const HALF = 1.95;
export const width = (z: number) => 0.6 * Math.max(0, 1 - Math.abs(z / HALF) ** (z < 0 ? 2.45 : 2.8)) ** 0.62;
export const rimY = (z: number) => 0.25 + 0.27 * Math.abs(z / HALF) ** 2.4 + (z < 0 ? 0.17 : 0.07) * Math.abs(z / HALF) ** 5;
export const keel = (z: number) => -0.24 + 0.44 * Math.abs(z / HALF) ** 3.2;
/** a point of the hull: `a` runs from the keel (0) to the rim (a right angle) */
const shell = (z: number, a: number, inside = false): V3 => {
  const s = Math.sin(a);
  const k = keel(z) + (inside ? 0.05 : 0);
  return [Math.sign(s) * Math.abs(s) ** 0.78 * width(z) * (inside ? 0.94 : 1), rimY(z) - (rimY(z) - k) * Math.max(0, Math.cos(a)) ** 0.85, z];
};
/** how wide the inside is at a height */
export const room = (z: number, y: number) => {
  const c = Math.max(0, Math.min(1, (rimY(z) - y) / (rimY(z) - keel(z) - 0.05))) ** (1 / 0.85);
  return Math.sqrt(1 - c * c) ** 0.78 * width(z) * 0.94;
};

type Grain = [along: number, across: number, seed: number, kind: number];
const PLAIN = 0, STRAKE = 1, STRAW = 2, BOARDS = 3;
/** a surface from a grid of points */
const sheet = (nu: number, nv: number, at: (u: number, v: number) => V3, color: string, grain: (u: number, v: number) => Grain, flip = false, loop = false, row = 0) => {
  const p: number[] = [], g: number[] = [], index: number[] = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      p.push(...at(i / nu, j / nv));
      g.push(...grain(i / nu, j / nv));
      if (i < nu && j < nv) { const a = i * (nv + 1) + j; const b = a + nv + 1; index.push(...(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); }
    }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  out.setIndex(index);
  out.computeVertexNormals();
  if (loop) {
    const n = out.attributes.normal;
    for (let i = 0; i <= nu; i++) { const [a, b] = [i * (nv + 1), i * (nv + 1) + nv]; const m = new Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); }
  }
  const c = new Color(color).convertLinearToSRGB();
  const k = p.length / 3;
  out.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: k }, () => [c.r, c.g, c.b, row]).flat()), 4));
  out.setAttribute('aGrain', new BufferAttribute(new Float32Array(g), 4));
  return out;
};
const V = (p: V3) => new Vector3(...p);
/** from end to end of the boat, with short steps where it narrows */
const station = (u: number) => { const x = 2 * u - 1; return Math.sign(x) * (1 - (1 - Math.abs(x)) ** 1.9) * HALF * 0.9992; };
let seeds = 0;
/** a beam along a path with rounded edges; `half` is half its size across (`side`) and along the other direction */
const beam = (path: V3[], side: V3, half: [number, number] | ((t: number) => [number, number]), color: string, o: { n?: number; k?: number; square?: number } = {}) => {
  const n = o.n ?? path.length - 1;
  const k = o.k ?? 14;
  const e = o.square ?? 0.42;
  const seed = (seeds += 1.37);
  const place = (t: number) => { const x = t * (path.length - 1); const i = Math.min(path.length - 2, Math.floor(x)); return V(path[i]).lerp(V(path[i + 1]), x - i); };
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const c = place(t);
    const d = place(Math.min(1, t + 0.01)).sub(place(Math.max(0, t - 0.01))).normalize();
    const a = V(side).addScaledVector(d, -V(side).dot(d)).normalize();
    return { c, a, b: d.clone().cross(a), h: typeof half === 'function' ? half(t) : half };
  });
  const long = rows.slice(1).reduce((s, r, i) => s + r.c.distanceTo(rows[i].c), 0);
  const at = (i: number, v: number, shrink = 1): V3 => { const r = rows[i]; const th = v * Math.PI * 2; const [x, y] = [Math.cos(th), Math.sin(th)]; return r.c.clone().addScaledVector(r.a, Math.sign(x) * Math.abs(x) ** e * r.h[0] * shrink).addScaledVector(r.b, Math.sign(y) * Math.abs(y) ** e * r.h[1] * shrink).toArray() as V3; };
  /* the ends are closed: the first and the last ring shrink to a point */
  return sheet(n + 4, k, (u, v) => { const i = Math.round(u * (n + 4)); return i < 2 ? at(0, v, i ? 0.97 : 0) : i > n + 2 ? at(n, v, i === n + 3 ? 0.97 : 0) : at(i - 2, v); }, color, (u, v) => [u * long, 0.5 + 0.5 * Math.cos(v * Math.PI * 2), seed, PLAIN], true, true);
};
const line = (a: V3, b: V3, n = 8): V3[] => Array.from({ length: n + 1 }, (_, i) => V(a).lerp(V(b), i / n).toArray() as V3);

const WOOD = /* glsl */ `
float rimY(float z) { float k = abs(z / ${HALF}); return .25 + .27 * pow(k, 2.4) + (z < 0. ? .17 : .07) * pow(k, 5.); }
vec3 wood(vec3 al, vec4 G, vec3 q, float row, out float cut) {
  float seed = G.z, broad = vn(vec2(G.x * 1.3 + seed * 7.3, G.y * 2.6 + seed * 3.1)) - .5, fine = vn(vec2(G.x * 4.2 + seed * 13., G.y * 24. + seed * 5.7 + broad * 3.)), px = (abs(dFdx(q.y)) + abs(dFdy(q.y))) * .8; cut = 0.;
  if (G.w > 1.5 && G.w < 2.5) { /* straw: hoops and leaves */ float hoop = abs(fract(G.y * 15.) - .5), leaf = abs(fract(G.x * 44. + broad * .6) - .5); al *= 1. + broad * .16; al = mix(al, al * vec3(.80, .70, .58), smoothstep(.36, .47, hoop) * .55); return mix(al, al * vec3(.90, .84, .74), smoothstep(.38, .48, leaf) * .7 * smoothstep(.04, .2, G.y)); }
  vec3 c = al * (1. + broad * .26); c = mix(c, c * vec3(.74, .67, .66), smoothstep(.60, .72, fine) * .55); c = mix(c, c * vec3(1.15, 1.11, 1.04), smoothstep(.32, .22, fine) * .45);
  if (G.w > .5 && G.w < 1.5) {
    float d = rimY(q.z) - q.y, wear = smoothstep(.80, .86, fine + broad * .3); vec3 bare = c;
    /* the plank below the rim is painted, with a fine light line under it */
    float first = step(row, .5), stripe = step(.5, row) * step(row, 1.5) * smoothstep(.70, .74, G.y);
    float bow = smoothstep(px, -px, q.z + 1.13 + .62 * (d - .1) + .02 * sin(d * 40.)); vec3 band = vec3(.165, .425, .455) * (1. + broad * .25); c = mix(c, band, first * (1. - wear * .8));
    /* the bow is red and has an eye, as boats have here */
    c = mix(c, vec3(.79, .235, .175) * (1. + broad * .22), bow * (1. - first) * (1. - wear * .6)); c = mix(c, vec3(.955, .875, .715), max(stripe, smoothstep(.0085 + px, .0085, abs(q.z + 1.13 + .62 * (d - .1) + .02 * sin(d * 40.))) * (1. - first)) * (1. - wear * .7));
    vec2 e = vec2(q.z + 1.475 + .10 * (d - .2), d - .215); float lens = abs(e.y) - .070 * max(1. - pow(abs(e.x / .155), 1.9), 0.); c = mix(c, vec3(.14, .085, .10), smoothstep(px, -px, max(lens - .013, abs(e.x) - .160))); c = mix(c, vec3(.985, .955, .90), smoothstep(px, -px, max(lens, abs(e.x) - .152))); float r = length(e - vec2(-.012, .004)); c = mix(c, vec3(.12, .075, .09), smoothstep(px, -px, max(r - .052, lens))); c = mix(c, vec3(1.), smoothstep(px, -px, length(e - vec2(-.030, -.018)) - .013));
    cut = max(smoothstep(.085, .03, G.y), smoothstep(.97, .995, G.y) * .6); /* nails */ float nail = length(vec2((fract(G.x / .31 + seed * .4) - .5) * .31, (G.y - .30) * .085)); c = mix(c, c * .55, smoothstep(.0085, .0055, nail) * (1. - first) * (1. - bow)); c = mix(c, c * 1.22, smoothstep(.10, .13, G.y) * smoothstep(.24, .16, G.y) * .7);
  }
  if (G.w > 2.5) { float v = abs(fract(G.y) - .5); cut = smoothstep(.455, .485, v) * .85; }
  return c;
}`;
const shared: { wood?: RawShaderMaterial; line?: RawShaderMaterial } = {};
export const timber = (parts: BufferGeometry[], outline = true) => {
  shared.wood ??= new RawShaderMaterial({
    glslVersion: GLSL3, side: FrontSide, uniforms: { ...air },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position, normal; in vec4 color, aGrain; out vec3 vP, vN, vL; out vec4 vC, vG; void main() { vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vN.y *= uFlip; vC = color; vG = aGrain; vL = position; vP = vec3(w.x, w.y * uFlip, w.z); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${glsl}${celLight}${WOOD}\nin vec3 vP, vN, vL; in vec4 vC, vG; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; float cut; vec3 al = wood(vC.rgb, vG, vL, vC.a, cut); vec3 c = celPaint(al, normalize(vN), vP, 0., .025); c = mix(c, c * vec3(.40, .33, .42), cut); /* wet wood along the water */ c *= mix(vec3(1.), vec3(.66, .66, .74), smoothstep(.075, .045, vP.y) * step(.5, vG.w) * step(vG.w, 1.5)); O = vec4(distant(c, vP), 1.); }`,
  });
  shared.line ??= new RawShaderMaterial({ glslVersion: GLSL3, side: BackSide, uniforms: { ...air }, vertexShader: inkVertex, fragmentShader: `${glsl}\nin vec3 vP; in vec4 vC; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; O = vec4(distant(mix(vC.rgb * figShade * .42, vec3(.16, .09, .16), .45), vP), 1.); }` });
  const g = mergeGeometries(parts)!;
  const m = new Mesh(g, shared.wood);
  if (outline) { const l = new Mesh(g, shared.line); l.name = 'line'; m.add(l); }
  return m;
};

/** the straw hat: a cone with fine hoops; its tip points up, the origin lies in the plane of the brim */
export const straw = (r: number, h: number, out = '#efd096', inner = '#c99a5c') => {
  const cone = (k: number, y: number, color: string, flip: boolean) => sheet(48, 10, (u, v) => { const a = u * Math.PI * 2; const q = v * r * k; const f = v; return [Math.cos(a) * q, y + h * (1 - f) + 0.03 * h * Math.sin(f * Math.PI) - (f > 0.96 ? 0.004 : 0), Math.sin(a) * q]; }, color, (u, v) => [u, v, 0.4, STRAW], flip);
  const brim = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [Math.cos(a) * r, 0, Math.sin(a) * r] as V3; });
  return timber([cone(1, 0, out, false), cone(0.985, -0.012, inner, true), beam(brim, [0, 1, 0], [0.007, 0.007], '#d9ac68', { n: 48, k: 6, square: 1 })]);
};

/** everything of the boat that is made of wood */
export const boatWood = () => {
  const P: BufferGeometry[] = [];
  /* six planks a side, each over the one below */
  const edge = [Math.PI / 2, 1.443, 1.279, 1.077, 0.78, 0.42, 0];
  const tone = ['#9c5d35', '#94552f', '#a5663b', '#8c4f2d', '#8c4f2d', '#8c4f2d'];
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const seed = i * 2.7 + (s > 0 ? 11 : 0);
      P.push(sheet(64, i < 3 ? 3 : 2, (u, v) => { const z = station(u); const p = shell(z, s * (edge[i + 1] + (edge[i] - edge[i + 1]) * v)); p[0] += s * (0.017 * (1 - v) + 0.002) * (width(z) / (width(z) + 0.06)); return p; }, tone[i], (u, v) => [station(u) + HALF, v, seed, STRAKE], s > 0, false, i));
    }
  /* inside: planks, ribs, a floor of loose boards */
  P.push(sheet(52, 22, (u, v) => shell(station(u) * 0.988, (2 * v - 1) * (Math.PI / 2), true), '#b97f4e', (u, v) => [station(u) + HALF, v * 11, 21, BOARDS], false));
  for (const z of [-1.28, -0.9, -0.5, -0.12, 0.72, 1.12]) P.push(beam(Array.from({ length: 25 }, (_, j) => { const p = shell(z, (-1 + j / 12) * 1.46, true); return [p[0] * 0.985, p[1] + 0.012, z] as V3; }), [0, 0, 1], [0.024, 0.014], '#8b5530', { k: 10 }));
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.142;
    let end = 1.4;
    while (end > 0.2 && room(-end, -0.036) < Math.abs(x) + 0.066) end -= 0.02;
    P.push(beam(line([x, -0.036, -end], [x, -0.036, Math.min(end, 1.3)], 12), [1, 0, 0], [0.066, 0.011], ['#a9713f', '#b57b48', '#a36a3b', '#b07645', '#9f673a'][i + 2], { k: 12, square: 0.25 }));
  }
  /* benches, rounded, on knees */
  for (const [z, y, deep] of [[0.36, 0.128, 0.15], [-0.94, 0.17, 0.1], [1.34, 0.2, 0.11]] as const) {
    const w = room(z, y) - 0.004;
    P.push(beam(line([-w, y, z], [w, y, z], 10), [0, 0, 1], [deep, 0.021], '#c78f59', { k: 16, square: 0.28 }));
    for (const s of [-1, 1]) P.push(beam([[s * (w - 0.01), y - 0.03, z], [s * (w - 0.05), y - 0.045, z], [s * (w - 0.075), y - 0.1, z], [s * (w - 0.06), y - 0.17, z]], [0, 0, 1], [0.02, 0.022], '#8b5530', { k: 8 }));
  }
  /* a small deck closes each end */
  for (const [from, to] of [[-1.9, -1.4], [1.52, 1.9]] as const) P.push(sheet(10, 10, (u, v) => { const z = from + (to - from) * u; const x = 2 * v - 1; return [x * width(z) * 0.985, rimY(z) + 0.008 + 0.028 * (1 - x * x) * Math.min(1, width(z) * 4), z]; }, '#c08a55', (u, v) => [v * 0.9, u * (from < 0 ? 5 : 4) + 0.5, 31 + from, BOARDS], false));
  for (const z of [-1.4, 1.52]) P.push(beam(Array.from({ length: 9 }, (_, i) => { const x = -1 + i / 4; return [x * width(z) * 0.97, rimY(z) + 0.004 + 0.028 * (1 - x * x), z] as V3; }), [0, 0, 1], [0.02, 0.026], '#99603a', { k: 10 }));
  /* the rim, and the posts at both ends */
  for (const s of [-1, 1]) P.push(beam(Array.from({ length: 81 }, (_, i) => { const z = station(i / 80) * 0.9985; return [s * Math.max(0.012, width(z) + 0.004), rimY(z) + 0.006, z] as V3; }), [1, 0, 0], (t) => [0.040 - 0.012 * Math.abs(2 * t - 1) ** 6, 0.024], '#dca66a', { k: 12, square: 0.55 }));
  P.push(beam([[0, -0.05, -1.80], [0, 0.18, -1.905], [0, 0.42, -1.975], [0, 0.60, -2.015], [0, 0.73, -2.035], [0, 0.81, -2.03], [0, 0.855, -2.0]], [1, 0, 0], (t) => [0.034 - 0.008 * t, 0.050 - 0.016 * t], '#7c4729', { n: 18, k: 12, square: 0.6 }));
  P.push(beam([[0, -0.03, 1.80], [0, 0.2, 1.90], [0, 0.44, 1.955], [0, 0.60, 1.975], [0, 0.69, 1.965]], [1, 0, 0], (t) => [0.034 - 0.006 * t, 0.046 - 0.012 * t], '#7c4729', { n: 14, k: 12, square: 0.6 }));
  return timber(P);
};
/** an unseen lid over the opening keeps the sea out of the boat */
export const lid = () => {
  const n = 30;
  const p: number[] = [];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [(-1 + (2 * i) / n) * HALF, (-1 + (2 * (i + 1)) / n) * HALF];
    const [a, b, y0, y1] = [width(z0), width(z1), rimY(z0), rimY(z1)];
    p.push(-a, y0, z0, -b, y1, z1, b, y1, z1, -a, y0, z0, b, y1, z1, a, y0, z0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  const m = new Mesh(g, new MeshBasicMaterial({ colorWrite: false, side: DoubleSide }));
  m.renderOrder = 1;
  return m;
};
