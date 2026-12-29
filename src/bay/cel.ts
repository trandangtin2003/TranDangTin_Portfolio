import { BackSide, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Euler, FrontSide, GLSL3, LatheGeometry, Matrix4, Mesh, Quaternion, RawShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { air, glsl } from './light';

/** Figures are drawn the way cels are painted: flat light, flat shade, a thin dark line around them. */
export type V3 = [number, number, number];

export const part = (g: BufferGeometry, color: string, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1], r: V3 = [0, 0, 0], glow = 0) => {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal') out.deleteAttribute(name);
  out.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s)));
  const c = new Color(color).convertLinearToSRGB();
  const a = new Float32Array(out.attributes.position.count * 4);
  for (let i = 0; i < a.length; i += 4) a.set([c.r, c.g, c.b, glow], i);
  out.setAttribute('color', new BufferAttribute(a, 4));
  return out;
};
export const ball = (r: number, n = 24) => new SphereGeometry(r, n, Math.round(n * 0.7));
export const pill = (r: number, length: number) => new CapsuleGeometry(r, length, 6, 14).translate(0, length / 2, 0);
export const rod = (top: number, bottom: number, h: number, n = 14) => new CylinderGeometry(top, bottom, h, n);
export const ring = (r: number, thick: number, n = 28) => new TorusGeometry(r, thick, 8, n);
export const turned = (profile: V2[], n = 30) => new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), n);
export type V2 = [number, number];
export const hose = (points: V3[], r: number, n = 24) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), n, r, 8);

export const celLight = /* glsl */ `
/* light on small figures: the low sun or the moon as key, the evening air as shade, lamps close by */
vec3 celPaint(vec3 al, vec3 n, vec3 p, float grain, float soft) {
  vec3 key = normalize(vec3(uKey.x * .4 + 24., uKey.y * .9, uKey.z * .3)); float l = dot(n, key) + grain * .16; vec3 V = normalize(uEye - p);
  float lit = smoothstep(.1 - soft, .16 + soft, l); vec3 c = al * mix(figShade, figLit, lit); float rim = pow(1. - max(dot(n, V), 0.), 2.6) * smoothstep(-.25, .35, l); c = mix(c, sunCol, rim * (.3 + .4 * uDirect));
  float warm = 0.;
  for (int i = 0; i < 8; i++) { vec4 L = uLight[i]; if (L.w < .01) continue; vec3 d = L.xyz - p; float q = dot(d, d), w = max(dot(n, d / sqrt(q)) * .7 + .3, 0.); warm += w * L.w * uLamps / (.8 + q * .5); }
  /* lamp light in two steps, like a second cel laid over the first */
  float two = smoothstep(.16, .2, warm + grain * .05) * .5 + smoothstep(.42, .48, warm + grain * .08) * .5; return mix(c, al * mix(vec3(1.02, .74, .5), vec3(1.16, .92, .66), two), two * .82);
}`;

const vertex = (o: { line?: boolean; ribbon?: boolean }) => `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip, uTime, uLine; uniform vec2 uRes; uniform vec3 uWind; in vec3 position, normal; in vec4 color; out vec3 vP, vN, vL; out vec4 vC;
void main() { vec3 q = position, m = normal; vL = position; ${o.ribbon ? 'float k = color.a, still = 1. - uWind.z; q.x += (sin(uTime * 4.4 - k * 6.5) * .13 + sin(uTime * 1.7 - k * 3.) * .1) * k; q.y += sin(uTime * 5.1 - k * 7.5 + 1.) * .1 * k - k * k * .42 * still; q.z *= 1. - .35 * still * k;' : ''}
  vec4 w = modelMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * m); vC = color; vP = vec3(w.x, w.y * uFlip, w.z); vec4 c = projectionMatrix * viewMatrix * w;
  ${o.line ? 'vec4 d = projectionMatrix * viewMatrix * vec4(w.xyz + vN * .1, 1.); vec2 e = normalize((d.xy / d.w - c.xy / c.w) * vec2(uRes.x / uRes.y, 1.) + 1e-6); c.xy += e * vec2(uRes.y / uRes.x, 1.) * c.w * .0021 * uLine;' : ''} vN.y *= uFlip; gl_Position = c; }`;

export const inkVertex = vertex({ line: true });
/** another scene may add its own light at the end of every shader: `code` holds declarations and `vec4 last(vec4 colour, vec3 normal, vec3 place)` */
export type Last = { name: string; code: string; uniforms: Record<string, { value: unknown }> };
const shared = new Map<string, RawShaderMaterial>();
const material = (kind: 'cel' | 'line' | 'ribbon' | 'ribbonLine', last?: Last) => {
  const key = kind + (last?.name ?? '');
  const have = shared.get(key);
  if (have) return have;
  const line = kind.endsWith('ine');
  const ribbon = kind.startsWith('ribbon');
  const m = new RawShaderMaterial({
    glslVersion: GLSL3,
    side: line ? BackSide : ribbon ? DoubleSide : FrontSide,
    uniforms: { ...air, ...last?.uniforms },
    vertexShader: vertex({ line, ribbon }),
    fragmentShader: line
      ? `${glsl}${last?.code ?? ''}\nin vec3 vP; in vec4 vC; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; O = vec4(distant(mix(vC.rgb * figShade * .42, vec3(.16, .09, .16), .45), vP), 1.); ${last ? 'O = last(O, vec3(0.), vP);' : ''} }`
      : `${glsl}${celLight}${last?.code ?? ''}\nin vec3 vP, vN, vL; in vec4 vC; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; vec3 n = ${ribbon ? 'normalize(cross(dFdx(vP), dFdy(vP))); if (dot(n, uEye - vP) < 0.) n = -n' : 'normalize(gl_FrontFacing ? vN : -vN)'}; float g = (texture(uStroke, vL.xz * .7 + vL.yy * vec2(.5, .9)).z - .5)${last ? ' * .5' : ''}; vec3 c = ${ribbon ? 'celPaint(vC.rgb, n, vP, g, .02)' : 'mix(celPaint(vC.rgb * (1. + g * .14), n, vP, g, .02), vC.rgb * 1.15, vC.a)'}; O = vec4(distant(c, vP), 1.); ${last ? 'O = last(O, n, vP);' : ''} }`,
  });
  shared.set(key, m);
  return m;
};

/** A drawn thing: the painted shape and the line around it. */
export const drawn = (parts: BufferGeometry[], o: { line?: boolean; ribbon?: boolean; last?: Last } = {}) => {
  const g = parts.length > 1 ? mergeGeometries(parts)! : parts[0];
  const m = new Mesh(g, material(o.ribbon ? 'ribbon' : 'cel', o.last));
  if (o.line !== false) { const l = new Mesh(g, material(o.ribbon ? 'ribbonLine' : 'line', o.last)); l.name = 'line'; m.add(l); }
  return m;
};

/** The square paper lantern that people set on the river. `color.a` tells the shader how bright the paper is. */
export const lanternBox = () => {
  const wall = (g: BufferGeometry) => {
    const p = g.attributes.position;
    const c = g.attributes.color;
    for (let i = 0; i < p.count; i++) if (c.getW(i) > 0.01) c.setW(i, 1 - 0.75 * Math.max(0, Math.min(1, (p.getY(i) - 0.1) / 0.42)));
    return g;
  };
  return mergeGeometries([
    wall(part(new CylinderGeometry(0.3, 0.22, 0.4, 4, 3, true), '#ffffff', [0, 0.3, 0], [1, 1, 1], [0, Math.PI / 4, 0], 1)), part(rod(0.3, 0.26, 0.06, 4), '#7d4a2b', [0, 0.07, 0], [1.1, 1, 1.1], [0, Math.PI / 4, 0]),
    ...[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2; return part(rod(0.012, 0.012, 0.42, 5), '#8a4f2e', [Math.cos(a) * 0.262, 0.3, Math.sin(a) * 0.262], [1, 1, 1], [Math.sin(a) * 0.19, 0, -Math.cos(a) * 0.19]); }),
  ])!;
};
