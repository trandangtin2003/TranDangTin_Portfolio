/** All light on the first screen is calculated here: seven lamps in the maze, one over his head. No shadow maps, no bought models. */
export const LAMPS = 8;
export const RAYS = 512;

export const common = /* glsl */ `
precision highp float;
uniform sampler2D uRays;
uniform vec4 uLp[${LAMPS}], uLc[${LAMPS}], uLd[${LAMPS}];
uniform vec3 uLens;
uniform float uT, uTaps, uGrain, uVignette, uFog;
uniform vec2 uRes;
/* the dark of the whole page: #0C171B once it has gone through film() */
const vec3 INK = vec3(.0008, .0034, .0048);
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return .5 * vn(p) + .27 * vn(p * 2.1 + 7.) + .15 * vn(p * 4.3 + 3.) + .08 * vn(p * 8.7); }
/* A lamp knows how far it can see in every direction. Farther than that is shadow. */
float shade(int i, vec2 d, float D) {
  float a = atan(d.y, d.x) * .15915494, s = 0., w = .0014 + .0012 * D, j = h1(gl_FragCoord.xy * .731 + float(i)) - .5;
  for (float k = -2.; k <= 2.; k++) {
    if (abs(k) > uTaps) continue;
    float r = texture(uRays, vec2(fract(a + (k + j) * w + 1.), (float(i) + .5) / ${LAMPS}.)).r;
    s += smoothstep(-.06, .06, r - D + .05);
  }
  return s / (2. * uTaps + 1.);
}
vec3 lit(vec3 p, vec3 n, vec3 v, float gloss, float wrap, float bias, out vec3 sp) {
  vec3 o = vec3(0); sp = vec3(0);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 L = uLp[i].xyz - p; vec2 d = -L.xz; float D0 = length(d);
    if (D0 > uLp[i].w || uLc[i].w < .01) continue;
    d *= max(D0 - bias, .01) / D0; float D = length(d), at = 1. - D0 / uLp[i].w; at *= at;
    if (uLd[i].w > .5) at *= smoothstep(uLd[i].z, uLd[i].z + .1, dot(d / D, uLd[i].xy)) * smoothstep(.15, .5, D);
    vec3 l = normalize(L), c = uLc[i].rgb * uLc[i].w * at * shade(i, d, D);
    o += c * clamp((dot(n, l) + wrap) / (1. + wrap), 0., 1.) * smoothstep(-.12, .12, dot(n, l) + wrap * .6);
    sp += c * pow(max(dot(n, normalize(l + v)), 0.), 44.) * gloss;
  }
  return o;
}
vec3 fog(vec3 c, vec3 p) { float d = length(cameraPosition - p); return mix(c, INK, smoothstep(12.8, 18.4, d) * .97 * uFog); }
/* film: exposure, vignette, grain, and the round window into the Scene view */
vec3 film(vec3 c, vec3 bare) {
  float d = distance(gl_FragCoord.xy, uLens.xy), on = step(1., uLens.z), k = (1. - smoothstep(uLens.z - 1.5, uLens.z, d)) * on;
  vec2 vg = gl_FragCoord.xy / uRes - .5; c *= 1. - dot(vg, vg) * uVignette;
  c = 1. - exp(-c * 1.5); c = pow(c, vec3(.4545)); c = mix(c, bare, k);
  c = mix(c, vec3(.55, 1., .82), smoothstep(2.4, .7, abs(d - uLens.z)) * on);
  return c + (h1(gl_FragCoord.xy + fract(uT) * 61.) - .5) * .022 * uGrain;
}
`;

export const vertex = /* glsl */ `
out vec3 vP, vN, vC; out vec2 vU; out float vI;
void main() {
  mat4 m = modelMatrix; vI = 0.;
#ifdef USE_INSTANCING
  m = m * instanceMatrix; vI = fract(instanceMatrix[3][0] * .37 + instanceMatrix[3][2] * .71);
#endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); vU = uv;
#ifdef USE_COLOR
  vC = color;
#else
  vC = vec3(1);
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const io = /* glsl */ `in vec3 vP, vN, vC; in vec2 vU; in float vI; out vec4 O;`;

export const floor = (x0: number, z0: number) => /* glsl */ `${common}${io}
uniform sampler2D uWalls;
void main() {
  vec3 v = normalize(cameraPosition - vP); vec2 ce = vP.xz - vec2(${x0.toFixed(1)}, ${z0.toFixed(1)}), ci = floor(ce), cf = fract(ce);
  vec4 w = texelFetch(uWalls, ivec2(ci), 0); float dw = 1.;
  if (w.r > .5) dw = min(dw, 1. - cf.x); if (w.g > .5) dw = min(dw, 1. - cf.y); if (w.b > .5) dw = min(dw, cf.x); if (w.a > .5) dw = min(dw, cf.y);
  float ao = mix(.25, 1., smoothstep(.05, .45, dw));
  /* wet paving stones */
  vec2 g = ce * 2.; g.x += mod(floor(g.y), 2.) * .5; vec2 id = floor(g), f = fract(g), e2 = min(f, 1. - f); float ed = min(e2.x, e2.y), bev = 1. - smoothstep(.02, .17, ed);
  vec3 n = vec3(0, 1, 0); n.xz += (e2.x < e2.y ? vec2(f.x < .5 ? -1. : 1., 0) : vec2(0, f.y < .5 ? -1. : 1.)) * bev * .7 + (vec2(vn(ce * 9.), vn(ce * 9. + 31.)) - .5) * .5; n = normalize(n);
  float wet = smoothstep(.42, .62, fbm(ce * .6 + 3.));
  vec3 al = vec3(.33, .42, .42) * (.62 + .6 * h1(id)) * mix(.35, 1., smoothstep(.012, .06, ed)) * mix(1., .5, wet) * (.7 + .6 * fbm(ce * 7.)), sp;
  vec3 li = lit(vP, n, v, mix(.35, 2.4, wet), .32, 0., sp);
  float back = smoothstep(1.5, -3.2, vP.z) * smoothstep(-5.2, -3.4, vP.z);
  vec3 c = al * ((vec3(.010, .040, .052) * 1.7 + vec3(.150, .058, .026) * back) * ao + li * 3.4 * mix(ao, 1., .45)) + sp, s2, q = vP + v * .55;
  c += lit(q, vec3(0, 1, 0), v, 0., 1., 0., s2) * (.05 + .13 * fbm(q.xz * 1.3 + vec2(uT * .12, 0.)));
  float ins = smoothstep(.12, .14, dw); vec3 bare = mix(vec3(.17, .18, .2), vec3(.10, .45, .63), ins * .85); vec2 cg = abs(cf - .5);
  bare += .1 * max(smoothstep(.48, .5, cg.x), smoothstep(.48, .5, cg.y)) + .05 * ins * smoothstep(.02, .0, abs(cf.x - cf.y));
  O = vec4(film(fog(c, vP), bare), 1.);
}`;

export const wall = /* glsl */ `${common}${io}
void main() {
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN), n0 = n; vec2 s = abs(n.x) > .5 ? vP.zy : abs(n.z) > .5 ? vP.xy : vP.xz;
  n = normalize(n + (vec3(vn(s * 11.), vn(s * 11. + 9.), vn(s * 11. + 21.)) - .5) * .26);
  float row = floor(s.y * 6.5); vec2 br = vec2(s.x * 2.6 + mod(row, 2.) * .5, s.y * 6.5), bf = fract(br);
  float jo = n0.y > .5 ? 1. : smoothstep(.02, .09, min(min(bf.x, 1. - bf.x) * .5, min(bf.y, 1. - bf.y)));
  vec3 al = vec3(.36, .45, .45) * (.68 + .5 * h1(floor(br) + vI)) * (.7 + .55 * fbm(s * 6.)) * mix(.45, 1., jo), sp; float ao = mix(.32, 1., smoothstep(0., .36, vP.y));
  vec3 li = lit(vP, n, v, .55, .18, .17, sp); float top = smoothstep(.45, .95, n0.y), back = smoothstep(1.5, -3.2, vP.z) * smoothstep(-5.2, -3.4, vP.z);
  vec3 moon = vec3(.024, .092, .118) * (.30 * ao + 1.5 * top + .9 * pow(1. - abs(dot(n0, v)), 3.)) + vec3(.42, .15, .06) * back * (top * .6 + .06);
  vec3 c = al * (moon + li * 3. * mix(1., .55, top) * ao) + sp, bare = vec3(.40, .41, .43) * (.55 + .45 * max(dot(n0, normalize(vec3(.3, 1, .5))), 0.));
  O = vec4(film(fog(c, vP), bare), 1.);
}`;

export const figure = /* glsl */ `${common}${io}
uniform float uFlash;
void main() {
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); bool glow = max(vC.r, max(vC.g, vC.b)) > 1.5; vec3 al = vC * vC, sp;
  vec3 li = lit(vP + vec3(0, -.05, 0), n, v, .5, .35, .42, sp); float rim = pow(1. - max(dot(n, v), 0.), 2.6);
  vec3 c = al * (vec3(.09, .17, .21) * (.35 + .4 * max(n.y, 0.)) + li * 1.25) + sp * .8 + rim * (vec3(.05, .17, .20) + li * .5) + uFlash * vec3(.5, .4, .25);
  if (glow) c = max(vC - 1., 0.) * 3.4;
  O = vec4(film(fog(c, vP), vec3(.52) * (.45 + .55 * max(dot(n, normalize(vec3(.3, 1, .5))), 0.))), 1.);
}`;

export const glow = /* glsl */ `${common}${io}
uniform vec3 uC;
void main() { float d = length(vU - .5) * 2., a = exp(-d * d * 5.) * (1. - d); if (a < 0. || distance(gl_FragCoord.xy, uLens.xy) < uLens.z) discard; O = vec4(uC * a, 1.); }`;

export const line = /* glsl */ `${common}${io}
void main() { if (distance(gl_FragCoord.xy, uLens.xy) > uLens.z) discard; O = vec4(vC, 1.); }`;

export const mist = (top: boolean, k: number) => /* glsl */ `${common}${io}
void main() {
  float a = fbm(vec2(vU.x * 13. + uT * .05, vU.y * 2.2)) * 1.5 * ${top ? 'pow(smoothstep(0., .5, vU.y) * smoothstep(1., .5, vU.y), 1.15) * 1.5' : 'smoothstep(0., .45, vU.y) * smoothstep(1., .45, vU.y)'} * ${k.toFixed(2)};
  vec3 l = uLc[0].rgb * .008 / (1. + pow(abs(vP.x - uLp[0].x) * .35, 2.));
  O = vec4(film(vec3(.0013, .0052, .0073) + l, vec3(.2)), clamp(a, 0., 1.) * step(uLens.z, distance(gl_FragCoord.xy, uLens.xy)));
}`;

/* ---------- the stage: a giant T, him as the letter Í, a giant N, and the lamp that is the accent ---------- */

const stage = /* glsl */ `${common}
in vec3 vS, vN; in vec2 vU; out vec4 O;
uniform sampler2D uMask; uniform vec2 uFrame; uniform vec3 uBarA, uBarB, uPaint, uFire, uAlarm; uniform float uPower, uGround, uSink; uniform vec2 uRoof;
const vec3 LAMP = vec3(1., .74, .46);
float block(vec3 p, vec3 l, float z, bool him, float blur) {
  if (p.z > z - .03 || l.z < z + .03) return 0.;
  float k = (l.z - z) / (l.z - p.z); vec2 q = l.xy + (p.xy - l.xy) * k, uv = q / uFrame * .5 + .5;
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.;
  vec4 m = textureLod(uMask, uv, log2(1. + blur * (1. - k) * 90.)); return him ? m.g : m.r;
}
/* the accent is a bar, so its light is soft: four points along it */
float bar(vec3 p, vec3 n, float wrap) {
  float s = 0., j = h1(gl_FragCoord.xy * .37);
  for (float i = 0.; i < 4.; i++) {
    vec3 l = mix(uBarA, uBarB, (i + j) / 4.), L = l - p; float d2 = dot(L, L), nd = max((dot(n, L / sqrt(d2)) + wrap) / (1. + wrap), 0.);
    s += nd * (1. - max(block(p, l, 0., false, 1.), block(p, l, .9, true, 1.3))) / (1. + d2 * .088);
  }
  return s * .25 * uPower;
}
/* light that climbs up from the maze: his lantern, and the red eyes when they see him */
vec3 below(vec3 p, vec3 n) {
  float h = smoothstep(uGround + 5.4, uGround, p.y), up = .45 + .55 * max(-n.y, 0.) + .25 * max(n.z, 0.);
  return (vec3(1., .46, .13) * uFire.y * exp(-pow((p.x - uFire.x) * .34, 2.)) + vec3(1., .07, .04) * uAlarm.y * exp(-pow((p.x - uAlarm.x) * .40, 2.))) * h * h * up;
}
/* out of the dark at the top, back into it at the bottom */
vec3 sink(vec3 c, float y) { return mix(INK, c, smoothstep(uGround, uGround + uSink, y) * smoothstep(uRoof.x, uRoof.x - uRoof.y, y)); }
`;

export const stageVertex = /* glsl */ `
out vec3 vS, vN; out vec2 vU;
void main() { vS = position; vN = normal; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

export const backdrop = /* glsl */ `${stage}
void main() {
  vec3 p = vS, n = vec3(0, 0, 1); vec3 al = uPaint * (.90 + .20 * fbm(p.xy * .55)) * (.95 + .10 * vn(p.xy * 24.));
  float L = bar(p, n, .05); vec3 c = al * (LAMP * L * 5.0 + vec3(.03, .14, .20) * .07 + below(p, n) * .6);
  vec2 g = abs(fract(p.xy * .5) - .5); vec3 bare = vec3(.13, .14, .155) + .05 * max(smoothstep(.485, .5, g.x), smoothstep(.485, .5, g.y));
  O = vec4(film(sink(c, p.y), bare), 1.);
}`;

export const letter = /* glsl */ `${stage}
void main() {
  vec3 p = vS, n = normalize(vN); vec2 s = abs(n.x) > .6 ? p.zy : abs(n.y) > .6 ? p.xz : p.xy;
  vec3 al = uPaint * (.92 + .20 * fbm(s * .8 + 3.)) * (.94 + .12 * vn(s * 26.)); float L = bar(p, n, .08);
  vec3 c = al * (LAMP * L * 9.6 + vec3(.03, .14, .20) * (.08 + .14 * max(n.z, 0.)) + below(p, n) * 1.5);
  c += LAMP * pow(max(L, 0.), 2.) * .10;
  vec2 g = abs(fract(s) - .5); vec3 bare = vec3(.36, .37, .39) * (.5 + .5 * max(dot(n, normalize(vec3(.3, .8, .7))), 0.)) + .10 * max(smoothstep(.47, .5, g.x), smoothstep(.47, .5, g.y));
  O = vec4(film(sink(c, p.y), bare), 1.);
}`;

export const him = /* glsl */ `${stage}
uniform sampler2D uA, uN;
void main() {
  vec4 t = texture(uA, vU); if (t.a < .004) discard;
  vec3 n = normalize(texture(uN, vU).xyz * 2. - 1.), al = pow(t.rgb, vec3(2.2)), p = vS + vec3(0, 0, n.z * .5);
  float s = 0.; for (float i = 0.; i < 3.; i++) { vec3 L = mix(uBarA, uBarB, (i + .5) / 3.) + vec3(0, -.2, 1.9) - p; float d2 = dot(L, L); s += max((dot(n, L / sqrt(d2)) + .42) / 1.42, 0.) / (1. + d2 * .022); }
  s *= uPower / 3.;
  float dark = smoothstep(.10, .015, max(al.r, max(al.g, al.b))); al = mix(al * vec3(1.06, 1., .93), vec3(dot(al, vec3(.33))) * vec3(.80, .96, 1.), dark * .8);
  vec3 c = al * (vec3(1., .86, .70) * s * s * 4.2 + vec3(.06, .15, .17) * (.50 + .35 * n.y) + below(p, n) * .9);
  /* the red set bounces back onto his cheeks, hair and shoulders */
  float rim = smoothstep(.0, .75, 1. - textureLod(uA, vU, 5.).a) * pow(1. - max(n.z, 0.) * .8, 1.5); c += rim * (uPaint * .62 * uPower * smoothstep(uGround, uGround + 5., p.y) + below(p, vec3(0, -1, 0)) * .35) * (.22 + al);
  O = vec4(film(mix(INK, c, smoothstep(uGround + .04, uGround + 1.75, p.y)), texture(uN, vU).rgb), t.a);
}`;

export const tube = /* glsl */ `${stage}
void main() { O = vec4(film(vec3(1., .93, .80) * mix(.25, 5., uPower), vec3(1., .86, .2)), 1.); }`;

export const cable = /* glsl */ `${stage}
void main() { O = vec4(film(uPaint * .05, vec3(1., .86, .2)), 1.); }`;

/* the glow around the lamp and the haze under it */
export const halo = /* glsl */ `${stage}
void main() {
  if (distance(gl_FragCoord.xy, uLens.xy) < uLens.z) discard;
  vec2 p = vS.xy, a = uBarA.xy, b = uBarB.xy, pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.), d = length(pa - ba * h);
  vec3 c = vec3(1., .60, .28) * (.34 * exp(-d * 2.2) + .15 * exp(-d * .62)) + vec3(1., .80, .52) * .55 * exp(-d * 9.);
  vec2 m = (a + b) * .5; float y = m.y - p.y, w = 1.4 + y * .62;
  c += vec3(1., .72, .42) * .055 * smoothstep(0., .8, y) * exp(-y * .20) * exp(-pow((p.x - m.x) / w, 2.) * 2.2) * (.55 + .9 * fbm(p * .7 + vec2(uT * .05, uT * .08)));
  O = vec4(c * uPower, 1.);
}`;
