import { BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, FrontSide, GLSL3, Group, LinearFilter, Mesh, RawShaderMaterial, RedFormat, Vector2, Vector3, type Matrix4 } from 'three';
import { celLight, type Last } from './cel';
import { air, glsl } from './light';

/*
 * The rower himself. His shape was sculpted beforehand (lab/sculpt/) and is painted here like a cel.
 * The face is drawn by the shader, so it stays sharp at any size and can look, blink and laugh.
 */

type Info = { name: string; points: number; triangles: number; lock: number; lo: number[]; size: number[]; at: number };
export type Forms = Record<string, BufferGeometry>;
export const readForms = (buffer: ArrayBuffer): Forms => {
  const n = new DataView(buffer).getUint32(0, true);
  const list: Info[] = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
  const forms: Forms = {};
  for (const f of list) {
    let at = 4 + n + f.at;
    if (f.name === 'bangs') {
      const [w, h] = f.size;
      const t = new DataTexture(new Uint8Array(buffer, at, w * h), w, h, RedFormat);
      t.magFilter = t.minFilter = LinearFilter;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      mood.uBangs.value = t;
      continue;
    }
    const pad = (k: number) => (at += k + (-k & 3));
    const raw = new Uint16Array(buffer, at, f.points * 3);
    const position = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) position[i] = f.lo[i % 3] + (raw[i] / 65535) * f.size[i % 3];
    pad(f.points * 6);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    /* normal, and how open the place is to the sky */
    g.setAttribute('aForm', new BufferAttribute(new Int8Array(buffer, at, f.points * 4), 4, true));
    pad(f.points * 4);
    /* for hair: openness, along the lock, across the lock, which lock */
    g.setAttribute('aLock', new BufferAttribute(f.lock ? new Uint8Array(buffer, at, f.points * 4) : new Uint8Array(f.points * 4), 4, true));
    if (f.lock) pad(f.points * 4);
    g.setIndex(new BufferAttribute(new Uint16Array(buffer, at, f.triangles * 3), 1));
    forms[f.name] = g;
  }
  return forms;
};

/** what his face does */
export const mood = { uLook: { value: new Vector2() }, uBlink: { value: 0 }, uJoy: { value: 1 }, uOpen: { value: 1 }, uBangs: { value: null as DataTexture | null }, /** wide awake: small pupils, no light in the eyes, dark hollows */ uDread: { value: 0 }, /** one eye shut: the one on the visitor's left, on his right */ uWink: { value: new Vector2() }, /** the hair hangs: where to and how far */ uSag: { value: new Vector3() } };
/** height of his head, and where the chin is above the joint of the neck */
export const HEAD = 0.315;
export const CHIN = 0.02;

const FACE = /* glsl */ `
uniform vec2 uLook, uWink; uniform float uBlink, uJoy, uOpen, uDread; uniform sampler2D uBangs;
float eyeWhite = 0.;
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0., 1.)); }
float ink(float d, float px) { return smoothstep(px, -px, d); }
/* Measured in heads on his portrait: x to the right of whoever looks at him, y from the chin (0) to the crown (1). */
vec3 face(vec3 c, vec2 q, float px, vec3 shade, vec3 light) {
  float s = q.x < 0. ? -1. : 1.; vec2 m = vec2(abs(q.x), q.y); vec3 INK = vec3(.125, .075, .095) * mix(vec3(1.), light, .3), SOFT = shade * vec3(.80, .66, .68);
  /* cheeks */
  { vec2 e = (m - vec2(.172, .330)) / vec2(.088, .052); c = mix(c, c * vec3(1.01, .83, .84), smoothstep(1., 0., dot(e, e)) * (.40 + .40 * uJoy)); }
  /* nose: the side away from the light, the shade below the tip, two small strokes, a light on the tip */
  { float k = (q.y - .290) / .15, w = .040 * (1. - k) * smoothstep(1., .55, k) + .006; float d = max(max(q.x - .012 - w, .010 - q.x), abs(q.y - .365) - .075); c = mix(c, shade, smoothstep(.012, -.006, d) * .34);
    vec2 e = (q - vec2(.004, .2815)) / vec2(.041, .0095 + .004 * (1. - abs(q.x) * 20.)); c = mix(c, shade, smoothstep(1.25, .75, length(e)) * .85); c = mix(c, SOFT * .82, ink(seg(m, vec2(.021, .2795), vec2(.034, .2835)) - .0024, px) * .75);
    c = mix(c, vec3(1., .97, .93) * mix(vec3(1.), light, .5), smoothstep(1., .35, length((q - vec2(-.009, .327)) / vec2(.0125, .015))) * .55); c = mix(c, vec3(1., .97, .93) * mix(vec3(1.), light, .5), smoothstep(.0075, .002, abs(q.x + .008)) * smoothstep(.360, .385, q.y) * smoothstep(.455, .42, q.y) * .30); }
  /* the two small moles */
  { float d = min(length(q - vec2(-.214, .346)) - .0042, length(q - vec2(.098, .398)) - .0036); c = mix(c, vec3(.36, .20, .19) * mix(vec3(1.), light, .5), ink(d, px) * .85); }
  /* eyes: t runs from the inner to the outer corner */
  vec2 E = vec2(.136, .462); float open = 1. - max(uBlink, s < 0. ? uWink.x : uWink.y), w = .0840; vec2 e = m - E; float t = e.x / w, tt = clamp(t, -1., 1.), base = mix(-.0110, .0060, tt * .5 + .5);
  float up = base + ((.0462 + .0080 * uDread) * open - .006 * (1. - open)) * pow(max(1. - pow(abs(tt * .97 - .05), 2.3), 0.), .72) - .009 * (1. - open) * (1. - tt * tt), low = base - mix(.0310 + .0050 * uDread, .0165, uJoy * .8 * (1. - uDread)) * mix(.45, 1., open) * pow(max(1. - pow(abs(tt * .97 + .06), 2.3), 0.), .85);
  float hole = max(max(e.y - up, low - e.y), (abs(t) - 1.) * w);
  /* the socket is a little warmer, the lid folds twice */
  c = mix(c, shade, smoothstep(1., .2, length((e - vec2(-.004, .038)) / vec2(.108, .040))) * .30); c = mix(c, c * vec3(.36, .30, .36), smoothstep(1.25, .35, length((e - vec2(.0, -.004)) / vec2(.118, .078))) * .78 * uDread);
  if (hole < px * 2.) {
    vec3 k = mix(vec3(.985, .972, .965), vec3(.70, .64, .74), smoothstep(.0175, .003, up - e.y)); k *= mix(vec3(1.), light, .55); vec2 g = vec2(q.x - s * E.x, e.y) - vec2(uLook.x * .024 - s * .002, .0050 + uLook.y * .011); float R = .0425 * (1. - .46 * uDread), r = length(g);
    vec3 iris = mix(vec3(.085, .045, .045), vec3(.36, .185, .115), smoothstep(.022, -.040, g.y)); iris = mix(iris, vec3(.62, .36, .20), smoothstep(1., .3, length((g - vec2(0., -.0200)) / vec2(.0255, .0140))) * .75); iris = mix(iris, vec3(.040, .020, .028), ink(r - R * .44, px)); iris = mix(iris, vec3(.055, .028, .035), smoothstep(R * .80, R * .97, r)); iris *= mix(vec3(1.), light, .35); iris = mix(iris, iris * .35, smoothstep(.0235, .006, up - e.y));
    k = mix(k, iris, ink(r - R, px)); k = mix(k, vec3(1.), ink(length((g - vec2(-.0125, .0135)) * vec2(1., .92)) - .0108, px) * (1. - uDread)); k = mix(k, vec3(1., .96, .92), ink(length(g - vec2(.0145, -.0140)) - .0048, px) * .85 * (1. - uDread)); { float in1 = ink(hole, px); c = mix(c, k, in1); eyeWhite = max(eyeWhite, in1 * smoothstep(.55, .9, dot(k, vec3(.33)))); }
  }
  { float th = mix(.0026, .0088, smoothstep(-1., .45, t)) * mix(1., .72, 1. - open); float d = max(abs(e.y - up - th * .25) - th, (abs(t) - 1.) * w); d = min(d, seg(e, vec2(w * .90, up + .002), vec2(w * 1.09, base - .001)) - .0038 * smoothstep(1.15, .88, t));  c = mix(c, INK, ink(d, px));
    d = max(abs(e.y - low) - .0019, max(-.2 - t, t - .98) * w); c = mix(c, SOFT * .70, ink(d, px) * .70); d = max(abs(e.y - low + .0165 - .004 * tt * tt) - .0016 * (1. - tt * tt), (abs(t) - .80) * w); c = mix(c, SOFT, ink(d, px * 1.5) * .55 * uJoy);
    float fold = up + .0150 * open + .0075 + .0035 * tt; d = max(abs(e.y - fold) - .0022 * smoothstep(1.1, .3, abs(tt - .1)), (abs(t - .10) - .92) * w); c = mix(c, SOFT * .68, ink(d, px) * .85); }
  /* straight, strong brows, close to the eyes */
  { float b = (m.x - .050) / .176, bb = clamp(b, 0., 1.), y = .534 + .016 * uJoy + .022 * bb - .021 * bb * bb * bb, th = .0150 * pow(smoothstep(-.10, .30, bb), .6) * pow(max(1. - pow(bb, 2.6), 0.), .8) + .0008; float d = max(abs(m.y - y) - th, (abs(b - .5) - .5) * .176); c = mix(c, vec3(.150, .100, .118) * mix(vec3(1.), light, .35), smoothstep(px * 1.3, -px * 1.3, d) * mix(.55, .96, smoothstep(0., .30, b))); }
  /* the mouth: closed with a soft smile, or wide open and laughing */
  { float o = clamp(uOpen, 0., 1.), W = mix(.080, .0965, uJoy), u = q.x / W, uu = clamp(u, -1., 1.), r1 = pow(max(1. - uu * uu, 0.), .5), end = .1700 + .0310 * uJoy, mid = mix(.1610, .1860, uJoy), bow = .0032 * (exp(-pow((abs(uu) - .16) / .12, 2.)) - exp(-pow(uu / .10, 2.)));
    float top = mid + (end - mid) * pow(abs(uu), 2.2), bot = min(end - (.016 + .092 * o) * r1, top - .0004), side = (abs(u) - 1.) * W, d = max(max(q.y - top, bot - q.y), side);
    vec3 LIP = shade * vec3(1.02, .78, .78); float up1 = top + .0125 * pow(max(1. - uu * uu, 0.), .8) + bow * 1.6, lo1 = bot - mix(.0270, .0105, o) * pow(max(1. - uu * uu * 1.15, 0.), .7); c = mix(c, LIP, smoothstep(.004, -.003, max(max(q.y - up1, lo1 - q.y), side)) * mix(.66, .50, o)); c = mix(c, vec3(1., .90, .86) * light, smoothstep(1., .2, length((q - vec2(-.012, lo1 + .009)) / vec2(.022, .0040))) * .35);
    if (o > .03) { vec3 k = mix(vec3(.60, .17, .20), vec3(.40, .08, .12), smoothstep(.060, .0, top - q.y)); k = mix(k, vec3(.94, .52, .50), smoothstep(1.04, .95, length((q - vec2(0., bot + .001)) / vec2(.056, .032)))); k = mix(k, vec3(1., .985, .965), ink(top - q.y - .0265 * (1. - .20 * uu * uu) * min(o * 1.4, 1.), px)); k = mix(k, k * vec3(.80, .73, .80), smoothstep(.0075, .0015, top - q.y) * .7); k *= mix(vec3(1.), light, .5); c = mix(c, k, ink(d, px)); }
    float ln = max(abs(q.y - top) - .0014 - .0012 * (1. - uu * uu), side), rnd = mix(.0009, .0016, 1. - uu * uu); ln = min(ln, max(abs(q.y - bot) * mix(1., .55, smoothstep(.75, 1., abs(uu)) * o) - rnd, side)); ln = min(ln, seg(m, vec2(W, end), vec2(W * 1.045, end + .0025)) - .0021); c = mix(c, vec3(.45, .19, .20) * mix(vec3(1.), light, .4), ink(ln, px) * .88);
    c = mix(c, SOFT, smoothstep(1., .3, length((q - vec2(0., lo1 - .0125)) / vec2(.034, .0060))) * .45); }
  return c;
}`;

/** Light on a sculpted form: hollows fall into the shade first */
const FORM = /* glsl */ `
uniform float uWarm;
float fold(vec2 p, vec2 a, vec2 b, vec2 c, float px) { /* a stroke that swells and fades */ float d = 1e3, t = 0.; for (int i = 0; i < 7; i++) { float s = (float(i) + .5) / 7.; vec2 q = mix(mix(a, b, s), mix(b, c, s), s), k = normalize(mix(b - a, c - b, s)); vec2 e = p - q; float al = clamp(dot(e, k), -.0055, .0055), l = length(e - k * al); if (l < d) { d = l; t = s; } } return smoothstep(px, -px, d - .0021 * (1. - t) * smoothstep(0., .18, t + .06)); }
vec3 keyLight() { return normalize(vec3(uKey.x * .4 + 24., uKey.y * .9, uKey.z * .3)); }
vec3 lampLight(vec3 c, vec3 al, vec3 n, vec3 p, float open, float grain) { float warm = 0.;
  for (int i = 0; i < 8; i++) { vec4 L = uLight[i]; if (L.w < .01) continue; vec3 d = L.xyz - p; float q = dot(d, d), w = max(dot(n, d / sqrt(q)) * .7 + .3, 0.); warm += w * L.w * uLamps / (.8 + q * .5); }
  float two = smoothstep(.16, .2, warm * (.4 + .6 * open) + grain * .05) * .5 + smoothstep(.42, .48, warm + grain * .08) * .5; return mix(c, al * mix(vec3(1.02, .76, .54), vec3(1.14, .94, .72), two), two * uWarm); }
uniform float uFair;
vec3 formPaint(vec3 al, vec3 dark, vec3 n, vec3 p, float open, float grain, float edge) {
  vec3 figLit = mix(figLit, vec3(1.), uFair), figShade = mix(figShade, vec3(.93, .84, .90), uFair); vec3 V = normalize(uEye - p); float l = dot(n, keyLight()) - (1. - open) * .55 + grain * .12, lit = smoothstep(.09 - edge, .11 + edge, l); vec3 c = mix(dark * figShade, al * figLit, lit); c *= mix(vec3(1.), vec3(1.04, .90, .88), lit * (1. - lit) * 4. * smoothstep(.03, .08, edge)); c = mix(c, dark * figShade * .8, smoothstep(.45, .1, open) * .6);
  float rim = pow(1. - max(dot(n, V), 0.), 3.) * smoothstep(-.1, .4, l); c = mix(c, sunCol, rim * (.25 + .35 * uDirect)); return lampLight(c, al, n, p, open, grain); }`;

export type Kind = 'skin' | 'face' | 'hair' | 'cloth' | 'shirt' | 'sleeve';
const vertex = (line: boolean, kind: Kind | '', shape = { code: '', main: '' }) => `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip, uLine, uThin, uTime, uPress; uniform vec2 uRes; uniform vec3 uEye${kind === 'hair' ? ', uSag' : ''}; in vec3 position; in vec4 aForm, aLock; out vec3 vP, vN, vL; out vec4 vA; out float vOpen; ${shape.code}
void main() { vec3 q = position, m = aForm.xyz; ${kind === 'hair' ? `float f = aLock.y * aLock.y, r = length(q.xz); q.x += f * (.0065 * sin(uTime * 2.1 + aLock.w * 9. + q.y * 12.) + .004 * sin(uTime * 3.7 + aLock.w * 23.)); q.z += f * .005 * sin(uTime * 1.7 + aLock.w * 15.); /* a hat presses the hair down */ q.y = mix(q.y, min(q.y, .374 - r * .873 + .004 * aLock.w), uPress); /* wet and long: the free end of each lock hangs, and slides over the skull */ float heavy = dot(uSag, uSag); if (heavy > 1e-5) { float e = smoothstep(.36, 1., aLock.y), k = fract(aLock.w * 7.31); q += uSag * e * (.42 + .80 * k); q.x += e * sqrt(heavy) * .035 * sin(aLock.w * 61. + e * 5. + uTime * .9); q.z += e * sqrt(heavy) * .030 * sin(aLock.w * 37. + e * 6.); const vec3 C = vec3(0., .195, .009), R = vec3(.1215, .150, .150); vec3 o = (q - C) / R; float d = dot(o, o); if (d < 1.) q = C + (q - C) / sqrt(max(d, .02)); }` : ''} ${shape.main}
  vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * m); vL = position; vA = aLock; vOpen = aForm.w; vP = vec3(w.x, w.y * uFlip, w.z); vec4 c = projectionMatrix * viewMatrix * w;
  ${line ? `vec4 d = projectionMatrix * viewMatrix * vec4(w.xyz + vN * .1, 1.); vec2 e = normalize((d.xy / d.w - c.xy / c.w) * vec2(uRes.x / uRes.y, 1.) + 1e-6); c.xy += e * vec2(uRes.y / uRes.x, 1.) * c.w * .0021 * uLine * uThin${kind === 'hair' ? ' * smoothstep(1., .72, aLock.y)' : kind === 'face' ? ' * (1. - aLock.y * smoothstep(.80, .95, dot(normalize(mat3(modelMatrix) * vec3(0., 0., -1.)), normalize(uEye - w.xyz))))' : ''}; c.z += c.w * .00002;` : ''} vN.y *= uFlip; gl_Position = c; }`;

const paints: Record<Kind, string> = {
  skin: `O = vec4(distant(formPaint(uTone, uDark, n, vP, vOpen, g, .05), vP), 1.);`,
  cloth: `float weave = texture(uStroke, vL.xy * 3.1 + vL.zx * 1.7).z - .5; O = vec4(distant(formPaint(uTone * (1. + weave * .10), uDark, n, vP, vOpen, g + weave * .3, .02), vP), 1.);`,
  shirt: `float weave = texture(uStroke, vL.xy * 3.1 + vL.zx * 1.7).z - .5; vec3 c = formPaint(uTone * (1. + weave * .05), uDark, n, vP, vOpen, g * .35, .02); vec2 q = vec2(-vL.x, vL.y); float px = max(fwidth(q.x), fwidth(q.y)) * .8, ink1 = 0.;
  if (vL.z < -.02) { float d = min(abs(q.x + .0145), abs(q.x - .0145)) - .0010; ink1 = smoothstep(px, -px, d) * .75; for (float i = 0.; i < 5.; i++) { vec2 e = q - vec2(0., .040 + .068 * i); float r = length(e); ink1 = max(ink1, smoothstep(px, -px, abs(r - .0074) - .0011)); ink1 = max(ink1, smoothstep(px, -px, length(vec2(abs(e.x) - .0021, e.y)) - .0011)); }
    vec2 e = q - vec2(.078, .222); float pk = max(abs(e.x) - .031, abs(e.y) - .034); pk = max(pk, (abs(e.x) - .031 + (-.024 - e.y)) * .7); ink1 = max(ink1, smoothstep(px, -px, abs(pk) - .0011) * .8); ink1 = max(ink1, smoothstep(px, -px, max(abs(e.y - .023) - .0008, abs(e.x) - .031)) * .6); }
  /* folds: from the armpits towards the buttons, and where the shirt gathers at the waist */
  { vec2 m = vec2(abs(q.x), q.y); float s = q.x < 0. ? 1. : .0; ink1 = max(ink1, fold(m, vec2(.150, .262), vec2(.118, .244), vec2(.096, .206 + s * .012), px)); ink1 = max(ink1, fold(m, vec2(.146, .236), vec2(.128, .222), vec2(.116, .192), px) * .8); ink1 = max(ink1, fold(m, vec2(.132, .052 + s * .01), vec2(.098, .058), vec2(.066, .044), px)); ink1 = max(ink1, fold(m, vec2(.134, .026), vec2(.108, .030), vec2(.088, .018), px) * .8); ink1 = max(ink1, fold(m, vec2(.030, .336), vec2(.050, .300), vec2(.047, .262), px) * .6); }
  c = mix(c, uDark * mix(figShade, figLit, .3) * .62, ink1); O = vec4(distant(c, vP), 1.);`,
  sleeve: `float weave = texture(uStroke, vL.xy * 3.1 + vL.zx * 1.7).z - .5; vec3 c = formPaint(uTone * (1. + weave * .05), uDark, n, vP, vOpen, g * .35, .02); float th = atan(vL.x, -vL.z), px = fwidth(vL.y) + .0006, ink1 = 0.; for (float i = 0.; i < 5.; i++) { float c0 = -2.6 + i * 1.35, y0 = .186 - .030 * mod(i, 2.) - .006 * i, u = (th - c0) / .62; ink1 = max(ink1, step(abs(u), 1.) * smoothstep(px, -px * .5, abs(vL.y - y0 - .012 * u * u + .008 * u) - .0016 * (1. - u * u))); }
  { float u = (th + .4) / 1.; ink1 = max(ink1, step(abs(u), 1.) * smoothstep(px, -px * .5, abs(vL.y - .078 - .020 * u) - .0016 * (1. - u * u)) * .7); }
  c = mix(c, uDark * mix(figShade, figLit, .3) * .74, ink1 * .8); O = vec4(distant(c, vP), 1.);`,
  face: `vec3 q = vec3(-vL.x, vL.y - ${CHIN.toFixed(3)}, -vL.z) / ${HEAD.toFixed(3)}; float front = smoothstep(.10, .24, q.z) * smoothstep(-.04, .06, q.y); float dy = vL.y - .175; vec3 egg = normalize(mat3(uTurn) * vec3(vL.x, dy * (dy < 0. ? .22 : .62), vL.z + .035)); egg.y *= uFlip;
  vec3 nn = normalize(mix(n, egg, .80 * front)); vec3 c = formPaint(uTone, uDark, nn, vP, mix(vOpen, 1., front * .85), g * .4, .07);
  /* the fringe throws its shade on the brow */
  float hs = texture(uBangs, (q.xy - vec2(-.44, -.04)) / vec2(.88, 1.04)).r; vec3 sun1 = mix(figLit, vec3(1.), uFair), shade = uDark * mix(mix(figShade, vec3(.93, .84, .90), uFair), sun1, .5); c = mix(c, min(c, shade), smoothstep(.60, .42, hs) * smoothstep(.02, .14, q.z) * .92 * (1. - uDread));
  /* the chin throws its shade on the neck */ c = mix(c, min(c, shade * .93), smoothstep(.035, -.02, q.y - .10 * smoothstep(.34, .10, q.z)) * .9);
  float px = max(fwidth(q.y), fwidth(q.x)) * .72; if (q.z > .12) c = face(c, q.xy, px, shade, sun1);
  /* more than 1 means: this shines by itself (only another scene uses it) */
  O = vec4(distant(c, vP), 1. + eyeWhite * uDread);`,
  hair: `vec3 V = normalize(uEye - vP), up1 = normalize(mat3(uTurn) * vec3(vL.x, vL.y - .185, vL.z)); up1.y *= uFlip; vec3 nn = normalize(mix(n, up1, .45)); float u = vA.z, id = vA.w, k = abs(u - .5) * 2., l = dot(nn, keyLight()) - (1. - vA.x) * .7 + g * .10; vec3 day = mix(vec3(1.), figLit, .45), night = mix(vec3(1.), figShade, .55);
  vec3 c = mix(uDark * night, uTone * day, smoothstep(.02, .10, l)); c = mix(c, c * .62, smoothstep(.55, .30, vA.x));
  /* fine strands */ float st = texture(uStroke, vec2(u * .55 + id * 3.7, vA.y * .16 + id)).x - .5; c *= 1. + st * .34; 
  /* the ring of light, broken by every lock */
  float e = (vL.y - ${CHIN.toFixed(3)} - .60 * ${HEAD.toFixed(3)}) / (.46 * ${HEAD.toFixed(3)}), v = e - (.56 + .16 * (id - .5) - .20 * k * k), th = (.055 + .16 * max(st + .22, 0.)) * (1. - k * .55); float band = smoothstep(th, th * .55, abs(v)) * smoothstep(.5, .8, vA.x) * smoothstep(-.18, .12, l) * smoothstep(.05, .35, dot(nn, V)); c = mix(c, uShine * day, band * .62);
  float rim = pow(1. - max(dot(n, V), 0.), 2.6) * smoothstep(-.05, .45, l); c = mix(c, sunCol, rim * (.16 + .30 * uDirect)); { float warm = 0.; for (int i = 0; i < 8; i++) { vec4 L = uLight[i]; if (L.w < .01) continue; vec3 d = L.xyz - vP; float q = dot(d, d); warm += max(dot(nn, d / sqrt(q)) * .7 + .3, 0.) * L.w * uLamps / (.8 + q * .5); } c = mix(c, uTone * vec3(2.3, 1.75, 1.35), smoothstep(.12, .75, warm + st * .12) * .55); } O = vec4(distant(c, vP), 1.);`,
};

const hex = (h: string) => new Color(h).convertLinearToSRGB();
/** how far the hat is on his head: 0 to 1 */
export const press = { value: 0 };
/** another scene may bend a piece (`shape` changes the point q and the normal m) and add its own light at the end */
export type Change = { last?: Last; shape?: { name: string; code: string; main: string; uniforms: Record<string, { value: unknown }> } };
const lines = new Map<string, RawShaderMaterial>();
const lineOf = (kind: Kind, thin: number, ink: string, { last, shape }: Change) => {
  const key = [kind === 'hair' || kind === 'face' ? kind : '', thin, ink, last?.name, shape?.name].join();
  if (!lines.has(key))
    lines.set(
      key,
      new RawShaderMaterial({
        glslVersion: GLSL3,
        side: BackSide,
        uniforms: { ...air, uSag: mood.uSag, uThin: { value: thin }, uPress: press, uTone: { value: hex(ink) }, ...last?.uniforms, ...shape?.uniforms },
        vertexShader: vertex(true, kind, shape),
        fragmentShader: `${glsl}${last?.code ?? ''}\nuniform vec3 uTone; in vec3 vP; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; O = vec4(distant(uTone * mix(vec3(1.), figShade * 1.6, .4), vP), 1.); ${last ? 'O = last(O, vec3(0.), vP);' : ''} }`,
      }),
    );
  return lines.get(key)!;
};
/** One piece of him: the form, its colours, and the drawn line around it */
export const piece = (g: BufferGeometry, kind: Kind, tone: string, dark: string, shine = '#ffffff', ink = '#2b1a2b', change: Change = {}) => {
  const turn: { value: Matrix4 | null } = { value: null };
  const skin = kind === 'skin' || kind === 'face';
  const { last, shape } = change;
  const mesh = new Mesh(
    g,
    new RawShaderMaterial({
      glslVersion: GLSL3,
      side: FrontSide,
      uniforms: { ...air, ...mood, uPress: press, uThin: { value: 1 }, uTone: { value: hex(tone) }, uDark: { value: hex(dark) }, uShine: { value: hex(shine) }, uTurn: turn, uWarm: { value: skin ? 0.25 : kind === 'hair' ? 0.3 : 0.7 }, uFair: { value: skin ? 0.42 : tone === '#f3f6ff' ? 0.4 : 0 }, ...last?.uniforms, ...shape?.uniforms },
      vertexShader: vertex(false, kind, shape),
      fragmentShader: `${glsl}${celLight}${FORM}${last?.code ?? ''}\nuniform vec3 uTone, uDark, uShine; uniform mat4 uTurn; ${kind === 'face' ? FACE : ''}\nin vec3 vP, vN, vL; in vec4 vA; in float vOpen; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; vec3 n = normalize(vN); float g = texture(uStroke, vL.xz * .7 + vL.yy * vec2(.5, .9)).z - .5; ${paints[kind]} ${last ? 'O = last(O, n, vP);' : ''} }`,
    }),
  );
  turn.value = mesh.matrixWorld;
  const out = new Group();
  const line = new Mesh(g, lineOf(kind, kind === 'hair' ? 0.62 : 0.9, ink, change));
  line.name = 'line';
  out.add(mesh, line);
  return out;
};
