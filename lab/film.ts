/** Small films for the cards of the work experience, made on the bay itself. `?film=freelance&n=0` shows one picture; tools step through them. */
import { BoxGeometry, BufferGeometry, CanvasTexture, ExtrudeGeometry, FrontSide, GLSL3, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PlaneGeometry, RawShaderMaterial, Shape, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createBay, REACH } from '../src/bay/bay';
import { ball, celLight, drawn, hose, part, ring, rod, turned, type V3 } from '../src/bay/cel';
import { air, glsl } from '../src/bay/light';
import { content } from '../src/content';

const q = new URLSearchParams(location.search);
const film = q.get('film') ?? 'freelance';
const S = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/* ---------- a drawn picture on a flat face ---------- */
const picture = (w: number, h: number) => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const t = new CanvasTexture(c);
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  return { g: c.getContext('2d')!, t, w, h };
};
type Picture = ReturnType<typeof picture>;
const face = (p: Picture, w: number, h: number, glow: { value: number }) =>
  new Mesh(
    new PlaneGeometry(w, h),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      side: FrontSide,
      uniforms: { ...air, uMap: { value: p.t }, uOwn: glow },
      vertexShader: 'precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position, normal; in vec2 uv; out vec3 vP, vN; out vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = vec3(w.x, w.y * uFlip, w.z); vN = normalize(mat3(modelMatrix) * normal); vN.y *= uFlip; vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${glsl}${celLight} uniform sampler2D uMap; uniform float uOwn; in vec3 vP, vN; in vec2 vT; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; vec4 t = texture(uMap, vT); if (t.a < .5) discard; float g = texture(uStroke, vP.xy * vec2(.5, .8)).z - .5; O = vec4(distant(mix(celPaint(t.rgb * (1. + g * .12), normalize(vN), vP, g, .02), t.rgb * 1.06, uOwn), vP), 1.); }`,
    }),
  );
const solid = (g: BufferGeometry) => { g.deleteAttribute('uv'); return g; };
const block = (w: number, h: number, d: number, r: number) => solid(new RoundedBoxGeometry(w, h, d, 4, r));
const box = (w: number, h: number, d: number) => solid(new BoxGeometry(w, h, d));
const round = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/* a raft of logs that carries things */
const raft = (w: number, n = 5) => drawn([...Array.from({ length: n }, (_, i) => part(rod(0.17, 0.17, w * (0.94 + 0.06 * Math.sin(i * 2.7)), 12), i % 2 ? '#a9713f' : '#b8814b', [0, 0.05, (i - (n - 1) / 2) * 0.33], [1, 1, 1], [0, 0, Math.PI / 2])), ...[-0.36, 0.36].map((x) => part(rod(0.05, 0.05, n * 0.34, 8), '#6b3f26', [x * w, 0.2, 0], [1, 1, 1], [Math.PI / 2, 0, 0]))]);

type Film = { s: number; seconds: number; ripe: number; eye: V3; look: V3; fov: number; /** t runs from 0 to 1 */ frame: (t: number, sec: number) => void; boat?: boolean };
const stage = new Group();
let craft: Awaited<ReturnType<typeof createBay>>['craft'];
const lamp = (i: number, o: Group | Mesh, at: V3, w: number) => { const v = o.localToWorld(new Vector3(...at)); air.uLight.value[i].set(v.x, v.y, v.z, w); };

/* ---------- 1. freelance: one boy, a phone, a computer and a web page ---------- */
const freelance = (): Film => {
  const own = { value: 0.94 };
  /* the phone: a hopper that jumps from block to block */
  const phone = new Group();
  const p = picture(300, 560);
  phone.add(drawn([part(block(1.62, 2.96, 0.2, 0.09), '#30284f'), part(box(0.03, 0.4, 0.09), '#8d86b8', [0.82, 0.55, 0]), part(rod(0.05, 0.05, 0.03, 12), '#5a5286', [0, 1.4, 0.09], [1, 1, 1], [Math.PI / 2, 0, 0])]));
  const pf = face(p, 1.46, 2.72, own); pf.position.z = 0.107; phone.add(pf);
  /* the computer: a maze seen from above */
  const pc = new Group();
  const m = picture(600, 400);
  pc.add(drawn([part(block(3.5, 2.42, 0.2, 0.09), '#3a3157', [0, 1.72, 0]), part(rod(0.14, 0.2, 0.6, 12), '#3a3157', [0, 0.4, -0.1]), part(block(1.6, 0.12, 0.9, 0.05), '#4a4070', [0, 0.14, 0])]));
  const mf = face(m, 3.28, 2.187, own); mf.position.set(0, 1.74, 0.107); pc.add(mf);
  /* the web page: a game of pairs */
  const web = new Group();
  const w = picture(560, 420);
  web.add(drawn([part(block(2.75, 2.1, 0.16, 0.07), '#f3e7cf')]));
  const wf = face(w, 2.63, 1.972, own); wf.position.z = 0.087; web.add(wf);
  const [f1, f2] = [raft(2.1, 4), raft(3.3, 5)];
  stage.add(phone, pc, web, f1, f2);

  const drawPhone = (t: number) => {
    const { g, w: W, h: H } = p;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#46b7c9'); sky.addColorStop(1, '#ffe2a8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; for (const [x, y, r] of [[60, 110, 34], [100, 100, 44], [150, 116, 30], [240, 190, 30], [275, 184, 36]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.fillStyle = '#7fcf9a'; for (const [x, r] of [[40, 120], [190, 150], [330, 110]]) { g.beginPath(); g.arc(x, H - 90, r, 0, TAU); g.fill(); }
    /* blocks run to the left, two of them pass in one turn of the film */
    const step = 150; const move = t * step * 6;
    for (let i = -1; i < 10; i++) { const x = 30 + i * step - (move % (step * 2)); if (x < -160 || x > W + 20) continue; const y = i % 2 ? H - 190 : H - 130; g.fillStyle = '#7a4326'; round(g, x, y, 112, 220, 16); g.fill(); g.fillStyle = '#54b85c'; round(g, x - 5, y - 8, 122, 40, 14); g.fill(); g.fillStyle = '#8ee07a'; round(g, x - 5, y - 8, 122, 16, 8); g.fill(); if (i % 2) { g.fillStyle = '#ffd34d'; g.strokeStyle = '#d18a1f'; g.lineWidth = 6; g.beginPath(); g.ellipse(x + 56, y - 66, 20 * Math.abs(Math.cos(t * TAU * 3 + i)) + 4, 22, 0, 0, TAU); g.fill(); g.stroke(); } }
    const hop = ((t * 6 + 0.42) % 1); const odd = Math.floor(t * 6 + 0.42) % 2; const [from, to] = odd ? [H - 190, H - 130] : [H - 130, H - 190]; const y = from + (to - from) * S(0.2, 0.9, hop) - Math.sin(Math.min(1, hop * 1.12) * Math.PI) * 120; const sq = hop > 0.9 || hop < 0.08 ? 0.82 : 1.08;
    g.save(); g.translate(92, y - 12); g.scale(2 - sq, sq); g.fillStyle = '#ff7a3d'; g.strokeStyle = '#7d2b1c'; g.lineWidth = 7; g.beginPath(); g.moveTo(-36, 0); g.bezierCurveTo(-46, -84, 46, -84, 36, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#2b1a1e'; for (const x of [-4, 18]) { g.beginPath(); g.ellipse(x, -38, 5, 9, 0, 0, TAU); g.fill(); } g.restore();
    g.fillStyle = '#ffffff'; g.font = '700 58px Arima'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#2d5d74'; const n = String(24 + Math.floor(t * 6)); g.strokeText(n, W / 2, 84); g.fillText(n, W / 2, 84); p.t.needsUpdate = true;
  };
  const MAZE = ['###############', '#.....#.......#', '#.###.#.#####.#', '#.#...#.....#.#', '#.#.#####.#.#.#', '#...#.....#...#', '#.###.###.###.#', '#.....#.......#', '###############'];
  const PATH = [[1, 1], [5, 1], [5, 3], [3, 3], [3, 5], [1, 5], [1, 7], [5, 7], [5, 5], [9, 5], [9, 3], [7, 3], [7, 1], [13, 1], [13, 7], [7, 7], [9, 7], [9, 5], [5, 5], [5, 7], [1, 7], [1, 1]];
  const lens = PATH.slice(1).map((b, i) => Math.abs(b[0] - PATH[i][0]) + Math.abs(b[1] - PATH[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const on = (f: number) => { let d = (((f % 1) + 1) % 1) * total; for (let i = 0; i < lens.length; i++) { if (d <= lens[i]) { const k = d / lens[i]; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * k, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * k]; } d -= lens[i]; } return PATH[0]; };
  const drawMaze = (t: number) => {
    const { g, w: W, h: H } = m; const c = W / 15; const oy = (H - c * 9) / 2;
    g.fillStyle = '#131a3d'; g.fillRect(0, 0, W, H);
    const [x, y] = on(t); const [px, py] = [(x + 0.5) * c, oy + (y + 0.5) * c]; const light = g.createRadialGradient(px, py, 6, px, py, 190); light.addColorStop(0, '#ffcf7a'); light.addColorStop(0.4, '#8a6a7a'); light.addColorStop(1, 'rgba(19,26,61,0)'); g.fillStyle = light; g.fillRect(0, 0, W, H);
    MAZE.forEach((row, j) => [...row].forEach((k, i) => { if (k !== '#') return; const [bx, by] = [i * c, oy + j * c]; const far = Math.hypot(bx + c / 2 - px, by + c / 2 - py); g.fillStyle = far < 90 ? '#8f86d6' : far < 160 ? '#5f5bb0' : '#3b3f86'; g.fillRect(bx, by, c + 1, c + 1); g.fillStyle = far < 160 ? '#b9b2f2' : '#5a5fae'; g.fillRect(bx, by, c + 1, 7); }));
    for (const lag of [0.09, 0.16]) { const [ex, ey] = on(t - lag); g.fillStyle = '#ff4d4d'; g.beginPath(); g.arc((ex + 0.5) * c, oy + (ey + 0.5) * c, 13, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; for (const s of [-5, 5]) { g.beginPath(); g.arc((ex + 0.5) * c + s, oy + (ey + 0.5) * c - 3, 4, 0, TAU); g.fill(); } }
    g.fillStyle = '#fff3cf'; g.strokeStyle = '#c0711f'; g.lineWidth = 5; g.beginPath(); g.arc(px, py, 14, 0, TAU); g.fill(); g.stroke(); m.t.needsUpdate = true;
  };
  const PAIR = ['#ff7a59', '#3fb6a8', '#ffc24d', '#7a6be0', '#3fb6a8', '#ffc24d', '#7a6be0', '#ff7a59'];
  const drawWeb = (t: number) => {
    const { g, w: W, h: H } = w;
    g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, W, H); g.fillStyle = '#c96d4a'; g.fillRect(0, 0, W, 62); ['#ffd9a0', '#ffe9c4', '#fff6e3'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(34 + i * 34, 31, 11, 0, TAU); g.fill(); }); g.fillStyle = '#fff3dc'; round(g, 150, 14, W - 180, 34, 17); g.fill();
    PAIR.forEach((c, i) => { const [x, y] = [34 + (i % 4) * 126, 92 + Math.floor(i / 4) * 158]; const first = [1, 4, 0, 7, 2, 5, 3, 6].indexOf(i); const from = 0.06 + Math.floor(first / 2) * 0.2 + (first % 2) * 0.07; const f = S(from, from + 0.05, t) * (1 - S(0.93, 0.98, t)); const flip = Math.abs(Math.cos(f * Math.PI)); g.save(); g.translate(x + 56, y + 68); g.scale(Math.max(0.04, flip), 1); g.fillStyle = f > 0.5 ? '#fff8e8' : '#5a4f9e'; round(g, -52, -64, 104, 128, 14); g.fill(); g.lineWidth = 6; g.strokeStyle = '#33284f'; g.stroke(); if (f > 0.5) { g.fillStyle = c; g.beginPath(); if (i % 4 === 0 || i === 7) g.arc(0, 0, 30, 0, TAU); else if (c === '#3fb6a8') { g.moveTo(0, -34); g.lineTo(32, 24); g.lineTo(-32, 24); g.closePath(); } else if (c === '#ffc24d') for (let k = 0; k < 10; k++) { const r = k % 2 ? 15 : 36; g.lineTo(Math.sin((k / 10) * TAU) * r, -Math.cos((k / 10) * TAU) * r); } else g.rect(-26, -26, 52, 52); g.fill(); } else { g.strokeStyle = '#8f84d8'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke(); } g.restore(); });
    w.t.needsUpdate = true;
  };
  return {
    s: 3, seconds: 5, ripe: 5, eye: [1.5, 3.1, 11.6], look: [0.3, 2.3, -8], fov: 42, boat: true,
    frame(t, sec) {
      drawPhone(t); drawMaze(t); drawWeb(t);
      const b = (k: number, a: number) => Math.sin(t * TAU + k) * a;
      pc.position.set(0.95, 0.32 + b(0, 0.05), -6.2); pc.rotation.set(-0.05 + b(1, 0.012), -0.1 + b(2, 0.02), b(0.6, 0.014)); f2.position.set(0.95, 0.02 + b(0, 0.05), -6.2); f2.rotation.y = -0.1;
      phone.position.set(-1.32, 1.92 + b(2.2, 0.06), -3.6); phone.rotation.set(-0.07, 0.3 + b(1.4, 0.03), 0.05 + b(2.8, 0.02)); f1.position.set(-1.32, 0.1 + b(2.2, 0.06), -3.6); f1.rotation.y = 0.3;
      web.position.set(1.2, 4.95 + b(3.6, 0.16), -5.2); web.rotation.set(0.05, -0.22 + b(0.3, 0.05), -0.05 + b(4, 0.03));
      stage.updateMatrixWorld(true);
      lamp(2, pc, [0, 1.6, 1.2], 1.1); lamp(3, phone, [0, 0, 1], 0.9); lamp(4, web, [0, 0, 1], 0.8);
      void sec;
    },
  };
};

/* ---------- 3. learning games: a bee brings the right number ---------- */
const bee = () => {
  const g = new Group();
  g.add(drawn([part(ball(0.42, 24), '#ffc53d', [0, 0, 0], [1.02, 0.95, 1.2], [0, 0, 0], 0.55), part(ring(0.405, 0.075), '#4a2b26', [0, 0, 0.1], [1.0, 0.94, 1.1]), part(ring(0.33, 0.07), '#4a2b26', [0, 0, 0.32], [1.0, 0.94, 1.1]), part(ball(0.36, 24), '#ffd766', [0, 0.1, -0.5], [1, 1, 1], [0, 0, 0], 0.6), ...[-1, 1].map((s) => part(hose([[s * 0.1, 0.4, -0.6], [s * 0.16, 0.6, -0.7], [s * 0.26, 0.68, -0.82]], 0.025, 8), '#4a2b26')), ...[-1, 1].map((s) => part(ball(0.06, 10), '#4a2b26', [s * 0.26, 0.69, -0.83])), part(turned([[0, 0.2], [0.07, 0]], 10), '#4a2b26', [0, 0, 0.5], [1, 1, 1], [Math.PI / 2, 0, 0])]));
  g.add(drawn([...[-1, 1].map((s) => part(ball(0.062, 12), '#2a1a1e', [s * 0.14, 0.14, -0.83], [0.9, 1.4, 0.5])), ...[-1, 1].map((s) => part(ball(0.02, 8), '#ffffff', [s * 0.14 + 0.02, 0.18, -0.865], [1, 1, 0.5], [0, 0, 0], 1)), ...[-1, 1].map((s) => part(ball(0.06, 10), '#ff9a7a', [s * 0.25, 0.02, -0.765], [1, 0.6, 0.4])), part(hose([[-0.06, 0.0, -0.845], [0, -0.03, -0.855], [0.06, 0.0, -0.845]], 0.014, 8), '#8f3a2c')], { line: false }));
  const wings = [-1, 1].map((s) => { const w = new Group(); w.add(drawn([part(ball(0.34, 18), '#eaf6ff', [s * 0.36, 0.1, 0.02], [1.15, 0.1, 0.72], [0, 0, 0], 0.55)])); w.position.set(s * 0.1, 0.36, -0.02); g.add(w); return w; });
  return { g, beat: (a: number) => wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.35 + 0.55 * Math.sin(a)))) };
};
const hifiveplus = (): Film => {
  const own = { value: 0.62 };
  const board = new Group();
  const p = picture(760, 460);
  board.add(drawn([part(block(4.9, 3.1, 0.24, 0.12), '#b9743f'), part(block(4.62, 2.82, 0.26, 0.1), '#e7a964', [0, 0, 0.02]), ...[-1.7, 1.7].map((x) => part(rod(0.11, 0.13, 2.2, 10), '#8a5230', [x, -2.4, -0.1]))]));
  const f = face(p, 4.4, 2.663, own); f.position.z = 0.156; board.add(f);
  const token = new Group();
  const k = picture(200, 200);
  token.add(drawn([part(rod(0.46, 0.46, 0.14, 30), '#e8662f', [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0], 0.5)]));
  const kf = face(k, 0.86, 0.86, { value: 0.8 }); kf.position.z = 0.076; token.add(kf);
  { const { g } = k; g.clearRect(0, 0, 200, 200); g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(100, 100, 92, 0, TAU); g.fill(); g.fillStyle = '#a8391a'; g.font = '700 150px Arima'; g.textAlign = 'center'; g.fillText('3', 100, 152); k.t.needsUpdate = true; }
  const main = bee(); const [left, right] = [bee(), bee()];
  const star = (color: string) => { const sh = new Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.1 : 0.23; return new Vector2(Math.sin((i / 10) * TAU) * r, Math.cos((i / 10) * TAU) * r); })); return drawn([part(solid(new ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false })), color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0.8)]); };
  const stars = Array.from({ length: 8 }, (_, i) => { const s = star(['#ffd34d', '#ff8d5c', '#ff9db0', '#fff0b0'][i % 4]); stage.add(s); return s; });
  stage.add(board, token, main.g, left.g, right.g);
  const pad = (x: number, z: number, r: number) => { const g = drawn([part(rod(r, r * 0.9, 0.06, 26), '#4f9a62', [x, 0.06, z]), part(rod(r * 0.94, r * 0.94, 0.02, 26), '#7cbf6c', [x, 0.1, z])]); stage.add(g); };
  pad(-1.6, -5.4, 1.1); pad(1.9, -5.0, 1.3); pad(0.3, -4.2, 0.7);
  const slot = [3.62 / 4.4, 0.5]; /* where the number goes, on the board */
  const write = (done: number) => {
    const { g, w, h } = p; g.fillStyle = '#fff4d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6dfae'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 197) % w, (i * 131) % h, 5 + (i % 4) * 3, 0, TAU); g.fill(); }
    g.fillStyle = '#4b2d63'; g.font = '700 210px Arima'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (const [t, x] of [['2', 92], ['+', 220], ['1', 338], ['=', 462]] as const) g.fillText(t, x, 300);
    const [cx, cy] = [w * slot[0], h * slot[1]]; g.lineWidth = 12; g.strokeStyle = done > 0.5 ? '#3f9d5a' : '#c79a58'; g.fillStyle = done > 0.5 ? '#cdeeb4' : '#ffe9bd'; g.setLineDash(done > 0.5 ? [] : [26, 20]); g.beginPath(); g.arc(cx, cy, 92, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]);
    /* the sum in small pictures: honey pots */
    const pot = (x: number, c: string) => { g.fillStyle = c; round(g, x - 20, 372, 40, 44, 12); g.fill(); g.fillStyle = '#8a4f2e'; round(g, x - 22, 362, 44, 13, 5); g.fill(); }; pot(68, '#ffb52e'); pot(118, '#ffb52e'); pot(338, '#ffb52e'); if (done > 0.5) [cx - 48, cx, cx + 48].forEach((x) => pot(x, '#ff9a3d'));
    p.t.needsUpdate = true;
  };
  return {
    s: REACH * 0.955, seconds: 5, ripe: 5, eye: [1.4, 3.2, 11.4], look: [0.3, 2.3, -8], fov: 42, boat: true,
    frame(t, sec) {
      const b = (n: number, a: number) => Math.sin(t * TAU + n) * a;
      board.position.set(0.35, 3.55 + b(0, 0.05), -6.4); board.rotation.set(-0.06, -0.06 + b(1, 0.015), b(0.5, 0.012)); board.updateMatrixWorld(true);
      const landed = S(0.4, 0.46, t) * (1 - S(0.955, 0.99, t)); write(landed);
      const home = board.localToWorld(new Vector3((slot[0] - 0.5) * 4.4, 0, 0.25)).sub(stage.position); stage.worldToLocal(home.add(stage.position));
      /* she comes from the right, puts the number down and flies a loop of joy */
      const a = S(0.02, 0.4, t); const away = S(0.46, 0.95, t);
      const come = new Vector3(3.9 - a * (3.9 - home.x), 7.2 - a * (7.2 - home.y) + Math.sin(a * Math.PI) * -0.5, home.z + 0.35 + (1 - a) * 1.4);
      token.visible = t > 0.02 && t < 0.965; token.position.copy(t < 0.43 ? come : home); token.position.y += t < 0.43 ? Math.sin(t * 60) * 0.02 : Math.sin(Math.min(1, (t - 0.43) / 0.08) * Math.PI) * 0.1; token.rotation.copy(board.rotation); token.scale.setScalar(1 + 0.18 * Math.sin(S(0.43, 0.52, t) * Math.PI));
      const swirl = away * TAU * 1.05; main.g.position.copy(come).add(new Vector3(0, 0.95, 0.1)); if (t > 0.43) main.g.position.set(home.x + Math.sin(swirl) * 1.5 + away * 1.9, home.y + 0.95 + (1 - Math.cos(swirl)) * 0.75 + away * 2.4, home.z + 0.45 + away); main.g.rotation.set(0.15, t < 0.43 ? 0.9 * (1 - a) + Math.PI - 0.5 : Math.PI + 0.5 * Math.cos(swirl), Math.sin(sec * 3) * 0.08); main.g.scale.setScalar(1.12);
      left.g.position.set(-1.9 + b(0.4, 0.22), 1.75 + b(1.9, 0.24), -3.4); left.g.rotation.set(0.1, Math.PI + 0.55 + b(1, 0.2), b(2, 0.1)); left.g.scale.setScalar(0.72);
      right.g.position.set(-1.35 + b(2.4, 0.3), 6.15 + b(3.7, 0.22), -5.2); right.g.rotation.set(0.1, Math.PI - 0.4 + b(3, 0.2), b(4, 0.12)); right.g.scale.setScalar(0.62);
      [main, left, right].forEach((x, i) => x.beat(sec * 38 + i * 2));
      const pop = S(0.44, 0.7, t); stars.forEach((s, i) => { const r = 0.7 + 1.5 * pop; const an = (i / stars.length) * TAU + 0.3; s.visible = t > 0.44 && t < 0.72; s.position.set(home.x + Math.cos(an) * r, home.y + Math.sin(an) * r + 0.1, home.z + 0.3); s.scale.setScalar(Math.max(0.01, Math.sin(pop * Math.PI)) * 0.9); s.rotation.z = pop * 3 + i; });
      stage.updateMatrixWorld(true);
    },
  };
};

/* ---------- 4. modules, assets and scripts become one playable build ---------- */
const tnt = (): Film => {
  const glow = { value: 0.2 };
  const icons = [
    (g: CanvasRenderingContext2D) => { g.beginPath(); g.moveTo(88, 190); g.lineTo(88, 72); g.lineTo(186, 50); g.lineTo(186, 168); g.stroke(); for (const [x, y] of [[64, 192], [162, 170]]) { g.beginPath(); g.ellipse(x, y, 27, 21, -0.3, 0, TAU); g.fill(); } },
    (g: CanvasRenderingContext2D) => { g.beginPath(); g.moveTo(84, 66); g.lineTo(32, 128); g.lineTo(84, 190); g.moveTo(172, 66); g.lineTo(224, 128); g.lineTo(172, 190); g.moveTo(146, 52); g.lineTo(110, 204); g.stroke(); },
    (g: CanvasRenderingContext2D) => { round(g, 34, 50, 188, 156, 16); g.stroke(); g.beginPath(); g.moveTo(34, 96); g.lineTo(222, 96); g.stroke(); round(g, 66, 124, 124, 48, 22); g.fill(); g.beginPath(); g.arc(62, 73, 9, 0, TAU); g.fill(); g.beginPath(); g.arc(92, 73, 9, 0, TAU); g.fill(); },
    (g: CanvasRenderingContext2D) => { g.beginPath(); g.moveTo(24, 200); g.lineTo(96, 84); g.lineTo(140, 154); g.lineTo(166, 120); g.lineTo(232, 200); g.closePath(); g.fill(); g.beginPath(); g.moveTo(96, 84); g.lineTo(96, 36); g.stroke(); g.beginPath(); g.moveTo(96, 36); g.lineTo(150, 54); g.lineTo(96, 72); g.fill(); },
  ];
  const colors = [['#d9553c', '#ffe6c2'], ['#3f6fb5', '#e8f2ff'], ['#e0a02f', '#fff6d9'], ['#3d9a6d', '#eaffdc']];
  const side = 1.72;
  const cubes = icons.map((draw, i) => {
    const c = new Group(); const p = picture(256, 256); const { g } = p; g.fillStyle = colors[i][0]; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = colors[i][1]; g.lineWidth = 19; g.lineCap = g.lineJoin = 'round'; draw(g); g.lineWidth = 8; g.globalAlpha = 0.4; round(g, 8, 8, 240, 240, 20); g.stroke(); p.t.needsUpdate = true;
    c.add(drawn([part(block(side, side, side, 0.12), colors[i][0]), ...[-1, 1].map((s) => part(rod(0.2, 0.2, 0.12, 14), colors[i][0], [s * 0.4, side / 2 + 0.05, 0]))])); const f = face(p, side * 0.88, side * 0.88, glow); f.position.z = side / 2 + 0.008; c.add(f); stage.add(c); return c;
  });
  const boat = raft(4.6, 8); stage.add(boat);
  /* the lamp that shows: it runs */
  const play = new Group(); const pp = picture(300, 300); { const { g } = pp; g.clearRect(0, 0, 300, 300); g.fillStyle = '#fff2c9'; g.beginPath(); g.arc(150, 150, 142, 0, TAU); g.fill(); g.lineWidth = 14; g.strokeStyle = '#e0863a'; g.stroke(); g.fillStyle = '#c9481f'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#c9481f'; g.beginPath(); g.moveTo(118, 88); g.lineTo(118, 212); g.lineTo(216, 150); g.closePath(); g.fill(); g.stroke(); pp.t.needsUpdate = true; }
  const pf = face(pp, 1.7, 1.7, { value: 1 }); play.add(drawn([part(rod(0.86, 0.86, 0.16, 36), '#a34a24', [0, 0, -0.09], [1, 1, 1], [Math.PI / 2, 0, 0])]), pf); stage.add(play);
  const homes: V3[] = [[-side / 2, side * 1.5 + 0.32, 0], [side / 2, side * 1.5 + 0.32, 0], [-side / 2, side / 2 + 0.3, 0], [side / 2, side / 2 + 0.3, 0]];
  const from: V3[] = [[-2.1, 7.4, 0.6], [2.7, 6.6, -0.6], [-2.0, 3.0, 2.2], [2.5, 2.9, 1.8]];
  const start = [0.24, 0.32, 0.06, 0.14];
  return {
    s: REACH * 0.655, seconds: 5, ripe: 5, eye: [1.5, 3.0, 11.4], look: [0.3, 2.3, -8], fov: 42, boat: true,
    frame(t, sec) {
      const b = (n: number, a: number) => Math.sin(t * TAU + n) * a; const [x0, z0] = [0.5, -6.6]; const lift = b(0, 0.05);
      boat.position.set(x0, lift, z0); const run = S(0.56, 0.62, t) * (1 - S(0.9, 0.96, t)); glow.value = 0.2 + run * 0.7;
      cubes.forEach((c, i) => { const a = S(start[i], start[i] + 0.2, t); const out = S(0.93, 1, t); const k = a * (1 - out); const h = homes[i]; const f = from[i]; const arc = Math.sin(k * Math.PI) * 0.9; const drop = Math.max(0, 1 - Math.abs(t - start[i] - 0.2) / 0.03) * 0.08; c.position.set(x0 + f[0] + (h[0] - f[0]) * k, lift + f[1] + (h[1] - f[1]) * k + arc + (1 - k) * Math.sin(sec * 1.6 + i * 1.7) * 0.12 - drop, z0 + f[2] + (h[2] - f[2]) * k); c.rotation.set((1 - k) * (0.4 - i * 0.2), (1 - k) * (0.7 - i * 0.45), (1 - k) * (i % 2 ? -0.45 : 0.4)); });
      const s = S(0.57, 0.66, t) * (1 - S(0.9, 0.95, t)); play.visible = s > 0.02; play.scale.setScalar(Math.max(0.02, s * (1 + 0.14 * Math.sin(Math.min(1, (t - 0.57) / 0.12) * Math.PI)))); play.position.set(x0, side + 0.32 + lift, z0 + side / 2 + 0.24);
      stage.updateMatrixWorld(true); if (run > 0.01) { lamp(2, play, [0, 0, 1.6], 1.9 * run); lamp(3, play, [0, -1.8, 1.4], 1.3 * run); }
    },
  };
};

/* ---------- 5. a puzzle of stone puts the moon together ---------- */
const startup = (): Film => {
  const N = 3; const cell = 1.42;
  const art = document.createElement('canvas'); art.width = art.height = 720; const a = art.getContext('2d')!;
  { const sky = a.createLinearGradient(0, 0, 0, 720); sky.addColorStop(0, '#2b3f86'); sky.addColorStop(0.62, '#7a7fc0'); sky.addColorStop(1, '#e2a6a0'); a.fillStyle = sky; a.fillRect(0, 0, 720, 720); a.fillStyle = '#ffe9b4'; a.beginPath(); a.arc(390, 270, 178, 0, TAU); a.fill(); a.fillStyle = '#f3cf8d'; for (const [x, y, r] of [[330, 210, 40], [440, 190, 26], [460, 320, 46], [360, 350, 24]]) { a.beginPath(); a.arc(x, y, r, 0, TAU); a.fill(); } a.fillStyle = '#26315f'; for (const [x, w, y] of [[-40, 220, 190], [560, 240, 120], [130, 120, 420], [470, 110, 440]]) { a.beginPath(); a.moveTo(x, 600); a.quadraticCurveTo(x + w * 0.08, y, x + w * 0.4, y); a.quadraticCurveTo(x + w * 0.9, y + 20, x + w, 600); a.fill(); } a.fillStyle = '#3f62a6'; a.fillRect(0, 560, 720, 160); a.fillStyle = '#ffd98c'; for (const [x, y, w] of [[330, 590, 130], [300, 620, 190], [350, 650, 90], [280, 684, 220]]) a.fillRect(x, y, w, 11); a.fillStyle = '#5b2d22'; a.beginPath(); a.moveTo(120, 610); a.quadraticCurveTo(210, 690, 300, 610); a.closePath(); a.fill(); a.fillStyle = '#ecca8c'; a.beginPath(); a.moveTo(168, 562); a.lineTo(212, 520); a.lineTo(256, 562); a.closePath(); a.fill(); }
  /* the empty place walks; played backwards from the finished picture */
  const walk = [5, 2, 1, 4, 3, 6, 7, 8];
  let order = Array.from({ length: 9 }, (_, i) => i); const states = [order.slice()]; let hole = 8;
  for (const next of walk) { const o = states[states.length - 1].slice(); o[hole] = o[next]; o[next] = 8; hole = next; states.push(o); }
  states.reverse(); order = states[0];
  const frameG = new Group(); frameG.add(drawn([part(block(cell * 3 + 0.62, cell * 3 + 0.62, 0.5, 0.16), '#5d6b93', [0, 0, -0.22]), part(block(cell * 3 + 0.08, cell * 3 + 0.08, 0.1, 0.04), '#27325c', [0, 0, 0.04]), part(block(cell * 3 + 1.1, 2.4, 0.62, 0.2), '#56648c', [0, -3.1, -0.26])])); stage.add(frameG);
  const lit = { value: 0.45 };
  const tiles = Array.from({ length: 9 }, (_, i) => { const p = picture(240, 240); p.g.drawImage(art, (i % 3) * 240, Math.floor(i / 3) * 240, 240, 240, 0, 0, 240, 240); p.g.strokeStyle = 'rgba(255,246,227,.35)'; p.g.lineWidth = 10; p.g.strokeRect(6, 6, 228, 228); p.t.needsUpdate = true; const g = new Group(); g.add(drawn([part(block(cell - 0.05, cell - 0.05, 0.22, 0.05), '#8794ba', [0, 0, 0.12])])); const f = face(p, cell - 0.13, cell - 0.13, lit); f.position.z = 0.236; g.add(f); frameG.add(g); return g; });
  const spot = (c: number) => [((c % N) - 1) * cell, (1 - Math.floor(c / N)) * cell];
  return {
    s: REACH * 0.3, seconds: 5, ripe: 5, eye: [1.5, 3.0, 11.4], look: [0.3, 2.3, -8], fov: 42, boat: true,
    frame(t) {
      const b = (n: number, k: number) => Math.sin(t * TAU + n) * k; frameG.position.set(0.45, 3.45 + b(0, 0.05), -6.3); frameG.rotation.set(-0.07, -0.05 + b(1, 0.015), b(0.4, 0.012));
      const steps = states.length - 1; const at = Math.max(0, Math.min(steps - 0.0001, ((t - 0.05) / 0.6) * steps)); const i = Math.floor(at); const k = S(0.12, 0.8, at - i); const [now, then] = [states[i], states[i + 1]];
      tiles.forEach((tile, id) => { const [x0, y0] = spot(now.indexOf(id)); const [x1, y1] = spot(then.indexOf(id)); const last = id === 8; const show = last ? S(0.67, 0.73, t) : 1; tile.visible = show > 0.01; tile.position.set(last ? spot(8)[0] : x0 + (x1 - x0) * k, last ? spot(8)[1] : y0 + (y1 - y0) * k, last ? (1 - show) * 1.6 : 0); tile.scale.setScalar(last ? 0.6 + 0.4 * show : 1); });
      const done = S(0.72, 0.8, t) * (1 - S(0.94, 0.99, t)); lit.value = 0.45 + done * 0.55; stage.updateMatrixWorld(true); if (done > 0.01) lamp(2, frameG, [0.2, 0.6, 1.8], 1.5 * done);
    },
  };
};

/* only the bay: `?film=view&at=0.385&eye=1,3,11&look=0,3,-8&fov=30&boat=1` */
const view = (): Film => { const v = (k: string, d: V3) => (q.has(k) ? (q.get(k)!.split(',').map(Number) as V3) : d); return { s: REACH * Number(q.get('at') ?? 0), seconds: 5, ripe: Number(q.get('ripe') ?? 5), eye: v('eye', [2.7, 2.75, 11]), look: v('look', [3.4, 3.6, -16]), fov: Number(q.get('fov') ?? 40), boat: q.get('boat') !== '0', frame: () => undefined }; };
const films: Record<string, () => Film> = { freelance, hifiveplus, tnt, startup, view };
try {
  await Promise.all(['700 100px Arima'].map((f) => document.fonts.load(f, '0123456789+=')));
  const stops = Object.values(content.en.bay.stops);
  const bay = await createBay(document.getElementById('s')!, { still: true, carvings: stops.map(([title, line]) => ({ icon: 'about', title, line, font: 'Arima' })) });
  craft = bay.craft;
  void craft;
  bay.parts.world.add(stage);
  const f = films[film]();
  bay.parts.slabs.forEach((s) => (s.group.scale.setScalar(0.0001)));
  bay.parts.world.children.forEach((c) => { if (c === bay.craft.group) c.scale.setScalar(f.boat === false ? 0.0001 : 1.3); });
  bay.put(f.s);
  bay.resize();
  bay.advance(f.ripe);
  const FPS = 24;
  const frames = f.seconds * FPS;
  /** paint picture `n`; time only runs forwards */
  let sec = 0;
  const shoot = (n: number, dt = 1 / FPS) => {
    const t = (n % frames) / frames;
    sec += dt;
    bay.shoot(dt, (c, { p, dir, right }) => {
      stage.position.copy(p); stage.rotation.y = Math.atan2(-dir.x, -dir.z); stage.updateMatrixWorld(true);
      f.frame(t, t * f.seconds);
      const put = (v: V3) => new Vector3(0, v[1], 0).add(p).addScaledVector(right, v[0]).addScaledVector(dir, -v[2]);
      c.position.copy(put(f.eye)); c.lookAt(put(f.look)); c.fov = f.fov;
      /* `moon=-6,2`: look at the moon, so many degrees beside and above it */
      if (q.has('moon')) { const [ax, ay] = q.get('moon')!.split(',').map((x) => (Number(x) * Math.PI) / 180); const m = air.uMoon.value; const yaw = Math.atan2(m.x, -m.z) + ax; const up = Math.asin(m.y) + ay; c.lookAt(c.position.clone().add(new Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), -Math.cos(yaw) * Math.cos(up)).multiplyScalar(100))); }
    });
  };
  Object.assign(window, { bay, shoot, frames, __ready: true });
  const n = Number(q.get('n') ?? 0);
  shoot(n);
  (window as unknown as { __info: unknown }).__info = { film, frames, n };
} catch (e) { document.title = 'ERR ' + (e as Error).message; console.error(e); }
