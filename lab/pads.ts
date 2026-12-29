/** Lotus from above, painted once: leaves with a notch, two flowers and a bud. ?px=120 is one unit. */
const q = new URLSearchParams(location.search);
const px = Number(q.get('px') ?? 120);
const [W, H] = [9, 8];
const canvas = document.querySelector('canvas')!;
[canvas.width, canvas.height] = [Math.round(W * px), Math.round(H * px)];
const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })!;
/* x, y, radius, turn, shade */
const leaves = [[2.05, 5.35, 1.75, 0.4, 0.1], [4.7, 6.35, 1.12, 2.2, -0.1], [1.35, 2.75, 1.22, 5.2, -0.05], [3.75, 3.85, 1.42, 3.6, 0.16], [6.35, 5.0, 1.3, 1.2, 0.02], [3.35, 1.45, 1.02, 4.4, 0.1], [5.75, 2.65, 1.02, 0.1, -0.12], [7.75, 6.4, 0.82, 3.0, 0.08], [7.9, 3.75, 0.62, 5.8, 0.0], [0.75, 0.95, 0.6, 1.9, 0.06]];
const flowers = [[3.0, 4.55, 1.12, 0.2, 0], [6.15, 3.75, 0.82, 1.1, 1], [1.5, 1.65, 0.5, 2.0, 2]];
const frag = `#version 300 es
precision highp float;
uniform vec2 uSize; out vec4 O;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 7.) * .15; }
const vec3 INK = vec3(.11, .1, .2); const vec2 SUN = vec2(-.52, -.85);
vec3 LEAF[${leaves.length}] = vec3[](${leaves.map((l) => `vec3(${l[0].toFixed(2)}, ${l[1].toFixed(2)}, ${l[2].toFixed(2)})`).join(', ')});
vec2 LEAFX[${leaves.length}] = vec2[](${leaves.map((l) => `vec2(${l[3].toFixed(2)}, ${l[4].toFixed(2)})`).join(', ')});
vec3 BLOOM[${flowers.length}] = vec3[](${flowers.map((l) => `vec3(${l[0].toFixed(2)}, ${l[1].toFixed(2)}, ${l[2].toFixed(2)})`).join(', ')});
vec2 BLOOMX[${flowers.length}] = vec2[](${flowers.map((l) => `vec2(${l[3].toFixed(2)}, ${l[4].toFixed(2)})`).join(', ')});
void over(inout vec4 c, vec3 col, float a) { float o = a + c.a * (1. - a); c.rgb = o > 0. ? (col * a + c.rgb * c.a * (1. - a)) / o : col; c.a = o; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize.x * ${W.toFixed(2)}; float px = ${W.toFixed(2)} / uSize.x; vec4 c = vec4(0.);
  /* their shadow on the water */
  for (int i = 0; i < ${leaves.length}; i++) { vec2 r = p - LEAF[i].xy - vec2(.16, .3); over(c, vec3(.03, .07, .2), smoothstep(LEAF[i].z + .1, LEAF[i].z - .22, length(r)) * .34 * (1. - c.a)); }
  for (int i = 0; i < ${leaves.length}; i++) {
    vec2 r = p - LEAF[i].xy; float R = LEAF[i].z, a = atan(r.y, r.x), t = LEAFX[i].x, l = length(r), k = mod(a - t + 3.14159, 6.28318) - 3.14159;
    float rim = R * (1. + .022 * sin(a * 9. + t * 7.) + .014 * sin(a * 17. + t)); float notch = abs(k) * l - .05 - .15 * smoothstep(0., R, l) ; float d = max(l - rim, -notch); if (l < .05) d = -.02;
    float in1 = smoothstep(px, -px, d); if (d > .06) continue;
    float grain = fbm(p * vec2(2.4, 2.8) + t * 9.), fine = fbm(p * 14. + t); float veins = abs(fract(k / 6.28318 * 11. + .5) - .5) * 6.28318 / 11. * l; float fold = sin(k * 11.) * .5 + .5;
    float v = .52 + LEAFX[i].y + dot(r / R, SUN) * .24 + (grain - .5) * .42 + (fold - .5) * .16 * smoothstep(.1, .6, l / R);
    vec3 col = mix(vec3(.075, .28, .30), vec3(.12, .43, .36), smoothstep(.3, .34, v)); col = mix(col, vec3(.27, .62, .40), smoothstep(.53, .57, v)); col = mix(col, vec3(.62, .84, .48), smoothstep(.77, .81, v));
    col = mix(col, vec3(.55, .80, .52), smoothstep(.022 * (1.25 - l / R) + px, .022 * (1.25 - l / R) - px, veins) * step(.12, l) * .75); col = mix(col, vec3(.80, .93, .62), smoothstep(.055, .03, abs(rim - l - .075)) * smoothstep(-.1, .5, dot(normalize(r), SUN)) * .8); col *= .97 + .08 * fine;
    /* a drop of dew */
    { vec2 e = r - vec2(cos(t + 2.4), sin(t + 2.4)) * R * .55; float q = length(e); col = mix(col, vec3(.80, .97, .92), smoothstep(.07 + px, .07 - px, q) * .6); col = mix(col, vec3(1.), smoothstep(.022 + px, .022 - px, length(e - SUN * .03))); }
    col = mix(col, INK, smoothstep(.032 + px, .032 - px, abs(d + .014)) * .95); over(c, col, max(in1, smoothstep(.02 + px, .02 - px, d)));
  }
  for (int i = 0; i < ${flowers.length}; i++) {
    vec2 r = p - BLOOM[i].xy; float R = BLOOM[i].z; if (length(r) > R * 1.5) continue; bool pale = BLOOMX[i].y > .5 && BLOOMX[i].y < 1.5;
    { vec2 e = r - vec2(.12, .2); over(c, vec3(.03, .07, .2), smoothstep(R * 1.05, R * .55, length(e)) * .38); }
    for (int ring = 0; ring < 3; ring++) {
      float n = ring == 0 ? 9. : ring == 1 ? 8. : 6., len = R * (ring == 0 ? 1. : ring == 1 ? .78 : .52), wide = len * (ring == 2 ? .34 : .3), off = BLOOMX[i].x + float(ring) * .37;
      for (int m = 0; m < 2; m++) for (float j = float(m); j < n; j += 2.) {
        float a = off + j / n * 6.28318 + .08 * sin(j * 3.); vec2 u = vec2(cos(a), sin(a)), e = vec2(dot(r, u), dot(r, vec2(-u.y, u.x))); float x = e.x / len; if (x < 0. || x > 1.06) continue;
        float w = wide * pow(max(sin(3.14159 * pow(clamp(x, 0., 1.), .82)), 0.), .72), d = abs(e.y) - w; float in1 = smoothstep(px, -px, d) * step(x, 1.); vec3 tip = pale ? vec3(1., .80, .84) : vec3(.98, .36, .56), root = pale ? vec3(1., .97, .92) : vec3(1., .86, .88);
        vec3 col = mix(root, tip, smoothstep(.25, 1., x)); float shade = dot(vec2(-u.y, u.x) * sign(e.y), SUN) * abs(e.y) / max(w, .01) + dot(u, SUN) * .35; col = mix(col * vec3(.80, .66, .86), col, smoothstep(-.32, -.24, shade)); col = mix(col, vec3(1., .97, .95), smoothstep(.55, .62, shade) * .7); col = mix(col, tip * vec3(.86, .6, .78), smoothstep(.012, .004, abs(e.y)) * .35 + smoothstep(.01, .003, abs(abs(e.y) - w * .5)) * .22);
        col = mix(col, vec3(.36, .10, .28), smoothstep(.03 + px, .03 - px, abs(d + .008)) * .92); over(c, col, max(in1, smoothstep(.018 + px, .018 - px, d) * step(x, 1.02)));
      }
    }
    if (BLOOMX[i].y < 1.5) { float l = length(r), a = atan(r.y, r.x); float g = R * .2; vec3 col = mix(vec3(.93, .66, .18), vec3(1., .90, .42), smoothstep(-.2, .3, dot(r / g, SUN))); float dots = smoothstep(.035, .02, abs(l - g * .62) + .04 * abs(sin(a * 4.))) ; col = mix(col, vec3(.6, .36, .1), dots); col = mix(col, INK, smoothstep(.028, .012, abs(l - g)) * .8); float st = smoothstep(.02, .006, abs(l - g * 1.35 - .03 * sin(a * 22.)) - .01) * step(.0, sin(a * 22.)); over(c, vec3(1., .86, .4), st); over(c, col, smoothstep(g + px, g - px, l)); }
  }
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
gl.enable(gl.SCISSOR_TEST);
for (let y = 0; y < canvas.height; y += 80) { gl.scissor(0, y, canvas.width, 80); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
Object.assign(window, { __ready: true });
