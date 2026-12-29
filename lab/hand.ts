/** The hand that holds the cards, painted from a distance field: ?layer=back is all of it, ?layer=front only what lies before the cards. */
const q = new URLSearchParams(location.search);
const [W, H] = [12.6, 15.4]; /* cm */
const px = Number(q.get('px') ?? 90);
const canvas = document.querySelector('canvas')!;
[canvas.width, canvas.height] = [Math.round(W * px), Math.round(H * px)];
const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })!;
const frag = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uFront; out vec4 O;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 7.) * .15; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
/* a limb from a to b that gets thinner */
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 ba = b - a; float t = clamp(dot(p - a, ba) / dot(ba, ba), 0., 1.); return length(p - a - ba * t) - mix(ra, rb, t); }
float egg(vec3 p, vec3 c, vec3 r, float turn) { p -= c; float s = sin(turn), k = cos(turn); p.xy = mat2(k, s, -s, k) * p.xy; float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
const vec3 TA = vec3(2.35, -2.7, .1), TB = vec3(3.2, .2, 1.), TC = vec3(2.62, 2.75, 1.35), TD = vec3(1.42, 4.55, .8);
float skin(vec3 p) {
  vec3 w = p; w.z = (w.z + .9) * 1.34 - .9;
  float d = limb(w, vec3(1.3, -10.5, -1.), vec3(.35, -5.3, -.9), 2.55, 2.3) / 1.2;
  vec3 b = abs(p - vec3(-.1, -1.7, -1.5)) - vec3(3., 3., .5); d = smin(d, length(max(b, 0.)) + min(max(b.x, max(b.y, b.z)), 0.) - .8, 1.3);
  d = smin(d, egg(p, vec3(-2.35, -2.9, -.75), vec3(1.65, 2.95, 1.3), .1), .8);
  d = smin(d, egg(p, vec3(2.05, -2.55, -.2), vec3(1.95, 2.9, 1.5), -.22), .75);
  float t = limb(p, TA, TB, 1.6, 1.24); t = smin(t, limb(p, TB, TC, 1.2, 1.02), .7); t = smin(t, limb(p, TC, TD, 1.03, .82), .5);
  t = smin(t, egg(p, mix(TC, TD, .72) + vec3(-.05, 0, -.1), vec3(1.02, 1.25, .84), .6), .35);
  return smin(d, t, .9);
}
float cuff(vec3 p) {
  vec3 w = p; float s = -.17; w.xy = mat2(cos(s), sin(s), -sin(s), cos(s)) * (p.xy - vec2(.5, -6.1)); w.z = (p.z + .95) * 1.22;
  float fold = sin(w.x * 1.7 + w.y * .8) * .07 + sin(w.x * 3.1 - w.y * 1.9 + 1.) * .045;
  float r = length(w.xz), body = max(abs(r - (2.95 - w.y * .06 + fold)) - .16, abs(w.y + 3.4) - 3.4);
  float band = length(max(vec2(abs(r - 3.12 - fold * .5) - .16, abs(w.y + .62) - .62), 0.)) - .1;
  return min(body - .04, band);
}
vec2 map(vec3 p) { float a = skin(p), b = cuff(p); if (uFront > .5) { a = max(a, -p.z); b = 9.; } return a < b ? vec2(a, 0.) : vec2(b, 1.); }
vec3 slope(vec3 p) { vec2 e = vec2(.004, 0.); return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)); }
float bend(vec2 p, vec2 a, vec2 b, vec2 c) { float d = 1e3; vec2 l = a; for (int i = 1; i <= 22; i++) { float t = float(i) / 22.; vec2 n = mix(mix(a, b, t), mix(b, c, t), t), ab = n - l; d = min(d, length(p - l - ab * clamp(dot(p - l, ab) / dot(ab, ab), 0., 1.)) + .035 * abs(t - .4)); l = n; } return d; }
void main() {
  vec2 u = vec2(gl_FragCoord.x / uSize.x * ${W.toFixed(1)} - 6., gl_FragCoord.y / uSize.y * ${H.toFixed(1)} - 9.4);
  vec3 p = vec3(u, 6.); float near = 1e3, z = 0.; vec2 m; bool hit = false;
  for (int i = 0; i < 150; i++) { m = map(p); near = min(near, m.x); if (m.x < .003) { hit = true; break; } p.z -= m.x * .75; if (p.z < (uFront > .5 ? -.02 : -5.)) break; }
  const vec3 INK = vec3(.165, .094, .188); const float LINE = .075;
  float g = fbm(u * vec2(1.5, 2.6)) - .5, fine = fbm(u * 9.) - .5;
  if (!hit) { float a = 1. - smoothstep(LINE * .8, LINE, near); if (uFront > .5) a *= smoothstep(-3.5, -2.7, u.y + max(0., u.x - .8) * 1.4) * step(-.1, u.x + .1 * u.y) * smoothstep(-4.95, -4.5, u.y); O = vec4(INK, a); return; }
  vec3 n = slope(p), L = normalize(vec3(-.5, .74, .62));
  float ao = 0., s = .12; for (int i = 0; i < 5; i++) { ao += (s - map(p + n * s).x) / s * .2; s *= 1.7; }
  float l = dot(n, L) * .5 + .5 - ao * .22 + g * .07 + fine * .02;
  vec3 c;
  if (m.y < .5) {
    c = mix(vec3(.72, .44, .42), vec3(.96, .745, .57), smoothstep(.47, .53, l)); c = mix(c, vec3(1., .84, .67), smoothstep(.83, .87, l - g * .04) * .7);
    c = mix(c, vec3(.93, .55, .45), .28 * (1. - smoothstep(.3, 1.5, length(p - TD))) + .2 * (1. - smoothstep(.2, 1.1, length(p - TC))));
    /* the nail */
    vec3 ax = normalize(TD - TC), side = normalize(cross(ax, vec3(.25, .1, 1.))); vec3 r = p - mix(TC, TD, .93); vec2 k = vec2(dot(r, side) / .5, dot(r, ax) / .68); float nail = pow(pow(abs(k.x), 2.6) + pow(abs(k.y), 2.6), 1. / 2.6);
    c = mix(c, mix(vec3(1., .85, .76), vec3(1., .93, .87), smoothstep(.45, .5, k.y + k.x * .3)), 1. - smoothstep(.93, .97, nail)); c = mix(c, vec3(.62, .33, .32), (1. - smoothstep(.03, .07, abs(nail - 1.))) * .8);
    /* folds */
    float f = bend(u, vec2(.2, .4), vec2(-.35, -2.9), vec2(1.1, -5.)); c = mix(c, vec3(.62, .34, .33), (1. - smoothstep(.02, .06, f)) * .85);
    f = min(bend(u, vec2(-1.6, -5.35), vec2(.2, -5.75), vec2(1.9, -5.2)), bend(u, vec2(1.72, 2.75), vec2(2.3, 3.18), vec2(3.02, 3.2))); f = min(f, bend(u, vec2(1.78, 2.4), vec2(2.35, 2.82), vec2(3.1, 2.8))); c = mix(c, vec3(.62, .34, .33), (1. - smoothstep(.015, .05, f)) * .65);
  } else c = mix(vec3(.70, .62, .78), vec3(.985, .945, .87), smoothstep(.45, .51, l + fine * .08));
  /* a line where the form turns away */
  float face = n.z; c = mix(INK, c, smoothstep(.16, .24, face + g * .06));
  float a = 1.;
  if (uFront > .5) a = step(-.1, u.x + .1 * u.y) * smoothstep(-3.5, -2.7, u.y + max(0., u.x - .8) * 1.4) * smoothstep(-4.95, -4.5, u.y);
  O = vec4(c, a);
}`;
const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
const pr = gl.createProgram()!;
gl.attachShader(pr, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }'));
gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, frag));
gl.linkProgram(pr);
gl.useProgram(pr);
gl.uniform2f(gl.getUniformLocation(pr, 'uSize'), canvas.width, canvas.height);
gl.uniform1f(gl.getUniformLocation(pr, 'uFront'), q.get('layer') === 'front' ? 1 : 0);
gl.viewport(0, 0, canvas.width, canvas.height);
/* in strips, so that a slow chip does not lose the page */
gl.enable(gl.SCISSOR_TEST);
for (let y = 0; y < canvas.height; y += 60) { gl.scissor(0, y, canvas.width, 60); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
Object.assign(window, { __ready: true });
