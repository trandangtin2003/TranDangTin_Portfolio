/** Painted things for the pages (lanterns, the console, scrolls), drawn with the same outlines and brush strokes as the bay. `?prop=console` */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ExtrudeGeometry, GLSL3, Group, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, OrthographicCamera, Path, RawShaderMaterial, RepeatWrapping, Scene, Shape, Texture, TubeGeometry, Vector2, Vector3, WebGLRenderer, BackSide, DoubleSide } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, hose, part, ring, rod, turned, type V3 } from '../src/bay/cel';

const q = new URLSearchParams(location.search);
const TAU = Math.PI * 2;
const stroke = await new Promise<Texture>((ok) => { const i = new Image(); i.onload = () => { const t = new Texture(i); t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; ok(t); }; i.src = '/bay/strokes.webp'; });
const air = { uStroke: { value: stroke }, uLit: { value: new Color('#fff3dd').convertLinearToSRGB() }, uShade: { value: new Color('#a58fc4').convertLinearToSRGB() }, uKey: { value: new Vector3(-0.42, 0.66, 0.62).normalize() }, uLine: { value: new Vector2(0.02, 0.02) }, uInk: { value: new Color('#2a1830').convertLinearToSRGB() } };

/** paint shapes: `grain` stretches the brush strokes, `amount` says how strong they are */
const make = (parts: BufferGeometry[], o: { grain?: [number, number]; amount?: number; gloss?: number; line?: boolean; soft?: number } = {}) => {
  const g = parts.length > 1 ? mergeGeometries(parts)! : parts[0];
  const m = new Mesh(g, new RawShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide,
    uniforms: { ...air, uGrain: { value: new Vector2(...(o.grain ?? [0.35, 0.35])) }, uAmount: { value: o.amount ?? 1 }, uGloss: { value: o.gloss ?? 0 }, uSoft: { value: o.soft ?? 0.05 } },
    vertexShader: 'precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position, normal; in vec4 color; out vec3 vP, vN; out vec4 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D uStroke; uniform vec3 uLit, uShade, uKey; uniform vec2 uGrain; uniform float uAmount, uGloss, uSoft; in vec3 vP, vN; in vec4 vC; out vec4 O;
void main() { vec3 n = normalize(gl_FrontFacing ? vN : -vN); vec2 f = (abs(n.z) > .5 ? vP.xy : abs(n.x) > abs(n.y) ? vP.zy : vP.xz) * uGrain; vec3 b = texture(uStroke, f * .5 + .13).rgb - .5, s = texture(uStroke, f * 1.9 + .37).rgb - .5;
  float l = dot(n, uKey) * .5 + .5 + (b.x * .3 + s.y * .12) * uAmount; vec3 al = vC.rgb * (1. + (s.x * .3 + b.y * .22) * uAmount);
  vec3 c = al * mix(uShade * .72, uShade, smoothstep(.2 - uSoft, .28 + uSoft, l)); c = mix(c, al * uLit, smoothstep(.5 - uSoft, .56 + uSoft, l)); c = mix(c, al * uLit * 1.12 + .035, smoothstep(.84 - uSoft, .9 + uSoft, l) * .8);
  float r = pow(max(dot(reflect(-uKey, n), vec3(0., 0., 1.)), 0.), 26.); c = mix(c, vec3(1., .97, .88), smoothstep(.34, .5, r) * uGloss);
  O = vec4(mix(c, vC.rgb * (1. + s.x * .1), vC.a), 1.); }`,
  }));
  if (o.line === false) return m;
  const soft = new BufferGeometry(); soft.setAttribute('position', g.attributes.position.clone());
  const hull = mergeVertices(soft, 1e-3); hull.computeVertexNormals();
  m.add(new Mesh(hull, new RawShaderMaterial({ glslVersion: GLSL3, side: BackSide, uniforms: air, vertexShader: 'precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec2 uLine; in vec3 position, normal; void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vec4 c = projectionMatrix * viewMatrix * w; vec2 e = normalize(n.xy + 1e-5); c.xy += e * uLine; c.z += .002; gl_Position = c; }', fragmentShader: 'precision highp float; uniform vec3 uInk; out vec4 O; void main() { O = vec4(uInk, 1.); }' })));
  return m;
};
const slab = (s: Shape, depth: number, bevel: number, seg = 4) => { const g = new ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 24 }); g.deleteAttribute('uv'); return g; };
const rounded = (w: number, h: number, r: number, x = 0, y = 0) => { const s = new Shape(); const [a, b] = [x - w / 2, y - h / 2]; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r); s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h); s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; };
const soft = (w: number, h: number, d: number, r: number) => { const g = new RoundedBoxGeometry(w, h, d, 5, r); g.deleteAttribute('uv'); return g; };
const flat: V3 = [Math.PI / 2, 0, 0];

type Prop = { w: number; h: number; x?: number; y?: number; line?: number; group: Group };
const props: Record<string, () => Prop> = {
  /* a silk lantern as in Hoi An; between the shoulders it is the same at every height, so that it can be made taller */
  lantern: () => {
    const c = new Color('#' + (q.get('c') ?? 'ffb13d')).convertLinearToSRGB(); const g = new Group();
    const R = 1; const sh = 0.3; const mid = 0.3; /* half of the straight part */
    const prof: Vector2[] = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * (Math.PI / 2); prof.push(new Vector2(0.42 + (R - 0.42) * Math.sin(a) ** 0.72, mid + sh * Math.cos(a) ** 1.15)); } prof.push(new Vector2(R, -mid)); for (let i = 26; i >= 0; i--) { const a = (i / 26) * (Math.PI / 2); prof.push(new Vector2(0.42 + (R - 0.42) * Math.sin(a) ** 0.72, -mid - sh * Math.cos(a) ** 1.15)); }
    const body = turned(prof.reverse().map((v) => [v.x, v.y] as [number, number]), 96); body.deleteAttribute('uv');
    const silk = new Mesh(body, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...air, uHue: { value: c } }, vertexShader: 'precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position, normal; out vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D uStroke; uniform vec3 uHue; in vec3 vP, vN; out vec4 O;
void main() { float a = atan(vP.x, vP.z), y = abs(vP.y) - ${mid.toFixed(2)}, up = max(y, 0.) / ${sh.toFixed(2)}, face = max(vN.z, 0.); float side = abs(a) / 1.5708; vec3 b = texture(uStroke, vec2(a * .5 + .2, max(y, 0.) * 1.3 + .31)).rgb - .5, s = texture(uStroke, vec2(a * 1.9, max(y, 0.) * 2.4 + .7)).rgb - .5;
  float glow = smoothstep(1.04, .52, side + b.x * .16 + s.y * .05) * smoothstep(1.25, .1, up * up + b.y * .1); vec3 deep = uHue * vec3(.66, .5, .56), c = mix(deep, uHue, smoothstep(1., .72, side + b.y * .12)); c = mix(c, mix(uHue, vec3(1., .95, .8), .68), glow); c *= 1. - .22 * up;
  float k = a * 16. / 6.28318; float rib = abs(fract(k) - .5) * 2.; float w = .035 / max(cos(a), .18); c = mix(c, c * vec3(.91, .85, .83), smoothstep(1. - w * 1.7, 1. - w * .5, rib)); c += s.x * .03; O = vec4(c, 1.); }` }));
    const hull = mergeVertices(body.clone(), 1e-3); hull.computeVertexNormals(); const line = new Mesh(hull, (make([part(ball(0.1), '#000000')]).children[0] as Mesh).material); silk.add(line); g.add(silk);
    const top = mid + sh; const wood = '#7a3b2a';
    g.add(make([part(rod(0.47, 0.5, 0.075, 40), wood, [0, top + 0.02, 0]), part(rod(0.36, 0.4, 0.06, 40), '#9c5434', [0, top + 0.085, 0]), part(ring(0.052, 0.014, 20), '#e6b455', [0, top + 0.16, 0]), part(rod(0.5, 0.47, 0.075, 40), wood, [0, -top - 0.02, 0]), part(rod(0.3, 0.24, 0.06, 40), '#9c5434', [0, -top - 0.085, 0])], { amount: 0.5 }));
    const t = -top - 0.12; g.add(make([part(ball(0.045, 16), '#e6b455', [0, t - 0.03, 0]), part(rod(0.07, 0.05, 0.05, 16), '#c93a2e', [0, t - 0.09, 0]), ...Array.from({ length: 9 }, (_, i) => part(rod(0.013, 0.01, 0.24 + 0.02 * (i % 3), 6), i % 2 ? '#e2503c' : '#c93a2e', [(i - 4) * 0.015, t - 0.22, 0.03 * Math.sin(i * 2)], [1, 1, 1], [0, 0, (i - 4) * 0.035]))], { amount: 0.4 }));
    return { w: 2.12, h: 2.0, y: -0.2, line: 0.013, group: g };
  },
  /* a bamboo pole that carries the lanterns */
  bamboo: () => { const g = new Group(); const n = 9; const L = 24; const p: BufferGeometry[] = []; for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * (L / n); p.push(part(rod(0.3, 0.3, L / n - 0.05, 24), i % 2 ? '#a7b25a' : '#b3b862', [x, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), part(rod(0.345, 0.345, 0.11, 24), '#8b9345', [x - L / n / 2, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2])); } g.add(make(p, { grain: [0.06, 0.8], amount: 0.8, gloss: 0.25 })); return { w: L - 0.6, h: 0.8, line: 0.045, group: g }; },
  /* a board that hangs on two cords */
  tag: () => { const g = new Group(); g.add(make([part(soft(6, 2, 0.26, 0.12), '#b0713c')], { grain: [0.09, 0.62], amount: 1.1, gloss: 0.15 })); g.add(make([part(soft(5.72, 1.72, 0.1, 0.05), '#c6884c', [0, 0, 0.11])], { grain: [0.09, 0.62], amount: 0.9, line: false })); g.add(make([-1, 1].map((k) => part(ring(0.09, 0.035), '#e9b95c', [k * 2.55, 0.68, 0.18])), { gloss: 0.6 })); return { w: 6.2, h: 2.2, line: 0.035, group: g }; },
  /* the rollers of a paper scroll */
  roller: () => { const g = new Group(); const L = 19; const s = Number(q.get('s') ?? 1); g.add(make([part(rod(0.3, 0.3, L, 30), '#f3e1ba', [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2])], { grain: [0.12, 0.5], amount: 0.5 })); g.add(make([-1, 1].flatMap((k) => [part(rod(0.34, 0.34, 0.3, 26), '#8a4a2c', [k * (L / 2 + 0.05), 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), part(rod(0.2, 0.2, 0.24, 26), '#a85f36', [k * (L / 2 + 0.3), 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), part(ball(0.2, 24), '#c9803f', [k * (L / 2 + 0.5), 0, 0], [0.8, 1, 1])]), { gloss: 0.5, amount: 0.6 })); void s; return { w: 20.6, h: 0.86, line: 0.03, group: g }; },
  console: () => consoleOf(false),
  tall: () => consoleOf(true),
};

const consoleOf = (tall: boolean): Prop => {
  const g = new Group();
  const screen = tall ? { w: 5.76, h: 3.24, x: 0, y: 2.02 } : { w: 7.68, h: 4.32, x: 0, y: 0.04 };
  /* the body has the line of a boat: two tips that rise, a full belly */
  const line = (grow: number) => { const s = new Shape(); if (tall) { const k = grow; s.moveTo(0, -3.72 - k); s.bezierCurveTo(2.2 + k, -3.72 - k, 3.25 + k, -2.6 - k, 3.3 + k, -0.9); s.lineTo(3.3 + k, 3.3); s.bezierCurveTo(3.32 + k, 3.7, 3.3 + k, 4.12 + k, 3.12 + k, 4.2 + k); s.bezierCurveTo(2.6, 3.98 + k, 1.6, 3.92 + k, 0, 3.92 + k); s.bezierCurveTo(-1.6, 3.92 + k, -2.6, 3.98 + k, -3.12 - k, 4.2 + k); s.bezierCurveTo(-3.3 - k, 4.12 + k, -3.32 - k, 3.7, -3.3 - k, 3.3); s.lineTo(-3.3 - k, -0.9); s.bezierCurveTo(-3.25 - k, -2.6 - k, -2.2 - k, -3.72 - k, 0, -3.72 - k); } else { const k = grow; s.moveTo(0, -2.56 - k); s.lineTo(3.7, -2.5 - k); s.bezierCurveTo(5.2 + k, -2.4 - k, 6.1 + k, -1.0 - k, 6.4 + k, 1.6); s.bezierCurveTo(6.46 + k, 2.3, 6.5 + k, 2.75 + k, 6.34 + k, 2.95 + k); s.bezierCurveTo(5.7, 2.66 + k, 4.8, 2.52 + k, 3.9, 2.52 + k); s.lineTo(-3.9, 2.52 + k); s.bezierCurveTo(-4.8, 2.52 + k, -5.7, 2.66 + k, -6.34 - k, 2.95 + k); s.bezierCurveTo(-6.5 - k, 2.75 + k, -6.46 - k, 2.3, -6.4 - k, 1.6); s.bezierCurveTo(-6.1 - k, -1.0 - k, -5.2 - k, -2.4 - k, -3.7, -2.5 - k); s.lineTo(0, -2.56 - k); } return s; };
  const hole = (pad: number) => { const h = rounded(screen.w + pad, screen.h + pad, 0.2, screen.x, screen.y); return new Path(h.getPoints(16).reverse()); };
  const wood = line(0.16); wood.holes.push(hole(0.1)); g.add(make([part(slab(wood, 0.5, 0.12), '#a8622f', [0, 0, -0.75])], { grain: [0.07, 0.6], amount: 1.1, gloss: 0.2 }));
  const front = line(-0.12); front.holes.push(hole(0.52)); g.add(make([part(slab(front, 0.16, 0.07), '#24407f', [0, 0, -0.2])], { grain: [0.16, 0.2], amount: 0.55, gloss: 0.35 }));
  /* gold line around the lacquer and the screen */
  const loop = (pts: Vector2[], z: number, r: number, color: string) => { const c = new CatmullRomCurve3(pts.map((p) => new Vector3(p.x, p.y, z)), true, 'catmullrom', 0.1); const t = new TubeGeometry(c, 260, r, 8, true); t.deleteAttribute('uv'); return part(t, color); };
  g.add(make([loop(line(-0.32).getSpacedPoints(150).slice(0, -1), 0.05, 0.028, '#e9b95c')], { amount: 0.3, gloss: 0.8 }));
  const bezel = rounded(screen.w + 0.42, screen.h + 0.42, 0.3, screen.x, screen.y); bezel.holes.push(new Path(rounded(screen.w, screen.h, 0.12, screen.x, screen.y).getPoints(12).reverse())); g.add(make([part(slab(bezel, 0.1, 0.05), '#191331', [0, 0, 0])], { amount: 0.3, gloss: 0.3 }));
  g.add(make([loop(rounded(screen.w + 0.5, screen.h + 0.5, 0.34, screen.x, screen.y).getSpacedPoints(120).slice(0, -1), 0.13, 0.03, '#e9b95c')], { amount: 0.3, gloss: 0.8 }));
  const [px, py] = tall ? [-1.66, -1.1] : [-5.04, 0.62]; const [bx, by] = tall ? [1.66, -1.1] : [5.04, 0.62]; const u = tall ? 1.12 : 0.86;
  /* direction cross, in brass, on a round bed */
  g.add(make([part(rod(0.95 * u, 1.0 * u, 0.1, 48), '#172c60', [px, py, 0.02], [1, 1, 1], flat)], { amount: 0.4 }));
  const arm = 0.27 * u; const far = 0.8 * u; const cross = new Shape([[-arm, -far], [arm, -far], [arm, -arm], [far, -arm], [far, arm], [arm, arm], [arm, far], [-arm, far], [-arm, arm], [-far, arm], [-far, -arm], [-arm, -arm]].map(([x, y]) => new Vector2(x, y)));
  g.add(make([part(slab(cross, 0.16, 0.07), '#e3a94a', [px, py, 0.08])], { amount: 0.5, gloss: 0.4 }));
  const tri = (a: number) => { const t = new Shape([[0.12, 0], [-0.08, 0.13], [-0.08, -0.13]].map(([x, y]) => new Vector2(x * u, y * u))); return part(slab(t, 0.02, 0), '#7a3f1e', [px + Math.cos(a) * 0.57 * u, py + Math.sin(a) * 0.57 * u, 0.32], [1, 1, 1], [0, 0, a]); };
  g.add(make([0, Math.PI / 2, Math.PI, -Math.PI / 2].map(tri), { line: false }));
  /* four lamp buttons */
  const lamps: [number, number, string][] = [[0, 0.62, '#4fc0ae'], [0.62, 0, '#ff7a4a'], [0, -0.62, '#ffc34d'], [-0.62, 0, '#a78bf0']];
  g.add(make(lamps.map(([x, y]) => part(rod(0.37 * u, 0.4 * u, 0.1, 36), '#172c60', [bx + x * u, by + y * u, 0.02], [1, 1, 1], flat)), { amount: 0.3 }));
  g.add(make(lamps.map(([x, y, c]) => part(ball(0.31 * u, 34), c, [bx + x * u, by + y * u, 0.12], [1, 1, 0.55], [0, 0, 0], 0.12)), { amount: 0.4, gloss: 1 }));
  /* the voice comes out of a lotus */
  const [lx, ly] = tall ? [0, -2.72] : [-4.72, -1.02]; const petal = (a: number, r: number, s: number) => part(ball(0.12, 14), '#101d47', [lx + Math.cos(a) * r, ly + Math.sin(a) * r, 0.03], [0.62 * s, 1.35 * s, 0.25], [0, 0, a - Math.PI / 2]);
  g.add(make([...Array.from({ length: 8 }, (_, i) => petal((i / 8) * TAU, 0.3, 1)), part(ball(0.09, 12), '#101d47', [lx, ly, 0.03], [1, 1, 0.3])], { line: false, amount: 0.2 }));
  /* a small lantern shows that it is on, and pegs hold the planks */
  const [ox, oy] = tall ? [0, -0.36] : [5.5, 2.02]; g.add(make([part(ball(0.11, 18), '#ffcf6b', [ox, oy, 0.08], [1, 1, 0.8], [0, 0, 0], 0.9), part(ring(0.13, 0.03), '#e9b95c', [ox, oy, 0.06])], { gloss: 0.6 }));
  const pegs: [number, number][] = tall ? [[-2.72, 0.02], [2.72, 0.02]] : [[-5.5, 2.02]]; g.add(make(pegs.map(([x, y]) => part(ball(0.075, 14), '#e9b95c', [x, y, 0.06], [1, 1, 0.6])), { gloss: 0.8 }));
  /* a cord with a little hat hangs from the left tip */
  if (!tall) { const hat = turned([[0.42, 0], [0.4, 0.03], [0.02, 0.31], [0, 0.31]], 30); g.add(make([part(hose([[-6.36, 2.5, 0.1], [-6.72, 1.9, 0.2], [-6.62, 1.1, 0.25], [-6.7, 0.55, 0.25]], 0.035, 30), '#c93a2e'), part(hat, '#ecca8c', [-6.7, 0.18, 0.25]), ...[0, 1, 2].map((i) => part(rod(0.02, 0.016, 0.42, 6), '#e2503c', [-6.76 + i * 0.06, -0.06, 0.25], [1, 1, 1], [0, 0, (i - 1) * 0.08]))], { amount: 0.4 })); }
  return tall ? { w: 7.2, h: 8.5, y: 0.22, line: 0.05, group: g } : { w: 14.4, h: 6.1, x: -0.2, y: 0.18, line: 0.05, group: g };
};

try {
  const p = props[q.get('prop') ?? 'console']();
  const host = document.getElementById('s')!; const [W, H] = [host.clientWidth, host.clientHeight];
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.outputColorSpace = LinearSRGBColorSpace; renderer.setClearColor(0, 0); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(W, H); host.append(renderer.domElement);
  const scene = new Scene(); scene.add(p.group); const c = new OrthographicCamera(-p.w / 2, p.w / 2, p.h / 2, -p.h / 2, -20, 20); c.position.set(p.x ?? 0, p.y ?? 0, 0); air.uLine.value.set(((p.line ?? 0.03) * 2) / p.w, ((p.line ?? 0.03) * 2) / p.h); renderer.render(scene, c); void BufferAttribute;
  Object.assign(window, { __ready: true, __info: { w: p.w, h: p.h, ratio: p.w / p.h } });
} catch (e) { document.title = 'ERR ' + (e as Error).message; console.error(e); }
