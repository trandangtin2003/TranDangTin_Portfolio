import { Vector3, Vector4 } from 'three';
import type { Last } from '../bay/cel';

/*
 * Light for the scene with the computer. Everything is painted like the bay first; at the end of each shader comes
 * what this scene adds: the night, the light of the screen, the glass that he passes through, the water line, the daylight that comes back.
 * Metres. The computer has its own coordinates (its foot stands at y = 0); it can sink, and the water stays at y = 0 of the world.
 */

/** the opening of the monitor: centre, size, and how far the glass bulges */
export const GLASS = { y: 0.63, z: 0.405, w: 0.82, h: 0.615, bulge: 0.12, round: 0.055 };
/** where the glass is, in front of a point */
export const glassAt = (x: number, y: number) => GLASS.z - GLASS.bulge * (x * x + (y - GLASS.y) ** 2);

export const dark = {
  /** what is left of the evening light, and how much night there is */
  uNight: { value: new Vector4(0.1, 0.13, 0.16, 0) },
  /** colour and strength of the light that comes out of the screen */
  uBeam: { value: new Vector4(0.25, 1, 0.5, 0) },
  /** the light that comes up from the water */
  uUnder: { value: new Vector4(0.1, 0.78, 0.35, 0) },
  /** 1: whoever is behind the glass is a flat shape in it; 2: he comes out of its surface, and behind it he dissolves into the noise of the picture */
  uTube: { value: 0 },
  /** the flat colour of a shape in the glass */
  uShape: { value: new Vector3(0.016, 0.227, 0.11) },
  /** how bright the white of his eyes stays in the dark */
  uEyes: { value: 0.45 },
  /** 1: things stand in water */
  uSea: { value: 1 },
  /** a picture fault in the tube: lines are shifted, light jumps */
  uFault: { value: 0 },
  /** how far the computer has sunk */
  uDrop: { value: 0 },
  /** daylight comes back in a ring: centre, and how far it has come (below zero: no ring) */
  uDawn: { value: new Vector4(0, 0, 0, -1) },
};

const f = (n: number) => n.toFixed(3);
const code = /* glsl */ `
uniform vec4 uNight, uBeam, uUnder, uDawn; uniform vec3 uShape; uniform float uTube, uSea, uFault, uDrop, uEyes;
float nightHere(vec3 w) { return uDawn.w < 0. ? uNight.w : uNight.w * smoothstep(uDawn.w - .30, uDawn.w + .04, length(w - uDawn.xyz)); }
vec4 last(vec4 o, vec3 n, vec3 w) {
  vec3 p = w + vec3(0., uDrop, 0.), eye = uEye + vec3(0., uDrop, 0.); vec2 g = p.xy - vec2(0., ${f(GLASS.y)}); float glass = ${f(GLASS.z)} - ${f(GLASS.bulge)} * dot(g, g), out1 = p.z - glass; bool ink = dot(n, n) < .5;
  if (uTube > .5 && p.z < ${f(GLASS.z)}) { /* is this point looked at through the glass? */
    vec2 r = abs(eye.xy + (p.xy - eye.xy) * ((${f(GLASS.z)} - eye.z) / (p.z - eye.z)) - vec2(0., ${f(GLASS.y)})) - vec2(${f(GLASS.w / 2)}, ${f(GLASS.h / 2)}); bool through = max(r.x, r.y) < 0.;
#ifdef CASE
    if (through && p.z < ${f(GLASS.z - 0.1)}) discard;
#else
    if (out1 < 0. && (!through || (uTube > 1.5 && h1(floor(gl_FragCoord.xy / 2.) + floor(uTime * 10.) * 3.1) > smoothstep(-.40, -.06, out1)))) discard;
#endif
  }
  vec3 c = o.rgb; float night = nightHere(w), own = clamp(o.a - 1., 0., 1.);
#ifndef CASE
  if (uTube > .5 && out1 < 0.) { float L = dot(c, vec3(.32, .56, .12)); return vec4(uShape * (ink ? .55 : .90 + .22 * smoothstep(.25, .8, L)), 1.); }
#endif
#ifdef CASE
  /* old plastic: the front is lighter at the top, takes the blue of the water below, and sinks towards the glass */
  { float up = smoothstep(.14, 1.08, p.y); c *= mix(vec3(.80, .83, .96), vec3(1.05, 1.03, .98), up); vec2 b = abs(g) - vec2(${f(GLASS.w / 2)}, ${f(GLASS.h / 2)}); if (p.z > ${f(GLASS.z - 0.05)}) c *= 1. - .30 * exp(-length(max(b, 0.)) * 26.); }
#endif
  if (night > .001) {
    vec3 V = normalize(eye - p), l = uNight.rgb, d = vec3(clamp(p.x, -.3, .3), ${f(GLASS.y)} + clamp(g.y, -.2, .2), ${f(GLASS.z)}) - p; float q = dot(d, d); d /= sqrt(q + 1e-4); float near = 1. / (.22 + q), k = ink ? .2 : max(dot(n, d) * .8 + .2, 0.);
    if (!ink) l += uNight.rgb * vec3(1.0, 1.12, 1.35) * pow(max(dot(n, vec3(-.55, .80, .24)) * .72 + .28, 0.), 1.7);
#ifdef CASE
    { vec2 b = abs(g) - vec2(${f(GLASS.w / 2)}, ${f(GLASS.h / 2)}); float spill = p.z > ${f(GLASS.z - 0.09)} ? exp(-length(max(b, 0.)) * 21.) : 0.; l += uBeam.rgb * uBeam.w * spill * .55; }
    if (!ink) l += uUnder.rgb * uUnder.w * .35 * max(-n.y, 0.);
#else
    l += uBeam.rgb * uBeam.w * k * near * .15;
    if (!ink) l += uUnder.rgb * uUnder.w * pow(max(dot(n, normalize(vec3(0., -.90, .30))) * .75 + .25, 0.), 1.5);
#endif
    vec3 dim = c * l; if (!ink) { float rim = pow(1. - max(dot(n, V), 0.), 3.2) * max(dot(n, d) + .35, 0.); dim += uBeam.rgb * uBeam.w * rim * near * .09; } dim = mix(dim, o.rgb * vec3(.92, 1., .95) * uEyes, own); c = mix(c, dim, night);
  }
#ifndef CASE
  /* the glass clings to him like water */
  if (uTube > .5) c = mix(c, uBeam.rgb * 1.05, smoothstep(.022, .0, out1) * .75);
#endif
  float a = 1.; if (uSea > .5 && w.y < .012) { float k = smoothstep(.012, .0, w.y), deep = clamp(-w.y / .20, 0., 1.); vec3 sea = mix(mix(vec3(.20, .33, .60), vec3(.13, .21, .45), deep), vec3(.0, .02, .015), night); c = mix(c, sea, k * mix(.42 + .5 * deep, 1., night)); a = 1. - k * smoothstep(.0, 1., deep) ; }
  return vec4(c * a, a);
}`;
export const last: Last = { name: 'haunt', uniforms: dark, code };
/** for the monitor itself: its inside is not there while he is in it */
export const lastCase: Last = { name: 'case', uniforms: dark, code: `\n#define CASE\n${code}` };
