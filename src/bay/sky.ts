import { BackSide, GLSL3, Mesh, RawShaderMaterial, SphereGeometry, type Texture, type Vector4 } from 'three';
import { air, glsl } from './light';

/** The dome: painted clouds that are lit again every moment, a sun that sinks, a moon that rises, stars, and the farthest rocks. */
export const createSky = (clouds: Texture, drift: { value: number }, meteor: { value: Vector4 }) => {
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    side: BackSide,
    depthWrite: false,
    uniforms: { ...air, uClouds: { value: clouds }, uDrift: drift, uMeteor: meteor },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position; out vec3 vD;
void main() { vD = position; vec4 p = viewMatrix * vec4(position * vec3(1., uFlip, 1.) * 900., 0.); gl_Position = projectionMatrix * vec4(p.xyz, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `${glsl}
uniform sampler2D uClouds; uniform float uDrift; uniform vec4 uMeteor; in vec3 vD; out vec4 O;
/* rock towers of the horizon: random widths and heights, steep sides, round heads */
float range(float a, float off, float n, float seed) { float x = (a + off) * n / 6.2831853, i0 = floor((off - 3.14159265) * n / 6.2831853), h = 0.; for (float k = -1.; k <= 1.; k++) { float i = floor(x) + k, j = i - n * floor((i - i0) / n) /* the ring closes behind the visitor */, r = h1(vec2(j, seed)), w = .34 + .5 * h1(vec2(j, seed + 3.)), c = i + .5 + (r - .5) * .7, u = (x - c) / w; h = max(h, (.35 + .65 * r) * pow(max(1. - u * u * u * u, 0.), .55)); } return h; }
void main() {
  vec3 d = normalize(vD); float az = atan(d.x, -d.z), el = asin(clamp(d.y, -1., 1.)); vec3 c = skyAt(d), open = c;
  /* stars, only where it is dark */
  if (uStars > .01 && d.y > .02) { vec2 g = vec2(az * 34., el * 38.), i = floor(g); float r = h1(i); vec2 o = g - i - .2 - .6 * vec2(h1(i + 7.), h1(i + 13.)); float tw = .65 + .35 * sin(uTime * (1. + r * 2.) + r * 60.); c += vec3(.9, .93, 1.) * smoothstep(.1 + .09 * h1(i + 3.) * h1(i + 5.), .0, length(o)) * step(mix(.84, .6, smoothstep(.75, 1., uStars)), r) * tw * uStars * smoothstep(.05, .35, d.y); }
  /* a shooting star */
  if (uMeteor.z < 1.1) { vec2 dir = normalize(vec2(uMeteor.w, -.42)), m = vec2(az, el) - uMeteor.xy - dir * uMeteor.z * .55; float al = dot(m, dir), ac = abs(dot(m, vec2(-dir.y, dir.x))); c += vec3(.95, .97, 1.) * smoothstep(-.3, 0., al) * step(al, .004) * smoothstep(.0035, .0005, ac * mix(3., 1., smoothstep(-.3, 0., al))) * smoothstep(1.1, .5, uMeteor.z); }
  /* the milky way, brushed across the darkest part of the night */
  if (uStars > .8 && d.y > .05) { float w = dot(d, vec3(.62, -.5, -.36)) + .1, q = texture(uStroke, vec2(az * .55 + el * .3, el * .7 - az * .2)).x * .6 + texture(uStroke, vec2(az * 1.7, el * 2.2)).y * .4; float m = exp(-w * w * 26.) * smoothstep(.36, .68, q) * smoothstep(.05, .3, d.y) * smoothstep(.8, 1., uStars); c += mix(vec3(.2, .26, .44), vec3(.42, .36, .46), exp(-w * w * 160.)) * m * .62; }
  /* the moon, with its seas and a wide halo */
  float mo = acos(clamp(dot(d, uMoon), -1., 1.)); float disc = smoothstep(.058, .0555, mo); vec2 mu = (vec2(az, el) - vec2(atan(uMoon.x, -uMoon.z), asin(uMoon.y))) / .058;
  vec3 moon = mix(mix(vec3(1., .9, .68), vec3(1., .97, .88), uStars), mix(vec3(.98, .74, .5), vec3(.9, .85, .8), uStars), mo > .06 ? 0. : smoothstep(.45, .7, vn(mu * 1.7 + 4.) * .7 + vn(mu * 4.) * .3)); c += mix(vec3(.62, .36, .26), vec3(.34, .4, .56), uStars) * (exp(-mo * 6.) * .5 + exp(-mo * 26.) * .3) * (1. - smoothstep(.75, 1., uMoon.y)); c = mix(c, moon, disc);
  /* the sun */
  vec3 sd = normalize(uSun); float su = acos(clamp(dot(d, sd), -1., 1.)); c = mix(c, mix(sunCol, vec3(1., .988, .92), .9), smoothstep(.05, .046, su + (su > .07 ? 0. : (vn(vec2(az, el) * 60.) - .5) * .003)) * uGlow);
  vec2 br = texture(uStroke, vec2(az * 3.1830989, el * 5.)).xy - .5;
  /* clouds */
  float v = clamp((el + .018) / .47, .003, .997); vec2 uv = vec2(az / 3.14159265 + uDrift + uTime * .0002, 0.); vec4 t = vec4(texture(uClouds, vec2(uv.x, .5 + .5 * v)).rgb, texture(uClouds, vec2(uv.x, .5 * v)).r);
  vec2 n = t.xy * 2. - 1.; float nz = sqrt(max(1. - dot(n, n), 0.)), da = mod(atan(uSun.x, -uSun.z) - az + 3.14159265, 6.2831853) - 3.14159265, side = clamp(da * 1.6, -1., 1.) * smoothstep(3.1, 2., abs(da)), day = smoothstep(.2, .75, uGlow);
  float l = (n.x * side * .62 + n.y * mix(.5, -.12, day) + nz * .3) * .75 + (1. - t.z) * mix(.1, .3, day) + mix(.24, .17, day) + exp(-abs(side) * 2.4) * .16 + .09 * day;
  vec3 k = tones(l, cloudDark, cloudMid, cloudLit, cloudHi); k = mix(k, open, smoothstep(.12, -.01, el) * .62 + (1. - smoothstep(.0, .5, uGlow)) * .12);
  /* the low sun burns a hole into the clouds in front of it */
  c = mix(c, k, t.a * smoothstep(-.035, .02, el) * mix(1., smoothstep(.055, .17, su + (br.x + br.y) * .05), uGlow) * mix(1., smoothstep(.062, .2, mo + (br.x + br.y) * .06), .92));
  /* three ranges of far rocks; none is higher than .07 */
  if (el < .072 && el > -.012) for (float i = 0.; i < 3.; i++) { float h = range(az + br.x * .012, i * 2.3, 44. + i * 22., i * 17. + 2.) * (.052 + .012 * i) * (1.25 - .28 * i) + br.y * .006; float m = smoothstep(.0012, -.0012, el - h);
    vec3 far = mix(mix(haze, skyAt(vec3(d.x, .05, d.z)), .45), mix(leafMid, rockMid, .5), .16 + .15 * i); far = mix(far, mix(haze, skyLow, .4), smoothstep(h * .8, 0., el) * .7); c = mix(c, far, m * step(0., el + .01)); }
  O = vec4(c, 1.);
}`,
  });
  const dome = new Mesh(new SphereGeometry(1, 48, 24), material);
  dome.frustumCulled = false;
  /* after the rocks and the water, so that only the open sky is painted */
  dome.renderOrder = 5.2;
  return dome;
};
