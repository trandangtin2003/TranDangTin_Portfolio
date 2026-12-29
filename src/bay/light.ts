import { Color, Vector2, Vector3, Vector4, type Texture } from 'three';

/**
 * One night on the bay. Each row is a moment of the journey, from the last glow of dusk to sunrise;
 * everything is painted with these colours, and they change as the boat moves on.
 */
type Moment = { at: number; sun: Place; moon: Place; glow: number; direct: number; stars: number; lamps: number; mist: number } & Record<Tone, string>;
type Place = [height: number, side: number];
export const TONES = ['skyTop', 'skyMid', 'skyLow', 'sunCol', 'cloudHi', 'cloudLit', 'cloudMid', 'cloudDark', 'rockLit', 'rockMid', 'rockDark', 'leafHi', 'leafLit', 'leafMid', 'leafDark', 'seaNear', 'seaFar', 'haze', 'figLit', 'figShade'] as const;
export type Tone = (typeof TONES)[number];

export const EVENING: Moment[] = [
  /* dusk: the last coral light on violet, the moon rises, the lanterns have just been lit */
  {
    at: 0, sun: [-0.03, -0.055], moon: [0.185, -0.055], glow: 0.9, direct: 0.5, stars: 0.35, lamps: 1, mist: 0,
    skyTop: '#3b4488', skyMid: '#9a6a9e', skyLow: '#fba88c', sunCol: '#ffe0ae', cloudHi: '#fbb79f', cloudLit: '#d58c9f', cloudMid: '#7862a0', cloudDark: '#4d4a8c', rockLit: '#c18fa2', rockMid: '#645a8a', rockDark: '#3a3c70', leafHi: '#a08f7c', leafLit: '#4d6a6a', leafMid: '#2b4757', leafDark: '#20324f', seaNear: '#2c4a7e', seaFar: '#e8a3a2', haze: '#c392ae', figLit: '#ffd9bc', figShade: '#8d7cb0',
  },
  /* blue hour: the colour sinks into the water */
  {
    at: 0.18, sun: [-0.1, -0.03], moon: [0.225, 0], glow: 0.7, direct: 0.6, stars: 0.6, lamps: 1.05, mist: 0,
    skyTop: '#26356f', skyMid: '#5d5f9b', skyLow: '#c08fa8', sunCol: '#f6cfae', cloudHi: '#d9b7c0', cloudLit: '#9d88aa', cloudMid: '#59629a', cloudDark: '#37437f', rockLit: '#8a8bb0', rockMid: '#4c5687', rockDark: '#2a3768', leafHi: '#5f7c88', leafLit: '#3f5f70', leafMid: '#233e57', leafDark: '#162b49', seaNear: '#21427a', seaFar: '#a68ca8', haze: '#8383a6', figLit: '#ecd2cc', figShade: '#7875ae',
  },
  /* early night: the moon stands over the bay */
  {
    at: 0.38, sun: [-0.16, 0], moon: [0.27, 0.06], glow: 0.35, direct: 0.8, stars: 0.8, lamps: 1.15, mist: 0,
    skyTop: '#162856', skyMid: '#2c4a78', skyLow: '#4f7f9c', sunCol: '#cfe0dc', cloudHi: '#bfcfd1', cloudLit: '#7f9bb0', cloudMid: '#3e5c88', cloudDark: '#28406e', rockLit: '#7492a9', rockMid: '#3c5781', rockDark: '#20355c', leafHi: '#4b7d86', leafLit: '#315a69', leafMid: '#18354e', leafDark: '#10263f', seaNear: '#183862', seaFar: '#5587a3', haze: '#446e92', figLit: '#d6dcdf', figShade: '#6374a6',
  },
  /* deep night: clear and full of stars; lanterns and fireflies carry the colour */
  {
    at: 0.59, sun: [-0.36, 0], moon: [0.52, 0.22], glow: 0.2, direct: 0.9, stars: 1, lamps: 1.35, mist: 0,
    skyTop: '#111c49', skyMid: '#23396d', skyLow: '#41608f', sunCol: '#b8c9e6', cloudHi: '#7f97bc', cloudLit: '#58739f', cloudMid: '#31497a', cloudDark: '#1f3161', rockLit: '#5f7aa2', rockMid: '#30466f', rockDark: '#1a2a53', leafHi: '#3a6a80', leafLit: '#265266', leafMid: '#142e4b', leafDark: '#0c2039', seaNear: '#142e5c', seaFar: '#456b99', haze: '#38588a', figLit: '#c6cdea', figShade: '#55639f',
  },
  /* first light: pale and cool, mist on the water */
  {
    at: 0.8, sun: [-0.04, -0.1], moon: [0.9, 0.3], glow: 0.55, direct: 0.35, stars: 0.12, lamps: 0.85, mist: 1,
    skyTop: '#5d7fae', skyMid: '#a7abc6', skyLow: '#f8d2be', sunCol: '#ffe7cf', cloudHi: '#fbdacb', cloudLit: '#cfbac8', cloudMid: '#909cc0', cloudDark: '#7285af', rockLit: '#afb2c3', rockMid: '#8791b0', rockDark: '#5d7093', leafHi: '#8aa294', leafLit: '#65847f', leafMid: '#42626f', leafDark: '#304f60', seaNear: '#3e7189', seaFar: '#e3cfc9', haze: '#dbd2d5', figLit: '#fdebe0', figShade: '#98a3c6',
  },
  /* sunrise: gold on clear blue, everything opens */
  {
    at: 1, sun: [0.15, -0.13], moon: [1.2, 0.4], glow: 1, direct: 1, stars: 0, lamps: 0.5, mist: 0.35,
    skyTop: '#559ccb', skyMid: '#b7d0cd', skyLow: '#ffcb90', sunCol: '#ffd89a', cloudHi: '#fff0d2', cloudLit: '#ecd2cd', cloudMid: '#b7a8ca', cloudDark: '#9492be', rockLit: '#f2d3a6', rockMid: '#b6a5ae', rockDark: '#777ca6', leafHi: '#c4c25a', leafLit: '#86a05a', leafMid: '#437060', leafDark: '#2f5a5a', seaNear: '#2e8a87', seaFar: '#fcc896', haze: '#f6cfac', figLit: '#fff6e2', figShade: '#a8a3c8',
  },
];

const linear = (h: string) => new Color(h);
/** Uniforms that every material in the bay shares. */
export const air = {
  ...(Object.fromEntries(TONES.map((t) => [t, { value: new Color() }])) as Record<Tone, { value: Color }>),
  uTime: { value: 0 }, uSun: { value: new Vector3(0, 0, -1) }, uGlow: { value: 1 }, uDirect: { value: 1 }, uKey: { value: new Vector3() }, uStars: { value: 0 }, uLamps: { value: 1 }, uMist: { value: 0 }, uFlip: { value: 1 }, uEye: { value: new Vector3() }, uRes: { value: new Vector2(1, 1) }, uWind: { value: new Vector3(0, 0, 0.4) },
  uMoon: { value: new Vector3(0.35, 0.3, -1).normalize() },
  uStroke: { value: null as Texture | null },
  /** how thick the drawn line is; pictures of single things (lab) need a thicker one */
  uLine: { value: 1 },
  uLight: { value: Array.from({ length: 8 }, () => new Vector4()) },
};

const shown = { ...EVENING[0] };
export const setEvening = (k: number) => {
  let i = 0;
  while (i < EVENING.length - 2 && EVENING[i + 1].at < k) i++;
  const [a, b] = [EVENING[i], EVENING[i + 1]];
  const t = Math.max(0, Math.min(1, (k - a.at) / (b.at - a.at)));
  for (const tone of TONES) air[tone].value.copy(linear(a[tone]).convertLinearToSRGB()).lerp(linear(b[tone]).convertLinearToSRGB(), t);
  const mix = (p: number, q: number) => p + (q - p) * t;
  air.uGlow.value = mix(a.glow, b.glow);
  air.uDirect.value = mix(a.direct, b.direct);
  air.uStars.value = mix(a.stars, b.stars);
  air.uLamps.value = mix(a.lamps, b.lamps);
  air.uMist.value = mix(a.mist, b.mist);
  air.uMoon.value.set(mix(a.moon[1], b.moon[1]), mix(a.moon[0], b.moon[0]), -1).normalize();
  air.uSun.value.set(mix(a.sun[1], b.sun[1]), mix(a.sun[0], b.sun[0]), -1).normalize();
  /* where the main light stands, seen from the eye: the moon until first light, then the sun */
  const day = Math.max(0, Math.min(1, (k - 0.66) / 0.14));
  air.uKey.value.set(mix(a.moon[1], b.moon[1]) * 130 * (1 - day) + mix(a.sun[1], b.sun[1]) * 130 * day, 34 - 8 * day, -118);
  return shown;
};

/* Colours are mixed the way a painter mixes them on paper: in display space, without tone mapping. */
export const glsl = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform vec3 ${TONES.join(', ')};
uniform vec3 uSun, uMoon, uEye, uWind, uKey; uniform float uTime, uGlow, uDirect, uStars, uLamps, uMist, uFlip; uniform vec2 uRes; uniform sampler2D uStroke; uniform vec4 uLight[8];
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
/* four tones with short, brushy borders */
vec3 tones(float v, vec3 d, vec3 m, vec3 l, vec3 h) { vec3 c = mix(d, m, smoothstep(.2, .3, v)); c = mix(c, l, smoothstep(.46, .56, v)); return mix(c, h, smoothstep(.76, .86, v)); }
/* the sky colour in a direction, without clouds */
vec3 skyAt(vec3 d) {
  float y = clamp(d.y, 0., 1.); vec3 c = mix(skyLow, skyMid, smoothstep(0., .17, y)); c = mix(c, skyTop, smoothstep(.09, .4, y));
  float s = max(dot(normalize(vec3(d.x, d.y * 1.5, d.z)), normalize(vec3(uSun.x, max(uSun.y, -.02), uSun.z))), 0.); return mix(c, sunCol, (pow(s, 8.) * .3 + pow(s, 60.) * .34) * uGlow);
}
/* far things turn into air; there is more of it low over the water */
vec3 distant(vec3 c, vec3 p) {
  vec3 v = p - uEye; float d = length(v), low = exp(-max(p.y, 0.) * .075); float f = 1. - exp(-pow(d * .0049, 1.7) * (1. + 1.5 * low)) * (1. - uMist * .75 * exp(-max(p.y, 0.) * .16) * smoothstep(12., 80., d));
  vec3 a = mix(haze, skyAt(normalize(vec3(v.x, .035 * d, v.z))), .5); return mix(c, a, clamp(f, 0., .96));
}
`;
