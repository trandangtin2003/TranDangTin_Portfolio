/** The water under the pages: light on the ground of a clear pool, and koi that swim below everything that is written. Fish that pass below words dive, so that the words stay easy to read. */
import { createSchool, NUMBERS, scales, stars, swim, type Box, type Food, type Place, type School } from './school';

export type Tone = { deep: string; mid: string; light: string; glow: string };
/** the water has the colour of the hour at which the boat passes each part */
export const TONES: Record<string, Tone> = {
  about: { deep: '#1b2a63', mid: '#31508f', light: '#7f97d6', glow: '#ffc6ad' },
  experience: { deep: '#0f2f55', mid: '#17608f', light: '#5fb4d8', glow: '#ffd99a' },
  games: { deep: '#101e52', mid: '#214a8e', light: '#5f95d8', glow: '#ffc98a' },
  skills: { deep: '#1c4270', mid: '#3a76a6', light: '#8fc6e2', glow: '#ffe0c0' },
  contact: { deep: '#0d5560', mid: '#1d938f', light: '#8fe3cf', glow: '#ffe2a8' },
};
const RINGS = 10;
const MEALS = 4;
const SEGMENTS = 16;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const noise = /* glsl */ `
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
/* how far it is to the border between two cells that wander about: light on the ground of a pool */
float net(vec2 p, float t) { vec2 i = floor(p), f = p - i; float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = .5 + .42 * sin(t + 6.2831 * h2(i + g)) - f + g; float d = dot(o, o); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }`;

const FISH_V = `#version 300 es
precision highp float; in vec2 aUv; in vec4 aA, aB; uniform vec2 uSize; out vec2 vT, vU; flat out vec3 vD; ${swim}
void main() { vec2 p = swim(aUv.x, aUv.y, aB.x, aB.y) * aA.w; float c = cos(aA.z), s = sin(aA.z); p = aA.xy + vec2(c * p.x - s * p.y, s * p.x + c * p.y); vD = vec3(aB.w, floor(aB.z) + fract(aA.w * .731) * 13., aB.x); vU = aUv;
  float k = aB.z; vT = (vec2(mod(k, 2.), floor(k * .5)) + vec2(mix(.006, .994, aUv.x), .5 + .49 * aUv.y)) * vec2(.5, .25); gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
const FISH_F = `#version 300 es
precision highp float; in vec2 vT, vU; flat in vec3 vD; uniform sampler2D uKoi; uniform vec3 uMid; uniform float uTime; out vec4 O; ${scales}
void main() { vec4 c = texture(uKoi, vT); c.rgb = mix(c.rgb, uMid * c.a, vD.x * .34); c *= 1. - .12 * vD.x; c.rgb += scales(vU.x, vU.y, vD.y, vD.z, uTime) * c.a * (1. - .55 * vD.x); O = c; }`;
/* stars on the scales, drawn over the water */
const STAR_V = `#version 300 es
precision highp float; in vec2 aUv; in vec4 aA, aB; uniform vec2 uSize; uniform float uTime, uNumber; uniform sampler2D uCalm; out vec2 vQ; out float vOn; ${swim} ${scales.split('vec3 scales')[0]} ${stars}
void main() { float seed = floor(aB.z) + fract(aA.w * .731) * 13.; vec3 s = star(seed, uTime, uNumber); vec2 p = swim(s.x, s.y, aB.x, aB.y) * aA.w; float c = cos(aA.z), d = sin(aA.z); p = aA.xy + vec2(c * p.x - d * p.y, d * p.x + c * p.y); vOn = s.z * (1. - .7 * aB.w) * (1. - textureLod(uCalm, p / uSize, 0.).r);
  vQ = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.; p += vQ * (5. + aA.w * .1) * (.55 + .45 * s.z); gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); if (vOn < .02) gl_Position = vec4(2., 2., 0., 1.); }`;
const STAR_F = `#version 300 es
precision highp float; in vec2 vQ; in float vOn; out vec4 O;
void main() { vec2 a = abs(vQ); float r = length(vQ), ray = max(0., 1. - a.x) * max(0., 1. - a.y * 11.) + max(0., 1. - a.y) * max(0., 1. - a.x * 11.), heart = smoothstep(.34, .0, r); O = vec4(vec3(1., .97, .84) * (ray * .85 + heart) * vOn + vec3(1., .8, .5) * max(0., 1. - r) * .22 * vOn, 1.); }`;
const POOL_V = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
const POOL_F = `#version 300 es
precision highp float; uniform sampler2D uFish, uCalm; uniform vec2 uSize, uSplit; uniform float uTime, uRatio, uWorld; uniform vec3 uTone[8]; uniform vec4 uRing[${RINGS}], uFood[${MEALS}]; out vec4 O; ${noise}
void main() {
  vec2 s = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio, w = s + vec2(0., uWorld); float t = uTime, foam = 0.;
  vec2 n = (vec2(vn(w * .012 + t * .17), vn(w * .012 + 31. - t * .15)) - .5) + (vec2(vn(w * .033 - t * .31), vn(w * .033 + 9. + t * .28)) - .5) * .6;
  for (int i = 0; i < ${RINGS}; i++) { vec4 r = uRing[i]; if (r.z > 3.) continue; vec2 e = s - r.xy; float l = length(e), k = l - 8. - r.z * 62. * (.6 + .4 * r.w), on = r.w * smoothstep(3., 0., r.z); foam = max(foam, (smoothstep(2.6 + r.z, .4, abs(k + n.x * 3.)) + .5 * smoothstep(2.2, .3, abs(k + 15. + n.y * 3.)) * step(.25, r.z)) * on); n += e / (l + 1.) * sin(k * .16) * exp(-abs(k) * .055) * on * 1.5; }
  float half2 = smoothstep(uSplit.x - uSplit.y, uSplit.x + uSplit.y, s.y + n.x * 40.); vec3 deep = mix(uTone[0], uTone[4], half2), mid = mix(uTone[1], uTone[5], half2), light = mix(uTone[2], uTone[6], half2), glow = mix(uTone[3], uTone[7], half2);
  /* the ground in flat painted patches */
  vec2 d = w * vec2(.0025, .0033) + n * .05; float v = vn(d + t * .02) * .58 + vn(d * 2.7 - t * .03) * .3 + vn(d * 8.) * .12; vec3 c = mix(deep, mid, smoothstep(.36, .41, v) * .4 + smoothstep(.5, .55, v) * .34 + smoothstep(.64, .69, v) * .26);
  /* two nets of light run over each other */
  vec2 q = w * .0068; q += (vec2(vn(q * 1.9 + t * .1), vn(q * 1.9 + 17. - t * .12)) - .5) * 1.15 + (vec2(vn(q * 4.6 - t * .16), vn(q * 4.6 + 41. + t * .15)) - .5) * .34; float some = vn(w * .0045 + 7. + t * .05), wide = .3 * smoothstep(.26, .8, some) + .045, k0 = net(q, t * .55), k1 = net(q * 1.55 + 5.3, 2. - t * .47), a = smoothstep(wide, wide * .25, k0), b = smoothstep(wide * .7, wide * .12, k1);
  c = mix(c, mix(mid, light, .5), a * .5 * smoothstep(.2, .42, some)); c = mix(c, light, smoothstep(wide * .5, wide * .08, k0) * .46 * smoothstep(.3, .6, some) + b * .08);
  /* fish throw a shadow on the ground, and the moving water bends them */
  vec2 u = vec2(s.x, uSize.y - s.y) + n * vec2(6., -6.); vec2 z = 1. / uSize; float dark = 0.; for (int i = 0; i < 4; i++) { float g = float(i) * 1.5708 + .6; dark += texture(uFish, (u + vec2(-15., 25.) + 5. * vec2(cos(g), sin(g))) * z).a; } c *= 1. - .1 * dark;
  vec4 f = texture(uFish, u * z); c = c * (1. - f.a) + f.rgb;
  /* below words the water is deep: bright things lose their light there, but keep their colour */
  vec2 m = s + n * 26.; float calm = (texture(uCalm, m * z).r * 2. + texture(uCalm, (m + vec2(22., 9.)) * z).r + texture(uCalm, (m + vec2(-22., -9.)) * z).r + texture(uCalm, (m + vec2(9., -20.)) * z).r + texture(uCalm, (m + vec2(-9., 20.)) * z).r) / 6.; vec3 lin = c * c; float L = dot(lin, vec3(.2126, .7152, .0722)), most = mix(1., .092, smoothstep(.16, .62, calm)); c = mix(c, deep, .4 * calm * (1. - f.a * .8)); c *= sqrt(min(1., most / max(L, 1e-4)));
  /* the surface: short strokes of evening light, rings, food */
  float dab = smoothstep(.79, .85, vn(vec2(w.x * .026 + t * .22 + n.x * .5, w.y * .17 - t * .1))) * smoothstep(.5, .7, vn(w * .0052 + 50. + t * .06)); c = mix(c, mix(glow, vec3(1.), .35), dab * .75 * (1. - calm)); c = mix(c, mix(light, vec3(1.), .55), min(foam, 1.) * (.75 - .5 * calm));
  for (int i = 0; i < ${MEALS}; i++) { vec4 m = uFood[i]; if (m.z <= 0.) continue; for (float j = 0.; j < 7.; j++) { if (j / 7. > m.z) break; vec2 e = m.xy + (h2(vec2(j, m.w)) - .5) * 44. + n * 5.; c = mix(c, vec3(1., .86, .5), smoothstep(3.6, 2.4, distance(s, e))); } }
  O = vec4(c, 1.);
}`;

export type PoolOptions = {
  /** how far the page is scrolled */
  offset: () => number;
  /** which part lies where: name, and where on the screen it begins */
  parts: () => { name: string; top: number }[];
  /** words that lie on the water */
  words: () => Iterable<Element>;
  still: boolean;
};
export type Pool = NonNullable<Awaited<ReturnType<typeof createPool>>>;

export const createPool = async (host: HTMLElement, o: PoolOptions) => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: import.meta.env.DEV });
  if (!gl) return null;
  const koi = new Image();
  koi.src = '/media/koi.webp';
  await koi.decode();
  const program = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    ['aUv', 'aA', 'aB'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    const places = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (n: string) => places.get(n) ?? (places.set(n, gl.getUniformLocation(p, n)), places.get(n)!) };
  };
  const texture = (filter: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const swimmers = program(FISH_V, FISH_F);
  const water = program(POOL_V, POOL_F);
  const sparks = program(STAR_V, STAR_F);
  const skin = texture(gl.LINEAR_MIPMAP_LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, koi);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const below = texture(gl.LINEAR);
  const frame = gl.createFramebuffer()!;
  const calm = texture(gl.LINEAR);
  /* one fish: a strip of small squares */
  const strip = gl.createVertexArray()!;
  gl.bindVertexArray(strip);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: SEGMENTS + 1 }, (_, i) => [i / SEGMENTS, -1, i / SEGMENTS, 1]).flat()), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const each = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, each);
  for (const i of [1, 2]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, NUMBERS * 4, (i - 1) * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  const plain = gl.createVertexArray()!;

  let seed = 1234;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const size = { w: 0, h: 0, ratio: 1 };
  const coarse = matchMedia('(pointer: coarse)').matches;
  let cap = 1;
  let school: School | undefined;
  let numbers = new Float32Array(0);
  let clock = chance() * 40;
  let world = 0;
  const GROUPS = 5;
  const mask = document.createElement('canvas');
  const pen = mask.getContext('2d', { willReadFrequently: false })!;
  /** each school swims long loops, now on this side of the page, now on the other */
  const goals = (t: number): Place[] =>
    Array.from({ length: GROUPS }, (_, i) => {
      const k = t * (0.1 + (i % 3) * 0.014) + (i * Math.PI * 2) / GROUPS;
      return { x: size.w * (0.5 + 0.47 * Math.sin(k) + 0.08 * Math.sin(k * 2.7 + i)), y: size.h * (0.5 + 0.42 * Math.cos(k * 1.31 + i * 0.6) + 0.08 * Math.cos(k * 3.1)) };
    });
  const resize = () => {
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt((coarse ? 0.8e6 : 1.45e6) / (w * h))) * cap;
    if (w === size.w && h === size.h && ratio === size.ratio) return;
    const fresh = !school || Math.abs(w - size.w) > 200;
    Object.assign(size, { w, h, ratio });
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.bindTexture(gl.TEXTURE_2D, below);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, below, 0);
    mask.width = Math.max(24, Math.round(w / 18));
    mask.height = Math.max(24, Math.round(h / 18));
    if (!fresh) return;
    const unit = w < 700 ? 58 : 80;
    const count = Math.max(34, Math.min(120, Math.round((w * h) / (unit * unit * 1.75))));
    const start = goals(clock);
    school = createSchool({ count, groups: GROUPS, unit, speed: unit * 0.52, chance, colours: [[0, 1, 5, 0, 1], [4, 7, 4, 7, 2], [6, 2, 0, 3, 6], [2, 1, 2, 3], [7, 6, 4, 5, 0]], at: (g) => start[g] });
    numbers = new Float32Array(count * NUMBERS);
    /* let them find each other first */
    for (let i = 0; i < 140; i++) school.step(0.05, { goals: goals(clock + i * 0.05) });
    clock += 7;
  };

  const rings: number[] = new Array(RINGS * 4).fill(9);
  let nextRing = 0;
  const ring = (x: number, y: number, power: number) => {
    rings.splice((nextRing++ % RINGS) * 4, 4, x, y, 0, power);
  };
  const food: (Food & { id: number })[] = [];
  const hand = { x: -999, y: -999, vx: 0, vy: 0, on: false, t: 0 };
  /** something fell into the water: all flee from it for a while */
  let fright = { x: 0, y: 0, left: 0 };
  let maskAt = NaN;
  let quiet: Box[] = [];
  let wait = 0;
  /** where words are, the water is deep */
  const sound = () => {
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, mask.width, mask.height);
    const [kx, ky] = [mask.width / size.w, mask.height / size.h];
    pen.fillStyle = '#fff';
    quiet = [];
    for (const e of o.words()) {
      const r = e.getBoundingClientRect();
      if (r.bottom < -20 || r.top > size.h + 20 || !r.width) continue;
      quiet.push({ l: r.left - 24, t: r.top - 18, r: r.right + 24, b: r.bottom + 18 });
      pen.fillRect((r.left - 26) * kx, (r.top - 20) * ky, (r.width + 52) * kx, (r.height + 40) * ky);
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, calm);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, mask);
    gl.activeTexture(gl.TEXTURE0);
  };
  const tones = new Float32Array(24);
  const paint = () => {
    if (!school) return;
    school.write(numbers);
    /* which part is where */
    const list = o.parts();
    let first = 0;
    list.forEach((p, i) => p.top <= 0 && (first = i));
    const [a, b] = [list[first], list[first + 1]];
    [a, b ?? a].forEach((p, i) => (['deep', 'mid', 'light', 'glow'] as const).forEach((k, j) => tones.set(rgb(TONES[p.name][k]), i * 12 + j * 3)));
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(swimmers.p);
    gl.bindVertexArray(strip);
    gl.bindBuffer(gl.ARRAY_BUFFER, each);
    gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, skin);
    gl.uniform2f(swimmers.at('uSize'), size.w, size.h);
    gl.uniform3fv(swimmers.at('uMid'), tones.subarray(3, 6));
    gl.uniform1f(swimmers.at('uTime'), clock);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, school.fish.length);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.useProgram(water.p);
    gl.bindVertexArray(plain);
    gl.bindTexture(gl.TEXTURE_2D, below);
    gl.uniform1i(water.at('uCalm'), 1);
    gl.uniform2f(water.at('uSize'), size.w, size.h);
    gl.uniform2f(water.at('uSplit'), b ? b.top : 1e6, size.h * 0.2);
    gl.uniform1f(water.at('uTime'), clock);
    gl.uniform1f(water.at('uRatio'), canvas.height / size.h);
    gl.uniform1f(water.at('uWorld'), world % 60000);
    gl.uniform3fv(water.at('uTone[0]'), tones);
    gl.uniform4fv(water.at('uRing[0]'), rings);
    gl.uniform4fv(water.at('uFood[0]'), Array.from({ length: MEALS }, (_, i) => (food[i] ? [food[i].x, food[i].y, Math.min(1, food[i].left), food[i].id] : [0, 0, 0, 0])).flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(sparks.p);
    gl.bindVertexArray(strip);
    gl.uniform1i(sparks.at('uCalm'), 1);
    gl.uniform2f(sparks.at('uSize'), size.w, size.h);
    gl.uniform1f(sparks.at('uTime'), clock);
    for (let i = 0; i < 3; i++) {
      gl.uniform1f(sparks.at('uNumber'), i + 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, school.fish.length);
    }
  };
  const flow = () => {
    /* the page is scrolled: the surface goes with it, the fish are deeper and stay back a little */
    const now = o.offset();
    const by = now - world;
    world = now;
    if (!by || !school) return;
    if (Math.abs(by) < size.h * 1.5) {
      for (let i = 1; i < rings.length; i += 4) rings[i] -= by;
      for (const f of food) f.y -= by;
      for (const f of school.fish) f.y -= by * 0.86;
    }
  };
  const step = (dt: number) => {
    clock += dt;
    for (let i = 2; i < rings.length; i += 4) rings[i] += dt;
    for (const f of food) {
      f.t += dt;
      if (f.t > 7) f.left = 0;
    }
    while (food.length && food[0].left <= 0) {
      ring(food[0].x, food[0].y, 0.7);
      food.shift();
    }
    const swift = Math.hypot(hand.vx, hand.vy);
    hand.vx *= Math.exp(-dt * 6);
    hand.vy *= Math.exp(-dt * 6);
    school!.step(dt, { goals: goals(clock), fears: [...(hand.on && swift > 420 ? [{ x: hand.x, y: hand.y, r: 150 }] : []), ...(fright.left > 0 ? [{ x: fright.x, y: fright.y, r: 420 }] : [])], food, quiet });
    fright.left -= dt;
    /* who leaves on one side comes back on the other */
    const [mx, my] = [260, 240];
    for (const f of school!.fish) {
      if (f.x < -mx) f.x += size.w + 2 * mx;
      else if (f.x > size.w + mx) f.x -= size.w + 2 * mx;
      if (f.y < -my) f.y += size.h + 2 * my;
      else if (f.y > size.h + my) f.y -= size.h + 2 * my;
    }
    /* now and then a mouth touches the surface */
    wait -= dt;
    if (wait < 0) {
      wait = 0.7 + chance() * 1.6;
      const f = school!.fish[Math.floor(chance() * school!.fish.length)];
      if (f.deep < 0.5) ring(f.x + Math.cos(f.a) * f.size * 0.3, f.y + Math.sin(f.a) * f.size * 0.3, 0.3);
    }
  };
  let running = false;
  let last = 0;
  let id = 0;
  const times: number[] = [];
  const loop = (now: number) => {
    if (!running) return;
    id = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    if (raw < (coarse ? 0.028 : 0.01)) return;
    last = now;
    resize();
    flow();
    step(Math.min(0.05, raw));
    if (maskAt !== world || ++wordsAge > 12) {
      maskAt = world;
      wordsAge = 0;
      sound();
    }
    paint();
    if (raw < 0.25) times.push(raw);
    if (times.length > 50) {
      const late = times.filter((t) => t > (coarse ? 0.05 : 0.026)).length;
      times.length = 0;
      if (late > 9 && cap > 0.5) cap *= 0.82;
    }
  };
  let wordsAge = 0;
  const once = () => {
    resize();
    flow();
    sound();
    paint();
  };
  addEventListener('pointermove', (e) => {
    if (!running || e.pointerType === 'touch') return;
    const dt = Math.max(8, e.timeStamp - hand.t) / 1000;
    if (hand.on && dt < 0.2) {
      hand.vx += ((e.clientX - hand.x) / dt - hand.vx) * 0.4;
      hand.vy += ((e.clientY - hand.y) / dt - hand.vy) * 0.4;
    }
    Object.assign(hand, { x: e.clientX, y: e.clientY, t: e.timeStamp, on: true });
  }, { passive: true });
  let meals = 0;
  host.append(canvas);
  once();
  host.classList.add('is-alive');
  return {
    host,
    start() {
      if (running || o.still) return;
      running = true;
      last = performance.now();
      maskAt = NaN;
      id = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(id);
    },
    /** one picture without the loop */
    once,
    /** let time pass, then paint one picture (tests) */
    advance(seconds: number) {
      resize();
      flow();
      for (let t = 0; t < seconds; t += 0.04) step(0.04);
      sound();
      paint();
    },
    ring,
    scare(x: number, y: number) {
      fright = { x, y, left: 0.9 };
    },
    /** the words have moved */
    look() {
      maskAt = NaN;
    },
    /** a handful of food falls into the water */
    feed(x: number, y: number) {
      if (food.length >= MEALS) food.shift();
      food.push({ x, y, left: 1, t: 0, id: ++meals });
      ring(x, y, 1);
    },
  };
};
