/** Eight koi seen from above, painted once from distance fields: ?px=512 is the length of one fish in the picture. Two columns, four rows. */
const q = new URLSearchParams(location.search);
const px = Number(q.get('px') ?? 512);
const canvas = document.querySelector('canvas')!;
[canvas.width, canvas.height] = [px * 2, px * 2];
const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })!;
const frag = `#version 300 es
precision highp float;
uniform vec2 uSize; out vec4 O;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 7.) * .15; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float egg(vec2 p, vec2 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float limb(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 ba = b - a; float t = clamp(dot(p - a, ba) / dot(ba, ba), 0., 1.); return length(p - a - ba * t) - mix(ra, rb, t); }
/* the body: x runs from the nose (0) to the tail (2), one unit is half a picture */
float body(vec2 p) { float d = egg(p - vec2(.58, 0.), vec2(.5, .186)); d = smin(d, egg(p - vec2(.24, 0.), vec2(.18, .118)), .16); return smin(d, limb(p, vec2(.74, 0.), vec2(1.36, 0.), .142, .036), .14); }
/* a fan of rays: x is the distance to its edge, y runs from the root to the edge, z across the rays */
vec3 fan(vec2 p, vec2 root, float dir, float wide, float len, float cut) { p -= root; float a = atan(p.y, p.x) - dir; a = mod(a + 3.14159, 6.28318) - 3.14159; float l = length(p), k = a / wide, R = len * (1. - .34 * k * k + cut * abs(k)) ; float d = max(l - R, (abs(k) - 1.) * l * wide * .9); return vec3(d, l / R, k); }
void main() {
  vec2 g = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / (uSize.x * .5); int kind = int(floor(g.x)) + 2 * int(floor(g.y * 2.)); vec2 p = vec2(fract(g.x) * 2., fract(g.y * 2.) - .5); float s = float(kind) * 17.3;
  vec3 base, shade, lit, spot, edge, fin; float much = .5; vec2 big = vec2(2.6, 3.4);
  if (kind == 0) { base = vec3(1., .955, .9); shade = vec3(.80, .74, .88); lit = vec3(1.); spot = vec3(.96, .24, .12); edge = vec3(1., .5, .28); fin = vec3(1., .86, .8); }
  else if (kind == 1) { base = vec3(1., .42, .1); shade = vec3(.82, .2, .1); lit = vec3(1., .7, .3); spot = vec3(1., .62, .2); edge = vec3(1., .54, .16); fin = vec3(1., .66, .28); much = .62; }
  else if (kind == 2) { base = vec3(1., .79, .2); shade = vec3(.9, .5, .1); lit = vec3(1., .95, .62); spot = vec3(1., .9, .46); edge = base; fin = vec3(1., .88, .42); much = .6; }
  else if (kind == 3) { base = vec3(.2, .17, .33); shade = vec3(.12, .09, .24); lit = vec3(.42, .38, .62); spot = vec3(1., .33, .14); edge = vec3(1., .93, .86); fin = vec3(1., .72, .66); much = .44; }
  else if (kind == 4) { base = vec3(.36, .72, .98); shade = vec3(.2, .42, .8); lit = vec3(.72, .93, 1.); spot = vec3(1., .5, .2); edge = vec3(1., .78, .5); fin = vec3(.66, .9, 1.); much = .68; }
  else if (kind == 5) { base = vec3(1., .96, .93); shade = vec3(.82, .75, .9); lit = vec3(1.); spot = vec3(.93, .12, .16); edge = vec3(1., .42, .36); fin = vec3(1., .82, .82); much = 9.; }
  else if (kind == 6) { base = vec3(1., .5, .66); shade = vec3(.78, .3, .62); lit = vec3(1., .82, .86); spot = vec3(1., .95, .9); edge = vec3(1., .74, .76); fin = vec3(1., .72, .84); much = .54; }
  else { base = vec3(.18, .83, .76); shade = vec3(.08, .54, .64); lit = vec3(.7, 1., .9); spot = vec3(1., .92, .5); edge = vec3(.72, .97, .68); fin = vec3(.62, 1., .88); much = .58; }
  const vec3 INK = vec3(.15, .08, .2); const float LINE = .0125; float px = 2. / (uSize.x * .5);
  float n = fbm(p * vec2(2.2, 6.) + s), fine = fbm(p * vec2(14., 30.) + s);
  float D = body(p); vec4 c = vec4(0.);
  /* tail, belly fins and breast fins: thin skin on rays */
  for (int i = 0; i < 6; i++) {
    float side = i % 2 == 0 ? 1. : -1.; vec3 f = i < 2 ? fan(p, vec2(1.29, 0.), side * .3, .4, .68, -.16) : i < 4 ? fan(p, vec2(.94, side * .08), side * .6, .44, .24, 0.) : fan(p, vec2(.44, side * .115), side * .92, .56, .38, 0.);
    f.x += (noise(vec2(f.z * 5., s + float(i))) - .5) * .02 * smoothstep(.6, 1., f.y);
    float in1 = smoothstep(px, -px, f.x), ray = smoothstep(.62, .95, abs(sin(f.z * (i < 2 ? 12. : 9.)))) * smoothstep(.12, .5, f.y);
    vec3 col = mix(fin, spot, kind == 5 ? 0. : smoothstep(.55, .1, f.y) * .55); col = mix(col, col * vec3(.8, .6, .74), ray * .4); col = mix(col, vec3(1.), smoothstep(.66, 1., f.y) * .5);
    float a = in1 * mix(1., .7, smoothstep(.25, 1., f.y)); float ln = smoothstep(LINE * .8 + px, LINE * .8 - px, abs(f.x + LINE * .3)); col = mix(col, INK, ln * .8); a = max(a, ln * .85);
    c = mix(c, vec4(col, 1.), a); c.a = max(c.a, a);
  }
  /* whiskers */
  { float w = min(limb(p, vec2(.1, .07), vec2(.02, .125), .007, .003), limb(p, vec2(.1, -.07), vec2(.02, -.125), .007, .003)); float a = smoothstep(px, -px, w); c = mix(c, vec4(INK, 1.), a); c.a = max(c.a, a); }
  /* the body in three flat tones, light from the upper left */
  float w = max(.03, .2 * smoothstep(0., .3, p.x) * smoothstep(1.7, .7, p.x)); vec2 e = vec2(.004, 0.); vec2 dn = normalize(vec2(body(p + e.xy) - body(p - e.xy), body(p + e.yx) - body(p - e.yx)) + 1e-6); float up = clamp(1. + D / max(w, .05), 0., 1.); vec3 N = normalize(vec3(dn * up, sqrt(max(.02, 1. - up * up)))); float l = dot(N, normalize(vec3(-.38, -.62, .72))) + (n - .5) * .16;
  float pat = n + (kind == 5 ? 0. : .1 * sin(p.x * 6. + s)); float on = kind == 5 ? smoothstep(.074, .062, length((p - vec2(.27, 0.)) * vec2(1., .92))) : kind == 4 ? smoothstep(.03, -.0, abs(abs(p.y) - .155) - .04) * smoothstep(.15, .3, p.x) * smoothstep(1.15, .95, p.x) : smoothstep(much - .02, much + .02, pat);
  float ring = kind == 5 || kind == 4 ? 0. : smoothstep(much - .07, much - .04, pat) * (1. - on);
  vec3 b = mix(mix(base, edge, ring * (kind == 3 ? 1. : .7)), spot, on); vec3 dark = mix(shade, spot * vec3(.72, .5, .62), on), high = mix(lit, mix(spot, vec3(1.), .42), on);
  vec3 col = mix(dark, b, smoothstep(.28, .34, l)); col = mix(col, high, smoothstep(.86, .9, l) * .75);
  /* scales: a soft net, strongest on the blue one */
  { vec2 u = p * vec2(26., 30.); u.x += mod(floor(u.y), 2.) * .5; vec2 f = fract(u) - vec2(.5, .5); float r = length(vec2(max(f.x, 0.) * 1.1, f.y)); float net = smoothstep(.34, .5, r) * smoothstep(.42, .6, p.x) * smoothstep(1.4, 1.1, p.x) * smoothstep(.0, -.05, D); col = mix(col, dark, net * (kind == 4 ? .7 : .16)); }
  /* back fin, gill, eyes */
  { float k = smoothstep(.55, .62, p.x) * smoothstep(1.12, .98, p.x), r = abs(p.y + .012 * sin(p.x * 9.)) - .017 * k; float a = smoothstep(px, -px, r) * k; col = mix(col, mix(high, vec3(1.), .25), a * .85); col = mix(col, INK, smoothstep(.007 + px, .007 - px, abs(p.y - .02 - .012 * k)) * k * .5); }
  col = mix(col, dark * .8, smoothstep(.012, .004, abs(length((p - vec2(.2, 0.)) * vec2(1., .9)) - .19)) * step(.3, p.x) * smoothstep(.02, .07, abs(p.y)) * .7);
  { vec2 u = vec2(p.x, abs(p.y)) - vec2(.205, .098); float r = length(u * vec2(1., 1.25)); col = mix(col, INK, smoothstep(.024 + px, .024 - px, r)); col = mix(col, vec3(1.), smoothstep(.009 + px, .009 - px, length(u - vec2(-.006, p.y > 0. ? -.004 : .004)))); }
  /* a wet light along the back */
  { float r = abs(p.y + .066 - .02 * cos(p.x * 3.)) - .011 * smoothstep(.3, .45, p.x) * smoothstep(1.1, .7, p.x) - .004 * (fine - .5); col = mix(col, vec3(1.), smoothstep(px * 1.5, -px, r) * smoothstep(.3, .4, p.x) * smoothstep(1.1, .8, p.x) * step(.42, noise(vec2(p.x * 9., s))) * .8); }
  col = mix(col, INK, smoothstep(-LINE - px, -LINE + px, D) * .92);
  float a = smoothstep(px, -px, D); c = mix(c, vec4(col, 1.), a); c.a = max(c.a, a);
  O = c;
}`;
const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
const pr = gl.createProgram()!;
gl.attachShader(pr, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }'));
gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, frag));
gl.linkProgram(pr);
gl.useProgram(pr);
gl.uniform2f(gl.getUniformLocation(pr, 'uSize'), canvas.width, canvas.height);
gl.viewport(0, 0, canvas.width, canvas.height);
gl.drawArrays(gl.TRIANGLES, 0, 3);
gl.finish();
Object.assign(window, { __ready: true });
