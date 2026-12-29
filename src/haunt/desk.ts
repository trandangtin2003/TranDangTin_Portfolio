import { BufferAttribute, BufferGeometry, CanvasTexture, Color, ExtrudeGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NormalBlending, Path, PlaneGeometry, RawShaderMaterial, Shape, SphereGeometry, Vector4 } from 'three';
import { ball, celLight, drawn, hose, inkVertex, part, ring, rod, type V3 } from '../bay/cel';
import { air, glsl } from '../bay/light';
import { dark, GLASS, last, lastCase } from './paint';

/* An old, heavy computer and its keyboard. The monitor looks towards +z; both float in the water. */

const S = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** a rectangle with round corners */
const plate = <T extends Path>(p: T, w: number, h: number, r: number, y = 0): T => {
  const [a, b] = [w / 2, h / 2];
  p.moveTo(-a + r, y - b);
  p.lineTo(a - r, y - b); p.absarc(a - r, y - b + r, r, -Math.PI / 2, 0, false);
  p.lineTo(a, y + b - r); p.absarc(a - r, y + b - r, r, 0, Math.PI / 2, false);
  p.lineTo(-a + r, y + b); p.absarc(-a + r, y + b - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(-a, y - b + r); p.absarc(-a + r, y - b + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
};
/** a block with soft edges; origin in its middle */
export const block = (w: number, h: number, d: number, r = 0.02, round = 3) => {
  const g = new ExtrudeGeometry(plate(new Shape(), w - 2 * r, h - 2 * r, Math.max(0.001, r * 0.6)), { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: round, curveSegments: round, steps: 1 });
  return g.translate(0, 0, -d / 2 + r);
};
/** skins between round rectangles: [z, width, height, y of the middle, corner] */
const loft = (rows: [number, number, number, number, number][], n = 48) => {
  const p: number[] = [], index: number[] = [];
  for (const [z, w, h, y, r] of rows) {
    const pts = plate(new Path(), w, h, r, y).getSpacedPoints(n);
    for (let i = 0; i <= n; i++) p.push(pts[i].x, pts[i].y, z);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const [a, b] = [j * (n + 1) + i, (j + 1) * (n + 1) + i]; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

const CREAM = '#efe2c6', SAND = '#dccaa6', BROWN = '#a98c68', DEEP = '#6d5442';
export const createMonitor = () => {
  const group = new Group();
  const { y, z, w, h, round } = GLASS;
  /* the front: a thick frame around the opening, with a chin for the knobs */
  const frame = plate(new Shape(), 1.10, 0.925, 0.075, y - 0.035);
  frame.holes.push(plate(new Path(), w + 0.05, h + 0.05, round + 0.02, y));
  const front = new ExtrudeGeometry(frame, { depth: 0.10, bevelThickness: 0.028, bevelSize: 0.028, bevelSegments: 5, curveSegments: 10, steps: 1 }).translate(0, 0, z - 0.105);
  /* the dark lip that holds the glass: it slopes inwards */
  const inner = loft([[z - 0.075, w - 0.05, h - 0.05, y, round], [z - 0.045, w - 0.018, h - 0.018, y, round], [z - 0.022, w + 0.006, h + 0.006, y, round + 0.004], [z + 0.004, w + 0.044, h + 0.044, y, round + 0.018], [z + 0.018, w + 0.064, h + 0.064, y, round + 0.026]], 72);
  const shell = loft([[z - 0.085, 1.150, 0.975, y - 0.035, 0.10], [z - 0.125, 1.150, 0.975, y - 0.035, 0.10], [z - 0.130, 1.105, 0.932, y - 0.034, 0.10], [z - 0.150, 1.105, 0.932, y - 0.034, 0.10], [z - 0.156, 1.140, 0.965, y - 0.034, 0.11], [z - 0.440, 1.110, 0.940, y - 0.030, 0.14], [z - 0.480, 1.070, 0.905, y - 0.026, 0.16], [z - 0.680, 0.800, 0.650, y - 0.004, 0.16], [z - 0.780, 0.620, 0.480, y + 0.005, 0.13], [z - 0.795, 0.540, 0.400, y + 0.005, 0.10]], 64);
  const vents: BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) vents.push(part(block(0.030, 0.010, 0.17, 0.004, 2), BROWN, [-0.34 + i * 0.085, y + 0.4425, z - 0.30], [1, 1, 1], [-0.045, 0, 0]));
  /* slots in the side */
  for (let i = 0; i < 6; i++) vents.push(part(block(0.010, 0.030, 0.20, 0.004, 2), BROWN, [-0.5615, y - 0.24 + i * 0.062, z - 0.30], [1, 1, 1], [0, -0.055, 0]));
  const chin = y - 0.415;
  group.add(
    drawn(
      [
        part(front, CREAM), part(shell, SAND), ...vents,
        /* foot */
        part(rod(0.20, 0.25, 0.10, 34), SAND, [0, 0.105, 0.02], [1.25, 1, 1]), part(rod(0.31, 0.34, 0.085, 40), CREAM, [0, 0.02, 0.05], [1.35, 1, 1.05]), part(rod(0.345, 0.33, 0.20, 40), SAND, [0, -0.12, 0.05], [1.35, 1, 1.05]),
        /* knobs, a slot, the power button */
        part(block(0.075, 0.034, 0.018, 0.008), SAND, [0.40, chin, z + 0.026]), ...[0.20, 0.265].map((x) => part(rod(0.019, 0.021, 0.020, 20), BROWN, [x, chin, z + 0.030], [1, 1, 1], [Math.PI / 2, 0, 0])), part(block(0.004, 0.026, 0.006, 0.001, 1), CREAM, [0.20, chin + 0.002, z + 0.042]), part(block(0.004, 0.026, 0.006, 0.001, 1), CREAM, [0.265, chin, z + 0.042], [1, 1, 1], [0, 0, 0.7]),
        /* the badge: a small boat */
        part(block(0.17, 0.046, 0.010, 0.006), DEEP, [-0.38, chin, z + 0.026]), part(new SphereGeometry(0.019, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#f2c464', [-0.43, chin + 0.004, z + 0.033], [1, 0.75, 0.3]), part(ball(0.011, 10), '#f2c464', [-0.43, chin + 0.013, z + 0.033], [1.1, 0.7, 0.3]), ...[0, 1, 2].map((i) => part(block(0.018, 0.007, 0.005, 0.002, 1), '#f2c464', [-0.395 + i * 0.026, chin, z + 0.034])),
        /* the cable goes down into the water */
        part(hose([[0.10, 0.52, -0.33], [0.22, 0.42, -0.47], [0.42, 0.16, -0.44], [0.56, -0.02, -0.30], [0.62, -0.2, -0.2]], 0.016, 26), '#4a3d44'),
      ],
      { last: lastCase },
    ),
    drawn([part(inner, '#4a3d47')], { line: false, last: lastCase }),
  );
  /* a yellow note and a lotus sticker: somebody works here */
  const note = part(block(0.105, 0.105, 0.004, 0.001, 1), '#ffe07a', [0.487, y + 0.27, z + 0.030], [1, 1, 1], [0, 0, -0.10]);
  const petals = [-0.9, -0.45, 0, 0.45, 0.9].map((a) => part(ball(0.014, 10), a ? '#ef7fa4' : '#f6a7bf', [-0.505 + Math.sin(a) * 0.016, chin - 0.0 + 0.30 + Math.cos(a) * 0.016, z + 0.029], [0.52, 1.3, 0.16], [0, 0, -a]));
  group.add(drawn([note, ...[0.026, 0.006, -0.014].map((dy, i) => part(block(i === 2 ? 0.04 : 0.066, 0.005, 0.002, 0.0006, 1), '#8a6a3a', [0.487 - (i === 2 ? 0.012 : 0), y + 0.27 + dy, z + 0.033], [1, 1, 1], [0, 0, -0.10])), ...petals], { last: lastCase }));
  const led = drawn([part(ball(0.0085, 12), '#8cff9a', [0.462, chin, z + 0.030], [1, 1, 0.6], [0, 0, 0], 1)], { line: false, last: lastCase });
  group.add(led);
  return { group, led };
};

/* ---------- the keyboard ---------- */

type Key = { x: number; z: number; w: number; d: number; text: string; dark?: boolean; tall?: boolean };
const UNIT = 0.0625;
export const BOARD = { w: 1.06, d: 0.40, z: 0.80, tilt: 0.16 };
/** Enter is much bigger than it needs to be */
export const ENTER = { x: 0.405, z: 0.012, w: 0.165, d: 0.135 };
const layout = (): Key[] => {
  const keys: Key[] = [];
  const row = (z: number, from: number, list: [string, number][]) => { let x = from; for (const [text, w] of list) { if (text) keys.push({ x: x + (w * UNIT) / 2, z, w: w * UNIT, d: UNIT, text, dark: text.length > 1 }); x += w * UNIT; } };
  const L = -0.495;
  row(-0.142, L, [['Esc', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['+', 1], ['←', 2.85]]);
  row(-0.142 + UNIT, L, [['Tab', 1.4], ...[...'QWERTYUIOP'].map((c) => [c, 1] as [string, number])]);
  row(-0.142 + 2 * UNIT, L, [['Caps', 1.7], ...[...'ASDFGHJKL'].map((c) => [c, 1] as [string, number])]);
  row(-0.142 + 3 * UNIT, L, [['Shift', 2.15], ...[...'ZXCVBNM'].map((c) => [c, 1] as [string, number]), [',', 1], ['.', 1]]);
  row(-0.142 + 4 * UNIT, L, [['Ctrl', 1.5], ['Alt', 1.3], [' ', 7.2], ['Alt', 1.15], ['Ctrl', 1.5]]);
  /* the arrows sit below Enter */
  row(-0.142 + 4 * UNIT, 0.313, [['◂', 1], ['▾', 1], ['▸', 1]]);
  return keys;
};
/** one key cap: a block that gets smaller towards the top, with a hollow for the finger */
const cap = () => {
  const [n, up] = [28, [[0, 1, 1], [0.55, 0.955, 0.965], [0.86, 0.86, 0.88], [1, 0.76, 0.80]]];
  const p: number[] = [], m: number[] = [], idx: number[] = [];
  const at = (a: number, k: number): [number, number] => { const [c, s] = [Math.cos(a), Math.sin(a)]; return [Math.sign(c) * Math.abs(c) ** 0.32 * 0.5 * k, Math.sign(s) * Math.abs(s) ** 0.32 * 0.5 * k]; };
  up.forEach(([y, k], j) => { for (let i = 0; i <= n; i++) { const [x, z] = at((i / n) * Math.PI * 2, k); p.push(x, y, z); m.push(j); } });
  for (let j = 0; j < up.length - 1; j++) for (let i = 0; i < n; i++) { const [a, b] = [j * (n + 1) + i, (j + 1) * (n + 1) + i]; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const mid = p.length / 3;
  p.push(0, 0.95, 0);
  for (let i = 0; i < n; i++) idx.push(3 * (n + 1) + i, mid, 3 * (n + 1) + i + 1);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const H = 0.040;
const KEYS_V = (line: boolean) => /* glsl */ `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec4 uDown[4]; uniform vec2 uRes; uniform float uLine; in vec3 position, normal; in vec4 aKey; in vec3 aHue; out vec3 vP, vN, vL; out vec3 vHue; out float vTop, vHot;
void main() { float press = 0.; for (int i = 0; i < 4; i++) { vec2 e = abs(aKey.xy - uDown[i].xy) - uDown[i].z; press = max(press, uDown[i].w * smoothstep(.02, -.005, max(e.x, e.y))); } vHot = press; vec3 q = vec3(aKey.x + position.x * (aKey.z - .0055), position.y * ${H.toFixed(3)} - press * .022, aKey.y + position.z * (aKey.w - .0055)); vL = q; vTop = position.y; vHue = aHue; vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * (normal / vec3(aKey.z, ${H.toFixed(3)}, aKey.w))); vP = w.xyz; vec4 c = projectionMatrix * viewMatrix * w;
  ${line ? 'vec4 d = projectionMatrix * viewMatrix * vec4(w.xyz + vN * .1, 1.); vec2 e = normalize((d.xy / d.w - c.xy / c.w) * vec2(uRes.x / uRes.y, 1.) + 1e-6); c.xy += e * vec2(uRes.y / uRes.x, 1.) * c.w * .0015 * uLine;' : ''} gl_Position = c; }`;

export const createKeyboard = () => {
  const group = new Group();
  const keys = layout();
  const [w, d] = [1.12, 0.42];
  group.add(
    drawn([part(block(w, 0.075, d, 0.022), CREAM, [0, -0.028, 0]), part(block(w - 0.05, 0.02, d - 0.045, 0.006), BROWN, [0, 0.008, 0]), part(block(w - 0.16, 0.10, d - 0.10, 0.03), SAND, [0, -0.09, 0]), ...[0.44, 0.47, 0.50].map((x) => part(ball(0.0055, 8), '#ffd27a', [x, 0.017, -0.150], [1, 0.6, 1], [0, 0, 0], 0.6))], { last }),
  );
  /* letters, painted on one sheet */
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [1408, 528];
  const pen = sheet.getContext('2d')!;
  const px = sheet.width / w;
  pen.fillStyle = '#fff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  for (const k of keys) { pen.font = `600 ${k.text.length > 1 ? 21 : 33}px "Be Vietnam Pro", sans-serif`; pen.fillText(k.text, (k.x + w / 2) * px, (k.z + d / 2) * px); }
  const letters = new CanvasTexture(sheet);
  letters.minFilter = LinearMipmapLinearFilter;
  letters.magFilter = LinearFilter;
  letters.anisotropy = 8;
  const g = new InstancedBufferGeometry();
  const shape = cap();
  g.setAttribute('position', shape.attributes.position);
  g.setAttribute('normal', shape.attributes.normal);
  g.setIndex(shape.index);
  g.setAttribute('aKey', new InstancedBufferAttribute(new Float32Array(keys.flatMap((k) => [k.x, k.z, k.w, k.d])), 4));
  const hue = (h: string) => new Color(h).convertLinearToSRGB().toArray();
  g.setAttribute('aHue', new InstancedBufferAttribute(new Float32Array(keys.flatMap((k) => hue(k.dark ? '#c9b18a' : '#fbf1da'))), 3));
  g.instanceCount = keys.length;
  /** keys that are pressed or shine: x, z, half size, how much */
  const uDown = { value: Array.from({ length: 4 }, () => new Vector4()) };
  /** how bright Enter shines: the keys around it take some of its light */
  const uLit = { value: 0 };
  const uniforms = { ...air, ...dark, uDown, uLetters: { value: letters }, uHeat: { value: 0 }, uLit };
  const paint = new RawShaderMaterial({
    glslVersion: GLSL3, uniforms, vertexShader: KEYS_V(false),
    fragmentShader: `${glsl}${celLight}${last.code}\nuniform sampler2D uLetters; uniform float uHeat, uLit; in vec3 vP, vN, vL, vHue; in float vTop, vHot; out vec4 O; void main() { vec3 n = normalize(vN); vec3 al = mix(vHue * .80, vHue, smoothstep(.80, .95, vTop)); float ink = texture(uLetters, vec2(vL.x / ${w.toFixed(3)} + .5, .5 - vL.z / ${d.toFixed(3)})).a * smoothstep(.85, .95, vTop); al = mix(al, vec3(.33, .23, .20), ink * .85); vec3 c = celPaint(al, n, vP, 0., .02); O = vec4(c, 1.); O = last(O, n, vP); O.rgb = mix(O.rgb, vec3(1., .74, .34) * O.a, min(uLit, 1.2) * .62 * exp(-length((vL.xz - vec2(${ENTER.x.toFixed(3)}, ${ENTER.z.toFixed(3)})) * vec2(.8, 1.)) * 8.5) * (1. - .5 * ink)); O.rgb += (vec3(1., .74, .30) * (.55 + .45 * ink)) * vHot * uHeat * O.a; }`,
  });
  const lines = new RawShaderMaterial({ glslVersion: GLSL3, side: 1, uniforms, vertexShader: KEYS_V(true), fragmentShader: `${glsl}${last.code}\nin vec3 vP; out vec4 O; void main() { O = last(vec4(.27, .17, .20, 1.), vec3(0.), vP); }` });
  const all = new Mesh(g, paint);
  all.position.y = 0.017;
  all.frustumCulled = false;
  const ink = new Mesh(g, lines);
  ink.frustumCulled = false;
  all.add(ink);
  group.add(all);

  /* Enter */
  const enter = new Group();
  const eg = cap().scale(ENTER.w, 0.052, ENTER.d);
  eg.computeVertexNormals();
  const face = document.createElement('canvas');
  [face.width, face.height] = [330, 270];
  const f = face.getContext('2d')!;
  f.fillStyle = f.strokeStyle = '#fff';
  f.textAlign = 'center';
  f.font = '700 74px Arima, serif';
  f.fillText('Enter', 165, 112);
  f.lineWidth = 15;
  f.lineCap = f.lineJoin = 'round';
  f.beginPath(); f.moveTo(232, 148); f.lineTo(232, 196); f.lineTo(104, 196); f.moveTo(136, 164); f.lineTo(102, 196); f.lineTo(136, 228); f.stroke();
  const label = new CanvasTexture(face);
  label.minFilter = LinearMipmapLinearFilter;
  label.anisotropy = 8;
  const shine = new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...air, ...dark, uLetters: { value: label }, uLit },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position, normal; out vec3 vP, vN, vL; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${glsl}${celLight}${last.code}\nuniform sampler2D uLetters; uniform float uLit; in vec3 vP, vN, vL; out vec4 O; void main() { vec3 n = normalize(vN); vec2 q = vec2(vL.x / ${ENTER.w.toFixed(3)}, vL.z / ${ENTER.d.toFixed(3)}); float top = smoothstep(.041, .047, vL.y), ink = texture(uLetters, vec2(q.x / .84 + .5, .5 - q.y / .86)).a * top; vec3 c = celPaint(mix(vec3(.93, .50, .16), vec3(1., .72, .26), top), n, vP, 0., .02); O = last(vec4(c, 1.), n, vP);
      float r = length(q * vec2(1., 1.1)); vec3 hot = mix(vec3(1., .55, .14), vec3(1., .90, .56), top * smoothstep(.75, .05, r)); float lit = min(uLit, 1.); O.rgb = mix(O.rgb, hot * O.a, lit * (.70 + .3 * top)); O.rgb = mix(O.rgb, mix(vec3(.45, .18, .08), vec3(.55, .20, .06), lit) * O.a, ink); }`,
  });
  const key = new Mesh(eg, shine);
  const rim = new Mesh(part(eg.clone(), '#5a2a18'), new RawShaderMaterial({ glslVersion: GLSL3, side: 1, uniforms: { ...air, ...dark }, vertexShader: inkVertex, fragmentShader: `${glsl}${last.code}\nin vec3 vP; out vec4 O; void main() { O = last(vec4(.34, .14, .12, 1.), vec3(0.), vP); }` }));
  key.add(rim);
  enter.add(key);
  enter.position.set(ENTER.x, 0.017, ENTER.z);
  group.add(enter);
  /* its light in the air: a soft ball of light and a few slow rays, always turned to the visitor */
  const halo = new Mesh(
    new PlaneGeometry(2, 2),
    new RawShaderMaterial({
      glslVersion: GLSL3, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending: NormalBlending, uniforms: { ...air, uLit },
      vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec2 vQ; void main() { vQ = position.xy; vec4 v = viewMatrix * modelMatrix * vec4(0., .05, 0., 1.); v.xy += position.xy * .43; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `precision highp float; uniform float uTime, uLit; in vec2 vQ; out vec4 O; void main() { float r = length(vQ), a = atan(vQ.y, vQ.x), k = max(1. - r, 0.); float ray = .5 + .5 * sin(a * 7. + uTime * .5) * sin(a * 3. - uTime * .31); /* not over the letters */ float g = k * k * (.62 + .48 * ray) * uLit * (.30 + .70 * smoothstep(.02, .24, r)); O = vec4(vec3(1., .64, .22) * g, 0.); }`,
    }),
  );
  halo.renderOrder = 4;
  enter.add(halo);
  return {
    group, enter, keys,
    /** 0 dark, 1 bright */
    glow: (v: number) => (uLit.value = v),
    /** 0 up, 1 down */
    press: (v: number) => (enter.position.y = 0.017 - 0.024 * S(v)),
    down: uDown.value, heat: uniforms.uHeat,
  };
};
export const ringLine = (r: number, thick: number, color: string, at: V3) => part(ring(r, thick, 40), color, at, [1, 1, 1], [Math.PI / 2, 0, 0]);
