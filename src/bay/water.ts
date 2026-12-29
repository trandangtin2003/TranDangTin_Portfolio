import { DoubleSide, GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, Vector4, type Texture } from 'three';
import { air, glsl } from './light';
import { SHORE } from './towers';

export const RINGS = 14;
/** Calm water, painted: the mirrored bay broken into strokes, foam along the rocks, rings, whirlpools and light. */
export const createWater = (mirror: Texture, shore: Texture) => {
  const rings = Array.from({ length: RINGS }, () => new Vector4(0, 0, 99, 0));
  /** place and direction of the boat, and how fast it goes */
  const wake = new Vector4(0, 0, 0, -1);
  const pace = { value: 0 };
  /** the nearest whirlpool: x, z, strength, how far the stone is up */
  const whirl = new Vector4(0, 0, 0, 0);
  /** in the deepest night the plankton of the bay shines where the water is stirred */
  const sea = { value: 0 };
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: { ...air, uMirror: { value: mirror }, uShore: { value: shore }, uRing: { value: rings }, uWhirl: { value: whirl }, uSea: sea, uWake: { value: wake }, uPace: pace },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${glsl}
uniform sampler2D uMirror, uShore; uniform vec4 uRing[${RINGS}], uWhirl, uWake; uniform float uPace, uSea; in vec3 vP; out vec4 O;
void main() {
  vec2 q = vP.xz; vec3 V = vP - uEye; float d = length(V); V /= d; float calm = 1. / (1. + d * .028);
  vec2 wind = uWind.xy * uTime;
  /* two layers of brush strokes run over each other; lying flat because the eye is low */
  vec3 a = texture(uStroke, q * vec2(.021, .052) + vec2(.0021, .0092) * uTime).rgb, b = texture(uStroke, q * vec2(.067, .15) + vec2(-.0062, .015) * uTime).rgb, e = texture(uStroke, q * vec2(.18, .46) + vec2(.011, .034) * uTime).rgb;
  vec2 n = (a.xy - .5) * 1.1 + (b.xy - .5) * .85 + (e.xy - .5) * .5 * calm; float foam = 0., shade = 0., live = 0., curl = 0.;
  /* whirlpools: foam lines that turn and run inwards */
  { vec4 w = uWhirl; vec2 r = q - w.xy; float l = length(r); if (l < 9.5 && w.z > .01) { float on = smoothstep(9.2, 6.6, l + (b.x - .5) * 2.) * w.z, turn = atan(r.y, r.x) * 2. + 8.4 * log(l + .5) + uTime * 2.7 + (b.x - .5) * 2.4, arm = smoothstep(.34, .8, sin(turn) * .5 + .5);
    curl = arm * on * smoothstep(.4, 1.5, l) * smoothstep(.2, .46, b.z * .6 + a.z * .4) * mix(1., .35, w.w); foam = max(foam, curl); foam = max(foam, smoothstep(1.1, .3, l) * on * (1. - w.w)); live = max(live, on * .7); shade += on * (smoothstep(5.2, .6, l) * .55 + (1. - arm) * mix(.46, .26, uStars)) * (1. - .55 * w.w); n += (vec2(-r.y, r.x) * .7 - r * .4) / (l + .4) * on * .6; } }
  /* rings from the paddle, from drops, from the visitor's finger */
  for (int i = 0; i < ${RINGS}; i++) { vec4 r = uRing[i]; if (r.z > 4.) continue; float l = distance(q, r.xy), R = .25 + r.z * 1.25, k = l - R, on = r.w * smoothstep(4., .0, r.z); float ring = smoothstep(.09 + r.z * .03, .0, abs(k + (b.x - .5) * .16)) + .55 * smoothstep(.07, .0, abs(k + .45 + r.z * .08)) * step(.3, r.z); foam = max(foam, ring * on * smoothstep(.2, .55, b.z + .25)); live = max(live, on * exp(-k * k * 2.2) + on * exp(-l * l * .5) * .6); n += normalize(q - r.xy + 1e-4) * sin(k * 7.) * exp(-abs(k) * 2.2) * on * .55; }
  /* the boat: a dark line of water under the hull, foam at the bow, a wake that opens behind it */
  { vec2 r = q - uWake.xy; float al = dot(r, uWake.zw), ac = dot(r, vec2(-uWake.w, uWake.z)), hull = length(vec2(ac / 1.02, al / 2.72)); shade += smoothstep(1.35, .85, hull) * .55; foam = max(foam, smoothstep(.1, .02, abs(hull - 1.06 + (b.x - .5) * .16)) * (.35 + .65 * uPace));
    float back = 2.2 - al; if (back > 0. && back < 30.) { float w = .55 + back * .27, k = abs(ac) - w + (b.x - .5) * .5; foam = max(foam, smoothstep(.2 + back * .016, .02, abs(k)) * uPace * exp(-back * .1) * smoothstep(.35, .62, b.z * .6 + a.z * .4 + .12)); n += vec2(sign(ac), 0.) * smoothstep(1.2, 0., abs(k)) * uPace * exp(-back * .09) * .6; foam = max(foam, smoothstep(.55, .72, b.z * .6 + e.z * .4) * smoothstep(w * .7, 0., abs(ac)) * uPace * exp(-back * .22) * .7); live = max(live, uPace * exp(-back * .075) * smoothstep(w + .9, w * .2, abs(ac))); } }
  /* along the rocks */
  vec2 su = (q - vec2(${SHORE.x.toFixed(1)}, ${SHORE.z.toFixed(1)})) / vec2(${SHORE.w.toFixed(1)}, ${SHORE.d.toFixed(1)}); float sh = 9.; if (su.x > 0. && su.y > 0. && su.x < 1. && su.y < 1.) sh = texture(uShore, su).r * 9.; sh += (b.x - .5) * 1.1;
  foam = max(foam, smoothstep(.42, .1, sh) * .9); foam = max(foam, smoothstep(.72, .9, sin(sh * 3.6 - uTime * .9) * .5 + .5) * smoothstep(3.4, .6, sh) * smoothstep(.42, .62, a.z * .6 + b.z * .5) * .8); shade += smoothstep(2.6, 0., sh) * .28;
  /* the mirror, broken more where it is farther away from what it shows */
  vec2 s = gl_FragCoord.xy / uRes; vec2 off = vec2(n.x * .55, n.y * 1.5) * (.014 + .05 * calm); vec3 r = texture(uMirror, clamp(s + off, .002, .998)).rgb;
  float face = pow(1. - max(-V.y, 0.), 2.6); vec3 deep = mix(seaNear, mix(seaNear, seaFar, .5), smoothstep(6., 90., d)); deep *= .88 + .24 * smoothstep(.35, .7, a.z);
  vec3 c = mix(deep, r, clamp(.24 + .72 * face, 0., .95)); c = mix(c, seaNear * .55, clamp(shade, 0., .8));
  /* the sun and the moon lay a road of short strokes on the water */
  vec3 rf = reflect(V, normalize(vec3(n.x * .22, 1., n.y * .22))); vec3 sd = normalize(vec3(uSun.x, max(uSun.y, .05), uSun.z)); float road = pow(max(dot(normalize(rf.xz), normalize(sd.xz)), 0.), 90.) * smoothstep(.5, .0, abs(rf.y - sd.y)); float dab = smoothstep(.56, .7, b.z * .55 + e.z * .5 + road * .22);
  c = mix(c, sunCol, road * dab * uGlow * .9); vec3 md = uMoon; road = pow(max(dot(normalize(rf.xz), normalize(md.xz)), 0.), 120.) * smoothstep(-.02, .12, md.y) * (1. - smoothstep(.4, .62, md.y)) * smoothstep(.7, .1, abs(rf.y - md.y)); c = mix(c, mix(vec3(1., .82, .58), vec3(.93, .94, .96), uStars), road * smoothstep(.56, .7, b.z * .55 + e.z * .5 + road * .2) * .85);
  /* warm pools under the lamps */
  for (int i = 0; i < 8; i++) { vec4 L = uLight[i]; if (L.w < .01) continue; vec2 v = (q - L.xz) * vec2(1., .55); float k = exp(-dot(v, v) * .42) * L.w * min(uLamps, 1.15); c = mix(c, vec3(1., .62, .3), min(.85, k * (.16 + .5 * smoothstep(.45, .7, b.z * .6 + e.z * .4)))); }
  vec3 fc = mix(mix(haze, sunCol, .45), vec3(.75, .84, 1.), uStars * .55); fc = mix(fc, vec3(.55, .98, 1.), uSea); c = mix(c, fc, clamp(foam, 0., 1.) * mix(mix(.9, .55, uStars), .95, uSea) / (1. + d * .012));
  c = mix(c, mix(fc, vec3(1.), .6), curl * .55);
  if (uSea > .01) c += vec3(.03, .5, .6) * live * uSea * (.25 + 1.1 * smoothstep(.45, .72, b.z * .5 + e.z * .5));
  c = distant(c, vec3(vP.x, 2.5, vP.z)); O = vec4(c, 1.);
}`,
  });
  const plane = new Mesh(new PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), material);
  plane.frustumCulled = false;
  plane.renderOrder = 5;
  let next = 0;
  return {
    mesh: plane,
    wake,
    whirl,
    sea,
    pace(v: number) {
      pace.value += (v - pace.value) * 0.06;
    },
    ring(x: number, z: number, power = 1) {
      rings[next].set(x, z, 0, power);
      next = (next + 1) % RINGS;
    },
    step(dt: number) {
      for (const r of rings) r.z += dt;
    },
  };
};
