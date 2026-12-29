import { BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NormalBlending, RawShaderMaterial, Vector4 } from 'three';
import { air, glsl } from '../bay/light';
import { dark, GLASS, glassAt } from './paint';

/* What the monitor shows: a game editor with his picture in the scene, dead green light, and at the end two typed signs. */

export type Words = {
  title: string; menu: string[]; tabs: { tree: string; scene: string; game: string; look: string; log: string; files: string };
  tree: string[]; role: string; place: string; script: string; rows: [string, string][]; friendly: string;
  loading: string; gone: string;
  /** what the console says: before Enter, after it, when he is gone, when he is back */
  ready: string; running: string; lost: string; fixed: string;
};
export type Desk = {
  /** 0 to 1: the editor starts; 0 to 1: his picture is opened */
  boot: number; open: number;
  hot: boolean; play: boolean;
  /** how much nearer his picture is */
  near: number;
  /** is he in the scene? */
  here: boolean;
  fps: number;
  log: 'ready' | 'running' | 'lost' | 'fixed';
  /** typed on the green glass; null: the editor is shown */
  sign: string | null;
};
export const GREEN = '#19c85a';
const [W, H] = [1280, 960];
const UI = '"Be Vietnam Pro", system-ui, sans-serif';
const C = { back: '#221d2f', panel: '#322c43', bar: '#2a2539', tab: '#463e5e', line: '#1a1625', text: '#f2edf9', soft: '#b9b0cd', pick: '#4a6cb8', hot: '#ff9f4a', green: '#7ddc8c', red: '#ff7a6b', gold: '#ffc766' };

export const createEditor = (photo: HTMLImageElement, t: Words, small: boolean) => {
  const canvas = document.createElement('canvas');
  const k = small ? 0.75 : 1;
  [canvas.width, canvas.height] = [W * k, H * k];
  const c = canvas.getContext('2d', { alpha: false })!;
  c.scale(k, k);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  const box = (x: number, y: number, w: number, h: number, fill: string, r = 0) => { c.fillStyle = fill; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  const say = (s: string, x: number, y: number, size = 33, color = C.text, weight = 500, align: CanvasTextAlign = 'left', most?: number) => { c.font = `${weight} ${size}px ${UI}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y, most); };
  const tab = (s: string, x: number, y: number, on = true) => { c.font = `600 29px ${UI}`; const w = c.measureText(s).width + 32; box(x, y, w, 46, on ? C.panel : C.bar, 6); if (on) box(x, y, w, 5, C.hot, 2); say(s, x + 16, y + 25, 29, on ? C.text : C.soft, 600); return x + w + 4; };
  const field = (x: number, y: number, w: number, s: string, color = C.text) => { box(x, y - 24, w, 48, '#241f33', 7); say(s, x + 13, y + 1, 30, color, 500, 'left', w - 20); };
  const arrow = (x0: number, y0: number, x1: number, y1: number, color: string) => { c.strokeStyle = c.fillStyle = color; c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.moveTo(x1 + Math.cos(a) * 26, y1 + Math.sin(a) * 26); for (const s of [-1, 1]) c.lineTo(x1 + Math.cos(a + s * 2.3) * 14, y1 + Math.sin(a + s * 2.3) * 14); c.fill(); };

  const [TOP, END] = [176, 716];
  const [SX, SY, SW, SH] = [286, TOP, 616, END - TOP];
  const scene = (d: Desk) => {
    c.save();
    c.beginPath(); c.rect(SX, SY, SW, SH); c.clip();
    const sky = c.createLinearGradient(0, SY, 0, SY + SH);
    sky.addColorStop(0, '#5a58a8'); sky.addColorStop(0.62, '#a58fd0'); sky.addColorStop(0.63, '#4b4584'); sky.addColorStop(1, '#2f2a59');
    c.fillStyle = sky; c.fillRect(SX, SY, SW, SH);
    /* the floor grid of every editor */
    const [vx, vy] = [SX + SW / 2, SY + SH * 0.63];
    c.strokeStyle = 'rgb(214 204 255 / .28)'; c.lineWidth = 2;
    c.beginPath();
    for (let i = -14; i <= 14; i++) { c.moveTo(vx + i * 18, vy); c.lineTo(vx + i * 150, SY + SH + 40); }
    for (let i = 1; i < 9; i++) { const y = vy + SH * 0.42 * (i / 8) ** 2.1; c.moveTo(SX, y); c.lineTo(SX + SW, y); }
    c.stroke();
    if (d.open > 0 && d.here) {
      const e = 1 - (1 - Math.min(1, d.open)) ** 3;
      const [px, py] = [SX + SW / 2, SY + SH - 14];
      c.save();
      c.globalAlpha = Math.min(1, d.open * 3);
      const z = (0.86 + 0.14 * e) * d.near;
      c.translate(px, py - SH * 0.42 * (d.near - 1)); c.scale(z, z); c.translate(-px, -py + SH * 0.42 * (d.near - 1) * 1.6);
      c.fillStyle = '#ffeccb'; c.beginPath(); c.arc(px, SY + 244, 206, 0, 7); c.fill();
      c.fillStyle = 'rgb(243 205 160 / .55)'; for (const [x, y, r] of [[-120, 40, 34], [128, -46, 26], [96, 96, 20], [-60, -150, 18]]) { c.beginPath(); c.arc(px + x, SY + 244 + y, r, 0, 7); c.fill(); }
      const h = 522; const w = (h * photo.naturalWidth) / photo.naturalHeight;
      c.drawImage(photo, px - w / 2, SY + SH - h + 4, w, h);
      c.restore();
      if (d.open >= 1 && !d.play) {
        /* he is selected: a box with handles, and the three arrows */
        const [x0, y0, x1, y1] = [px - 226, SY + 22, px + 226, SY + SH - 10];
        c.strokeStyle = C.hot; c.lineWidth = 4; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
        for (const x of [x0, (x0 + x1) / 2, x1]) for (const y of [y0, (y0 + y1) / 2, y1]) if (x !== (x0 + x1) / 2 || y !== (y0 + y1) / 2) box(x - 8, y - 8, 16, 16, '#fff', 3);
        const [gx, gy] = [px + 146, SY + SH - 92];
        arrow(gx, gy, gx + 100, gy + 6, '#ff6a5e'); arrow(gx, gy, gx, gy - 104, '#8de36a'); arrow(gx, gy, gx - 60, gy + 42, '#6aa8ff'); box(gx - 10, gy - 10, 20, 20, '#fff', 4);
      }
    }
    if (d.play || d.fps < 60) { const slow = d.fps < 30; box(SX + 16, SY + 16, 156, 54, 'rgb(20 16 32 / .72)', 9); say(`${d.fps} FPS`, SX + 32, SY + 44, 35, slow ? C.red : C.green, 700); }
    else { const [ax, ay] = [SX + SW - 62, SY + 66]; arrow(ax, ay, ax + 24, ay + 5, '#ff6a5e'); arrow(ax, ay, ax, ay - 26, '#8de36a'); arrow(ax, ay, ax - 15, ay + 12, '#6aa8ff'); }
    c.restore();
    if (d.play) { c.strokeStyle = C.hot; c.lineWidth = 7; c.strokeRect(SX + 3, SY + 3, SW - 6, SH - 6); }
  };
  let shown = '';
  const paint = (d: Desk) => {
    const key = [Math.round(d.boot * 40), Math.round(d.open * 14), d.play, d.near, d.here, d.fps, d.log, d.hot, d.sign ?? 'none'].join();
    if (key === shown) return;
    shown = key;
    c.globalAlpha = 1;
    texture.needsUpdate = true;
    if (d.sign !== null) {
      box(0, 0, W, H, GREEN);
      say(d.sign, 330, 470, 520, '#043a1c', 700);
      return;
    }
    if (d.boot < 1) {
      box(0, 0, W, H, '#191524');
      if (d.boot > 0.12) {
        /* the start picture: a boat, a line that fills */
        box(270, 220, 740, 480, '#2b2540', 24); box(270, 220, 740, 12, C.hot, 5);
        c.fillStyle = C.gold; c.beginPath(); c.moveTo(536, 428); c.quadraticCurveTo(640, 508, 744, 428); c.closePath(); c.fill(); c.beginPath(); c.moveTo(574, 406); c.lineTo(640, 338); c.lineTo(706, 406); c.closePath(); c.fill();
        say(t.loading, 640, 560, 44, C.text, 600, 'center', 680);
        box(360, 616, 560, 20, '#171322', 10); box(360, 616, Math.max(20, 560 * Math.min(1, (d.boot - 0.12) / 0.8)), 20, C.gold, 10);
      }
      return;
    }
    box(0, 0, W, H, C.back);
    /* menu and tools */
    box(0, 0, W, 58, '#1c1828'); say(t.title, 20, 30, 33, C.gold, 700); c.font = `700 33px ${UI}`; let x = 56 + c.measureText(t.title).width;
    for (const m of t.menu) { say(m, x, 30, 30, C.soft); x += c.measureText(m).width + 30; }
    ['#8b82a6', '#8b82a6', C.red].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(W - 96 + i * 34, 30, 9, 0, 7); c.fill(); });
    box(0, 58, W, 66, C.bar);
    [0, 1, 2, 3].forEach((i) => { box(12 + i * 56, 66, 50, 50, i === 1 ? C.pick : C.tab, 8); c.strokeStyle = C.text; c.lineWidth = 5; c.beginPath(); const [a, b] = [37 + i * 56, 91]; if (i === 0) c.arc(a, b, 10, 0, 7); else if (i === 1) { c.moveTo(a - 14, b); c.lineTo(a + 14, b); c.moveTo(a, b - 14); c.lineTo(a, b + 14); } else if (i === 2) c.arc(a, b, 13, 0.6, 5.4); else c.rect(a - 11, b - 11, 22, 22); c.stroke(); });
    [0, 1, 2].forEach((i) => { box(492 + i * 74, 66, 68, 50, d.play && i === 0 ? C.hot : C.tab, 8); c.fillStyle = d.play && i === 0 ? '#2a1a10' : C.text; c.beginPath(); const [a, b] = [526 + i * 74, 91]; if (i === 0) { c.moveTo(a - 11, b - 15); c.lineTo(a + 16, b); c.lineTo(a - 11, b + 15); } else if (i === 1) { c.rect(a - 12, b - 13, 8, 26); c.rect(a + 4, b - 13, 8, 26); } else { c.moveTo(a - 13, b - 13); c.lineTo(a + 6, b); c.lineTo(a - 13, b + 13); c.rect(a + 8, b - 13, 6, 26); } c.fill(); });
    /* tree */
    box(0, TOP, 278, END - TOP, C.panel); tab(t.tabs.tree, 4, 130);
    t.tree.forEach((s, i) => { const y = TOP + 36 + i * 56; const me = i === 2; if (me) box(0, y - 27, 278, 54, d.here ? C.pick : '#5a4152'); say(s, i === 0 ? 14 : 34, y, 32, me ? (d.here ? '#fff' : '#d8b9c4') : i > 2 ? '#a8c4ff' : C.text, me ? 700 : 500, 'left', 238); });
    /* scene */
    tab(t.tabs.game, tab(t.tabs.scene, SX + 4, 130), 130, false); scene(d);
    /* inspector */
    const ix = 910; box(ix, TOP, W - ix, END - TOP, C.panel); tab(t.tabs.look, ix + 4, 130);
    box(ix + 14, TOP + 18, 36, 36, C.pick, 7); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(ix + 21, TOP + 36); c.lineTo(ix + 30, TOP + 46); c.lineTo(ix + 43, TOP + 27); c.stroke();
    say(d.here ? 'Trần Đăng Tín' : t.gone, ix + 62, TOP + 37, 40, d.here ? '#fff' : C.red, 700, 'left', 296);
    say(t.role, ix + 16, TOP + 88, 32, C.gold, 600, 'left', 340);
    box(ix, TOP + 118, W - ix, 3, C.line); say(t.place, ix + 16, TOP + 148, 31, C.soft, 600);
    ['X 0', 'Y 0', d.play ? 'Z −3' : 'Z 0'].forEach((s, i) => field(ix + 16 + i * 116, TOP + 198, 108, s, d.play && i === 2 ? C.red : C.text));
    box(ix, TOP + 238, W - ix, 3, C.line); say(t.script, ix + 16, TOP + 270, 31, C.soft, 600, 'left', 340);
    t.rows.forEach(([a, b], i) => { const y = TOP + 326 + i * 58; say(a, ix + 16, y, 30, C.soft, 500, 'left', 118); field(ix + 138, y, 218, b); });
    const fy = TOP + 326 + t.rows.length * 58;
    say(t.friendly, ix + 16, fy, 30, C.soft, 500, 'left', 270); box(ix + 312, fy - 22, 44, 44, '#241f33', 7); if (d.log !== 'lost') { c.strokeStyle = C.green; c.lineWidth = 7; c.beginPath(); c.moveTo(ix + 321, fy); c.lineTo(ix + 331, fy + 12); c.lineTo(ix + 348, fy - 13); c.stroke(); }
    /* console */
    box(0, 776, W, H - 776, C.panel); tab(t.tabs.files, tab(t.tabs.log, 4, 730), 730, false);
    const lines = { ready: [t.ready], running: [t.ready, t.running], lost: [t.running, t.lost], fixed: [t.lost, t.fixed] }[d.log];
    const list = small ? lines.slice(-1) : lines;
    list.forEach((s, i) => { const [y, size] = small ? [866, 66] : [822 + i * 84, 45]; const bad = s === t.lost; if (i % 2 === 0) box(0, y - 42, W, 84, '#383149'); box(20, y - 15, 30, 30, bad ? C.red : s === t.running ? C.gold : C.green, 15); say(s, 70, y, size, bad ? '#ffb3a8' : C.text, 600, 'left', W - 90); });
    /* the pointer */
    if (d.hot) { const e = 1 - (1 - Math.min(1, d.open * 1.4)) ** 2; const [a, b] = d.open > 0 ? [176, 306] : [470 - 294 * e, 560 - 254 * e]; c.save(); c.translate(a, b); c.scale(1.35, 1.35); c.fillStyle = '#fff'; c.strokeStyle = '#1a1625'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 40); c.lineTo(10, 31); c.lineTo(18, 48); c.lineTo(26, 44); c.lineTo(18, 28); c.lineTo(31, 27); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  };
  return { texture, paint, canvas };
};

/** the glass: a sheet that bulges towards the visitor */
const sheet = (lift = 0) => {
  const [nx, ny] = [28, 22];
  const p: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [u, v] = [i / nx, j / ny]; const [x, y] = [(u - 0.5) * GLASS.w, GLASS.y + (v - 0.5) * GLASS.h]; p.push(x, y, glassAt(x, y) + lift); uv.push(u, v); if (i < nx && j < ny) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
};
const V = `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; in vec2 uv; out vec2 vU; out vec3 vP; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** waves in the glass where something goes through it: x, y (metres from the middle), age, strength */
export const PUSH = 5;
export const createScreen = (editor: ReturnType<typeof createEditor>) => {
  const u = {
    uUI: { value: editor.texture },
    /** 0 off, 1 on: the tube warms up as a line that opens */
    uPower: { value: 0 },
    /** 0 the editor, 1 dead green */
    uGreen: { value: 0 },
    /** how bright the whole picture is */
    uBright: { value: 1 },
    uSnow: { value: 0 },
    uSplit: { value: 0 },
    /** the picture runs away upwards */
    uRoll: { value: 0 },
    uPush: { value: Array.from({ length: PUSH }, () => new Vector4(0, 0, 9, 0)) },
  };
  const uniforms = { ...air, ...dark, ...u };
  const waves = /* glsl */ `uniform vec4 uPush[${PUSH}]; vec2 waves(vec2 m, out float crest) { vec2 s = vec2(0.); crest = 0.; for (int i = 0; i < ${PUSH}; i++) { vec4 w = uPush[i]; if (w.w < .01 || w.z > 2.5) continue; vec2 e = m - w.xy; float l = length(e), on = w.w * exp(-w.z * 1.5), k = sin(l * 62. - w.z * 17.) * exp(-abs(l - w.z * .27) * 11.) * on; s += e / (l + .01) * k * .020; crest += max(k, 0.); } return s; }`;
  const mesh = new Mesh(
    sheet(-0.004),
    new RawShaderMaterial({
      glslVersion: GLSL3, uniforms, depthWrite: false, vertexShader: V,
      fragmentShader: `${glsl}${waves}\nuniform sampler2D uUI; uniform float uPower, uGreen, uBright, uSnow, uSplit, uRoll, uFault; uniform vec4 uNight; in vec2 vU; in vec3 vP; out vec4 O;
void main() { vec2 q = vU, m = (vU - .5) * vec2(${GLASS.w}, ${GLASS.h}); float t = uTime, crest; vec2 e = (vU - .5) * 2.; vec2 corner = max(abs(m) - vec2(${GLASS.w / 2 - GLASS.round}, ${GLASS.h / 2 - GLASS.round}), 0.); float round1 = smoothstep(${GLASS.round.toFixed(3)}, ${(GLASS.round - 0.006).toFixed(3)}, length(corner));
  q += waves(m, crest) * vec2(1.2, 1.6);
  /* faults: rows slide away, the picture tears and rolls */
  float beat = floor(t * 10.), row = floor(q.y * 46.), wild = step(1. - uFault * .55, h1(vec2(row, beat))); q.x += (h1(vec2(row, beat + 7.)) - .5) * wild * .15 * uFault; float tear = smoothstep(.05, .0, abs(q.y - fract(t * .37 + h1(vec2(beat, 3.)) * .2))); q.x += tear * .06 * uFault * sin(q.y * 400. + t * 60.); q.y = fract(q.y + uRoll);
  float sp = uSplit * (.004 + .012 * wild); vec3 c = vec3(texture(uUI, q + vec2(sp, 0.)).r, texture(uUI, q).g, texture(uUI, q - vec2(sp, 0.)).b);
  /* dead: green light, fog, slow bars */
  float n = h1(floor(q * vec2(320., 240.)) + floor(t * 24.) * 7.3), bar = .5 + .5 * sin(q.y * 7. - t * 2.1), fog = vn(q * vec2(3., 2.4) + vec2(t * .11, -t * .07)) * .6 + vn(q * 7. - t * .13) * .4; float mid = exp(-dot(e * vec2(1., 1.15), e * vec2(1., 1.15)) * 1.15);
  vec3 g = mix(vec3(.060, .60, .26), vec3(.105, .80, .36), clamp(mid * 1.25 + (bar - .5) * .05 + (fog - .5) * .10, 0., 1.)); g += vec3(.05, .20, .10) * (n - .5) * (.18 + .5 * uFault); c = mix(c, g, uGreen);
  c = mix(c, vec3(n * .85 + .1) * mix(vec3(1.), vec3(.35, 1., .55), uGreen), uSnow); c = mix(c, vec3(.78, 1., .86), min(crest * (.4 + .6 * uGreen), 1.));
  /* the tube itself */
  float rows = vU.y * ${(H / 2.4).toFixed(1)}; c *= 1. - .16 * (.5 - .5 * sin(rows * 3.14159)) * smoothstep(.62, .30, fwidth(rows)); c *= 1. - .34 * pow(max(abs(e.x), abs(e.y)), 5.); c *= uBright;
  /* switching on and off */
  float open = smoothstep(.35, 1., uPower), wide = smoothstep(0., .4, uPower), slit = max(abs(e.y) - open * 1.05 - .012 * wide, abs(e.x) - wide * 1.05); float lit = smoothstep(.02, -.02, slit); vec3 off = mix(vec3(.070, .080, .095), vec3(.115, .130, .150), smoothstep(-.9, .9, e.y + e.x * .35)) * mix(vec3(1.), uNight.rgb * 2., uNight.w); c = mix(off, c + vec3(.85, .95, 1.) * (1. - open) * wide, lit * step(.001, uPower));
  O = vec4(c, 1.) ; O.rgb *= round1; }`,
    }),
  );
  mesh.renderOrder = -2;
  /* what lies on the glass: a painted reflection, and the grain in front of whoever is inside */
  const front = new Mesh(
    sheet(0.0),
    new RawShaderMaterial({
      glslVersion: GLSL3, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: NormalBlending, vertexShader: V,
      fragmentShader: `${glsl}${waves}\nuniform float uGreen, uPower, uBright, uFault; uniform vec4 uNight; in vec2 vU; in vec3 vP; out vec4 O; void main() { vec2 m = (vU - .5) * vec2(${GLASS.w}, ${GLASS.h}); float crest; waves(m, crest); float s = vU.x * .9 + vU.y * .62; float glint = smoothstep(.985, 1.0, s) * smoothstep(1.13, 1.115, s) + .5 * smoothstep(1.155, 1.165, s) * smoothstep(1.20, 1.19, s); glint *= smoothstep(.40, .75, vU.y) * smoothstep(1., .93, vU.y) * smoothstep(1., .95, vU.x); float a = glint * .13 * (1. - .85 * uNight.w); float n = h1(floor(vU * vec2(300., 220.)) + floor(uTime * 24.) * 3.7); vec4 o = vec4(vec3(1.) * a, a); float veil = uGreen * uPower * .03; o = o * (1. - veil) + vec4(vec3(.06, .55, .25) * n * veil, veil * .8); o.rgb += vec3(.35, 1., .55) * crest * .35; O = o; }`,
    }),
  );
  front.renderOrder = 5;
  return { mesh, front, u };
};
