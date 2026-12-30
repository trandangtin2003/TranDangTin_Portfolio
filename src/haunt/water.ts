import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, RawShaderMaterial, Vector4, type Texture } from 'three';
import { air, glsl } from '../bay/light';
import { dark, GLASS } from './paint';

/* Rings and foam where things stand in the water, light that falls on it, and everything that flies: drops and petals. */

const RINGS = 8;
export const createSea = (mirror: Texture) => {
  const uRings = { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, 9, 0)) };
  /** what stands in the water: x, z, half width, half depth; how much foam */
  const uFeet = { value: [new Vector4(0, 0.05, 0.45, 0.34), new Vector4(0, 0.8, 0.5, 0.17)] };
  const uFoam = { value: [0, 0] };
  const uKeyGlow = { value: new Vector4(0.4, 0.82, 0, 0) };
  /** 0: the water of the page; 1: a black mirror around the computer, that ends before the picture does */
  const uBlack = { value: 0 };
  /** the ring of daylight on the picture, in pixels: centre, radius, softness */
  const uDay = { value: new Vector4(0, 0, 0, 1) };
  /** where the picture in the page ends, in pixels: left, right, bottom, top. Rings and the black water fade out before it */
  const uHem = { value: new Vector4(-1e6, 1e6, -1e6, 1e6) };
  const plane = new Mesh(
    new PlaneGeometry(90, 60).rotateX(-Math.PI / 2).translate(0, 0.001, -24),
    new RawShaderMaterial({
      glslVersion: GLSL3, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: NormalBlending,
      uniforms: { ...air, ...dark, uRings, uFeet, uFoam, uKeyGlow, uBlack, uDay, uHem, uMirror: { value: mirror } },
      vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${glsl}\nuniform vec4 uRings[${RINGS}], uFeet[2], uNight, uBeam, uKeyGlow, uDawn, uDay, uHem; uniform float uFoam[2], uBlack; uniform sampler2D uMirror; in vec3 vP; out vec4 O;
uniform float uDrop;
float slab(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  /* the water behind the monitor is not seen through its glass */
  if (vP.z < ${GLASS.z.toFixed(3)}) { vec2 r = abs(uEye.xy + (vP.xy - uEye.xy) * ((${GLASS.z.toFixed(3)} - uEye.z) / (vP.z - uEye.z)) - vec2(0., ${GLASS.y.toFixed(3)} - uDrop)) - vec2(${(GLASS.w / 2 + 0.03).toFixed(3)}, ${(GLASS.h / 2 + 0.03).toFixed(3)}); if (max(r.x, r.y) < 0.) discard; }
  vec2 p = vP.xz; float t = uTime, night = uDawn.w < 0. ? uNight.w : uNight.w * smoothstep(uDawn.w - .30, uDawn.w + .04, length(vP - uDawn.xyz)), black = uDawn.w < 0. ? uBlack : uBlack * smoothstep(uDay.z - uDay.w, uDay.z, length(gl_FragCoord.xy - uDay.xy)); vec2 n = vec2(vn(p * 5. + t * .5), vn(p * 5. + 40. - t * .45)) - .5; float foam = 0., shade = 0.; vec2 push = vec2(0.);
  if (black > 0.) { vec2 b = (gl_FragCoord.xy - vec2(mix(uHem.x, uHem.y, .475), mix(uHem.z, uHem.w, .410))) / (vec2(uHem.y - uHem.x, uHem.w - uHem.z) * vec2(.480, .425)); black *= smoothstep(1., .62, length(b) + n.x * .10); }
  for (int i = 0; i < ${RINGS}; i++) { vec4 r = uRings[i]; if (r.z > 3. || r.w < .01) continue; vec2 e = (p - r.xy) * vec2(1., 1.06); float l = length(e), at = .10 + r.z * (.72 + .3 * r.w), on = r.w * smoothstep(2.6, .0, r.z), w = (.016 + .020 * r.z) * (1. - .55 * black); foam = max(foam, on * smoothstep(w, w * .3, abs(l - at + n.x * .05))); foam = max(foam, on * .6 * smoothstep(w * .7, w * .2, abs(l - at + .11 + n.y * .05)) * step(.15, r.z)); push += e / (l + .01) * sin((l - at) * 46.) * exp(-abs(l - at) * 9.) * on; }
  vec4 o = vec4(0.);
  if (black < .999) {
    for (int i = 0; i < 2; i++) { vec4 f = uFeet[i]; float d = slab(p - f.xy + n * .03, f.zw, i == 0 ? .30 : .05); foam = max(foam, uFoam[i] * smoothstep(.026 + .012 * n.x, .010, abs(d - .006))); float k = fract(t * .30 + float(i) * .37); foam = max(foam, uFoam[i] * .55 * (1. - k) * smoothstep(.012, .004, abs(d - .03 - k * .13)) * smoothstep(.40, .55, vn(p * 7. + float(i) * 9.))); shade = max(shade, uFoam[i] * .34 * smoothstep(.20, -.04, d)); }
    vec3 white = mix(vec3(.86, .92, 1.), uNight.rgb * 1.7, night); float a = clamp(foam, 0., 1.) * .88; o = vec4(vec3(.05, .08, .22) * shade, shade); o = o * (1. - a) + vec4(white * a, a);
    float key = uKeyGlow.z * exp(-dot((p - uKeyGlow.xy) * vec2(1.7, 2.3), (p - uKeyGlow.xy) * vec2(1.7, 2.3)) * 2.2); o.rgb += vec3(1., .62, .20) * key * (.10 + .30 * smoothstep(.35, .7, vn(vec2(p.x * 6., p.y * 22. - t))));
    /* beside the computer there are words: no rings over them */ o *= smoothstep(1.5, .95, -p.x) * smoothstep(1.02, .72, p.x) * smoothstep(1.9, 1.3, abs(p.y - .5));
    vec2 hem = min(gl_FragCoord.xy - uHem.xz, uHem.yw - gl_FragCoord.xy) / (uHem.y - uHem.x); o *= smoothstep(0., .10, hem.x) * smoothstep(0., .06, hem.y);
  }
  if (black > .001) {
    /* the mirror: rows of the picture sway a little, more so near the eye; rings bend it */
    vec2 uv = gl_FragCoord.xy / uRes; float row = gl_FragCoord.y / uRes.y; vec2 s = vec2(((vn(vec2(row * 95., t * .9)) - .5) * .0088 + (vn(vec2(row * 31., t * .6 + 9.)) - .5) * .0062) * (uRes.x > uRes.y ? 1. : 1.7), (vn(vec2(uv.x * 26., row * 60. - t * .8)) - .5) * .008); s *= smoothstep(uDepthTop(), uDepthTop() - .16, row) * .8 + .2; vec4 m = texture(uMirror, uv + s + vec2(push.x, push.y * .5) * .016);
    float far = length(vP - uEye); vec3 c = m.rgb * .55 + vec3(.002, .008, .010); c += (uBeam.rgb * uBeam.w * .55 + .03) * foam * .55 * exp(-far * .12); c *= mix(1., .82, smoothstep(.62, .5, vn(vec2(uv.x * 7., row * 80. - t * .5)))); o = mix(o, vec4(c, 1.), black);
  }
  O = o; }`.replace(/uDepthTop\(\)/g, '.52'),
    }),
  );
  plane.renderOrder = 3;
  plane.frustumCulled = false;
  let next = 0;
  return {
    plane, foam: uFoam.value, feet: uFeet.value, glow: uKeyGlow.value, black: uBlack, day: uDay.value, hem: uHem.value,
    ring(x: number, z: number, power: number) { uRings.value[next++ % RINGS].set(x, z, 0, power); },
    step(dt: number) { for (const r of uRings.value) r.z += dt; },
    calm() { for (const r of uRings.value) r.set(0, 0, 9, 0); },
  };
};

/* ---------- things that fly ---------- */

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; kind: number; a: number; va: number; left: number };
const MOST = 150;
export const createSpray = (chance: () => number, landed: (x: number, z: number) => void) => {
  const bits: Bit[] = [];
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const [aAt, aHow] = [new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)];
  aAt.setUsage(DynamicDrawUsage); aHow.setUsage(DynamicDrawUsage);
  g.setAttribute('aAt', aAt); g.setAttribute('aHow', aHow);
  g.instanceCount = 0;
  const mesh = new Mesh(
    g,
    new RawShaderMaterial({
      glslVersion: GLSL3, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: NormalBlending, uniforms: { ...air, ...dark },
      vertexShader: `precision highp float; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uNight, uDawn; in vec3 position; in vec4 aAt, aHow; out vec2 vQ; out vec4 vHow; out float vDark; void main() { vDark = uDawn.w < 0. ? uNight.w : uNight.w * smoothstep(uDawn.w - .30, uDawn.w + .04, length(aAt.xyz - uDawn.xyz)); vQ = position.xy; vHow = aHow; vec4 v = viewMatrix * vec4(aAt.xyz, 1.); float c = cos(aHow.x), s = sin(aHow.x); vec2 q = position.xy * aAt.w * (aHow.y > .5 ? vec2(1., .30 + .70 * abs(sin(aHow.x * 1.7 + aHow.w))) : vec2(.78, 1.)); v.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `${glsl}\nuniform vec4 uNight, uBeam; in vec2 vQ; in vec4 vHow; in float vDark; out vec4 O; void main() { float a; vec3 c; if (vHow.y < .5) { float r = length(vQ * vec2(1., vQ.y > 0. ? .82 : 1.)); a = smoothstep(1., .86, r); c = mix(vec3(.30, .47, .82), vec3(.80, .90, 1.), smoothstep(.72, .66, length(vQ - vec2(-.10, .12)))); c = mix(c, vec3(1.), smoothstep(.32, .22, length(vQ - vec2(-.28, .30)))); } else { float w = .62 * pow(max(1. - abs(vQ.y), 0.), .55) * (1. - .25 * vQ.y); a = smoothstep(.06, -.02, abs(vQ.x) - w); c = mix(vec3(.93, .44, .60), vec3(1., .84, .88), smoothstep(-.9, .9, vQ.y)); if (vHow.w > 4.2) c = mix(vec3(.98, .72, .30), vec3(1., .93, .70), smoothstep(-.9, .9, vQ.y)); }
  c = mix(c, c * (uNight.rgb * 1.6 + uBeam.rgb * uBeam.w * .30), vDark); a *= vHow.z; O = vec4(c * a, a); }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  const add = (b: Bit) => { if (bits.length < MOST) bits.push(b); };
  return {
    mesh,
    /** drops fly up from a place */
    splash(x: number, z: number, power: number, n: number, wide = 0.3) {
      for (let i = 0; i < n; i++) { const a = chance() * Math.PI * 2; const out = wide * (0.6 + chance() * 0.7); const v = power * (0.45 + chance() * 0.75); add({ x: x + Math.cos(a) * out, y: 0.01, z: z + Math.sin(a) * out * 0.8, vx: Math.cos(a) * v * 0.42, vy: v * (0.9 + chance() * 0.7), vz: Math.sin(a) * v * 0.36, size: 0.010 + chance() ** 2 * 0.026, kind: 0, a: 0, va: 0, left: 3 }); }
    },
    /** drops run off something */
    drip(x: number, y: number, z: number) { add({ x, y, z, vx: 0, vy: 0, vz: 0, size: 0.009 + chance() * 0.008, kind: 0, a: 0, va: 0, left: 3 }); },
    /** petals burst out */
    burst(x: number, y: number, z: number, n: number) {
      for (let i = 0; i < n; i++) { const a = chance() * Math.PI * 2; const v = 1.1 + chance() * 1.9; add({ x, y, z, vx: Math.cos(a) * v, vy: 0.9 + chance() * 2.4, vz: 0.2 + Math.sin(a) * v * 0.6, size: 0.020 + chance() * 0.020, kind: 1, a: chance() * 6.3, va: (chance() - 0.5) * 9, left: 3.2 + chance() * 1.6 }); }
    },
    step(dt: number) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        const slow = b.kind ? Math.exp(-dt * 2.1) : 1;
        b.vx *= slow; b.vz *= slow; b.vy = b.kind ? b.vy * slow - 1.25 * dt : b.vy - 6.2 * dt;
        if (b.kind) { b.vx += Math.sin(b.a * 1.3 + i) * 0.5 * dt; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.va * dt; b.left -= dt;
        if (b.y < 0 && b.vy < 0) { if (!b.kind) { if (b.size > 0.024) landed(b.x, b.z); bits.splice(i, 1); continue; } b.y = 0.002; b.vx *= 0.92; b.vz *= 0.92; b.vy = 0; b.va *= 0.9; }
        if (b.left < 0) bits.splice(i, 1);
      }
      bits.forEach((b, i) => { aAt.setXYZW(i, b.x, b.y, b.z, b.size); aHow.setXYZW(i, b.a, b.kind, Math.min(1, b.left * 1.6), (i * 1.7) % 6); });
      g.instanceCount = bits.length;
      aAt.needsUpdate = aHow.needsUpdate = true;
    },
    clear() { bits.length = 0; g.instanceCount = 0; },
  };
};
