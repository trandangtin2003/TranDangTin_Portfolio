import { BackSide, BoxGeometry, BufferGeometry, CanvasTexture, ExtrudeGeometry, GLSL3, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NoColorSpace, RawShaderMaterial, Shape, Vector2 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { air, glsl } from './light';

/** A wide raw stone that comes up out of the water, with a picture and a title carved into its face. */
export type Carving = { icon: string; title: string; line: string; font: string };

const W = 7;
const TOP = 3.7;
const FACE = { x: -3, y: 0.42, w: 6, h: 2.8 };
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* 100 by 100 line pictures */
export const ICONS: Record<string, string> = {
  about: 'M6 46L50 10L94 46Q50 60 6 46ZM26 54Q26 88 50 89Q74 88 74 54M41 66V69M59 66V69M43 78Q50 83 57 78',
  work: 'M38 9H62Q67 9 67 14V70Q67 75 62 75H38Q33 75 33 70V14Q33 9 38 9ZM33 24L17 30Q12 32 13.500 37L29 82Q31 88 36 86L50 81M67 24L83 30Q88 32 86.500 37L71 82Q69 88 64 86L50 81M50 28L59 42L50 56L41 42Z',
  games: 'M31 30H69C88 30 95 54 95 67C95 83 80 86 72 73L66 64H34L28 73C20 86 5 83 5 67C5 54 12 30 31 30ZM31 40V56M23 48H39M64 44V44.5M75 52V52.5',
  skills: 'M50 3V11M37 11H63M32 20H68Q90 42 68 68H32Q10 42 32 20ZM44 20Q34 43 44 68M56 20Q66 43 56 68M37 77H63M50 77V96M43 84V93M57 84V93',
  contact: 'M8 24H92V78H8ZM8 24L50 56L92 24M8 78L38 48M92 78L62 48',
};

const carve = (canvas: HTMLCanvasElement, c: Carving) => {
  const g = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  const size = 300;
  g.save();
  g.translate(60, (h - size) / 2);
  g.scale(size / 100, size / 100);
  g.lineWidth = 6.4;
  g.stroke(new Path2D(ICONS[c.icon]));
  g.restore();
  const left = 60 + size + 80;
  const room = w - left - 40;
  /* the title in one or two lines, as large as the stone allows */
  const words = c.title.split(' ');
  let best = { size: 0, lines: [c.title] };
  for (let cut = words.length; cut >= 1; cut--) {
    const lines = cut === words.length ? [c.title] : [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    let s = lines.length === 1 ? 190 : 158;
    g.font = `700 ${s}px ${c.font}`;
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    s = Math.min(s, (s * room) / widest);
    if (s > best.size * (lines.length === 1 ? 0.8 : 1.12)) best = { size: s, lines };
  }
  let small = 58;
  g.font = `600 ${small}px ${c.font}`;
  small = Math.min(small, (small * room) / g.measureText(c.line).width);
  const block = best.lines.length * best.size * 1.04 + small * 1.7;
  let y = (h - block) / 2 + best.size * 0.84;
  g.textBaseline = 'alphabetic';
  for (const line of best.lines) {
    g.font = `700 ${best.size}px ${c.font}`;
    g.fillText(line, left, y);
    y += best.size * 1.04;
  }
  g.font = `600 ${small}px ${c.font}`;
  g.fillText(c.line, left, y - best.size * 0.84 + small * 1.35);
};

const stone = (seed: number) => {
  const r = seeded(seed * 7919 + 13);
  const j = (a: number) => (r() - 0.5) * a;
  const p: [number, number][] = [[-3.35 + j(0.3), -1.8], [-3.62 + j(0.2), -0.4], [-3.5 + j(0.2), 0.9], [-3.66 + j(0.2), 1.9], [-3.42 + j(0.2), 2.9]];
  /* the upper edge: a few broken steps, never a round top */
  let y = 3.3 + j(0.3);
  for (let x = -2.9; x < 3; x += 0.62 + r() * 0.5) {
    p.push([x, y + j(0.12)]);
    if (r() > 0.45) y = Math.max(3.35, Math.min(TOP + 0.35, y + j(0.62)));
  }
  p.push([3.3 + j(0.2), 3.15 + j(0.3)], [3.6 + j(0.2), 2.2], [3.44 + j(0.2), 1.1], [3.66 + j(0.2), 0.1], [3.4 + j(0.3), -1.8]);
  const shape = new Shape(p.map(([a, b]) => new Vector2(a, b)));
  const g = new ExtrudeGeometry(shape, { depth: 0.85, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -0.85);
  g.deleteAttribute('uv');
  return g;
};

export type Slab = ReturnType<typeof createSlab>;
/** 0 at night, 1 from first light on */
export const day = { value: 0 };
export const createSlab = (seed: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 560;
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = NoColorSpace;
  picture.minFilter = LinearMipmapLinearFilter;
  picture.magFilter = LinearFilter;
  picture.anisotropy = 4;
  const own = { uDay: day, uCarve: { value: picture }, uLit: { value: 0 }, uWarm: { value: 0 }, uWet: { value: 0 }, uSeed: { value: seed * 3.7 } };
  const g = stone(seed);
  const mesh = new Mesh(
    g,
    new RawShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { ...air, ...own },
      vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position, normal; out vec3 vP, vL, vN, vF; void main() { vec4 w = modelMatrix * vec4(position, 1.); vL = position; vF = normal; vN = normalize(mat3(modelMatrix) * normal); vN.y *= uFlip; vP = vec3(w.x, w.y * uFlip, w.z); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${glsl}
uniform sampler2D uCarve; uniform float uLit, uWarm, uWet, uSeed, uDay; in vec3 vP, vL, vN, vF; out vec4 O;
void main() {
  if (uFlip < 0. && vP.y < 0.) discard;
  vec3 n = normalize(vN); vec2 f = abs(vF.z) > .7 ? vL.xy : abs(vF.x) > abs(vF.y) ? vL.zy : vL.xz; f += uSeed;
  vec3 b = texture(uStroke, f * vec2(.11, .075)).rgb - .5, s = texture(uStroke, f * vec2(.42, .3)).rgb - .5; vec3 key = normalize(uEye + uKey * vec3(1., .8, .4) - vP); float l = dot(n, key), up = n.y * .5 + .5, face = smoothstep(.75, .95, vF.z);
  float v = .5 + .1 * face + uDirect * .42 * max(l, -.3) + .2 * up * up + b.x * .42 + b.y * .2 + s.y * .24 + (vL.y - 1.6) * .05 * face - (vL.x + 1.) * .022 * face; v -= smoothstep(.7, -.2, vP.y) * .3;
  vec3 c = tones(v, mix(rockDark, rockMid, .35), mix(rockMid, rockLit, .22), mix(rockLit, rockMid, .25), mix(rockLit, sunCol, .4)); vec3 body = c;
  /* a carved frame, and a flat, darker field for the words */
  { vec2 q = abs(vL.xy - vec2(0., 1.82)) - vec2(3.02, 1.4); float e = max(q.x, q.y) + (b.z + s.x * .5) * .05; c = mix(c, mix(rockDark, rockMid, .62) * mix(1., 1.06, step(0., b.x)), face * smoothstep(.02, -.02, e)); c = mix(c, rockDark * .8, face * smoothstep(.05, .02, abs(e)) * .7); }
  /* moss on the upper edge */
  float moss = smoothstep(.3, .46, n.y * .75 + b.y * .9 + s.x * .5) * (1. - face) + face * smoothstep(3.05, 3.5, vL.y + b.x * 1.3 + s.z * .5); vec3 g = tones(v + .1 + s.x * .5, leafDark, leafMid, leafLit, leafHi); c = mix(c, g, smoothstep(.4, .55, moss));
  /* the carving: a groove with a dark and a light lip; the letters fill with lamplight from the top down */
  vec2 q = (vL.xy - vec2(${FACE.x.toFixed(2)}, ${FACE.y.toFixed(2)})) / vec2(${FACE.w.toFixed(2)}, ${FACE.h.toFixed(2)});
  if (face > .5 && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) { float m = texture(uCarve, q).r, hi = texture(uCarve, q + vec2(.0022, -.0048)).r, lo = texture(uCarve, q - vec2(.0022, -.0048)).r, halo = textureLod(uCarve, q, 4.5).r; c = mix(c, mix(rockDark, vec3(.05, .06, .13), .55), smoothstep(.35, .65, m) * .92); c = mix(c, mix(rockLit, vec3(1.), .35), clamp(lo - m, 0., 1.) * .75); c *= 1. - clamp(hi - m, 0., 1.) * .3;
    float on = smoothstep(1. - uLit * 1.35, 1.25 - uLit * 1.35, q.y); /* by day the letters are dark, lamplight would not be read */ c = mix(c, mix(vec3(1., .9, .62), vec3(.165, .118, .204), uDay), smoothstep(.3, .6, m) * on); c += vec3(1., .5, .16) * halo * on * (.34 + uWarm * .5) * (1. - m) * (1. - uDay); }
  /* lamps nearby */
  float warm = 0.; for (int i = 0; i < 8; i++) { vec4 L = uLight[i]; if (L.w < .01) continue; vec3 d = L.xyz - vP; float k = dot(d, d); warm += max(dot(n, d / sqrt(k)) * .7 + .3, 0.) * L.w * uLamps / (1. + k * .16); } c = mix(c, body * vec3(1.5, 1.05, .7) + vec3(.14, .06, .0), min(.55, smoothstep(.1, .8, warm + b.z * .2)));
  c = mix(c, c * 1.12 + .05, uWarm * .7);
  /* water runs off while it rises */
  float run = texture(uStroke, vec2(vL.x * .33 + uSeed, vL.y * .05 + uTime * .5)).z + texture(uStroke, vec2(vL.x * .8, vL.y * .12 + uTime * .9)).x * .5; vec3 fc = mix(mix(haze, sunCol, .5), vec3(.78, .87, 1.), uStars * .5); c = mix(c, fc, smoothstep(.86, 1., run) * uWet * .85); c = mix(c, c * .72, uWet * .4); c = mix(c, fc, smoothstep(.16, .04, abs(vP.y - .1 + b.x * .3)) * .7);
  O = vec4(distant(c, vP), 1.);
}`,
    }),
  );
  /* the line around it needs smooth normals */
  const soft = new BufferGeometry();
  soft.setAttribute('position', g.attributes.position.clone());
  const hull = mergeVertices(soft, 0.02);
  hull.computeVertexNormals();
  const line = new Mesh(hull, new RawShaderMaterial({
    glslVersion: GLSL3,
    side: BackSide,
    uniforms: { ...air },
    vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position, normal; out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position + normal * .035, 1.); vP = vec3(w.x, w.y * uFlip, w.z); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${glsl} in vec3 vP; out vec4 O; void main() { if (uFlip < 0. && vP.y < 0.) discard; O = vec4(distant(rockDark * .45, vP), 1.); }`,
  }));
  /* what the pointer meets */
  const touch = new Mesh(new BoxGeometry(W + 0.4, TOP + 0.6, 1), new MeshBasicMaterial({ visible: false }));
  touch.position.set(0, TOP / 2, -0.3);
  const group = new Group();
  const lean = new Group();
  lean.add(mesh, line, touch);
  lean.rotation.x = -0.13;
  group.add(lean);
  group.visible = false;
  let up = 0;
  let speed = 0;
  let lit = 0;
  let warm = 0;
  let wet = 0;
  return {
    group, touch,
    state: { up: 0, lit: 0 },
    /** on upright screens the stone stands higher, so that the button fits under the words */
    raise: 0,
    write(c: Carving) {
      carve(canvas, c);
      picture.needsUpdate = true;
    },
    /** `rise`: should it stand above the water; `hot`: the pointer or the focus is on it */
    step(dt: number, rise: boolean, hot: boolean, time: number) {
      const before = up;
      /* a spring that swings four per cent too far */
      const n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i++) {
        speed += (((rise ? 1 : 0) - up) * (rise ? 7 : 9) - speed * (rise ? 3.6 : 5)) * (dt / n);
        up += speed * (dt / n);
      }
      if (!rise && up < 0.004) up = speed = 0;
      wet = Math.max(rise && up < 0.97 ? Math.min(1, wet + dt * 6) : 0, wet - dt * 0.42);
      lit += ((rise && up > 0.9 ? 1 : 0) - lit) * (1 - Math.exp(-dt * (rise ? 2.2 : 6)));
      warm += ((hot ? 1 : 0) - warm) * (1 - Math.exp(-dt * 12));
      own.uLit.value = lit;
      own.uWarm.value = warm;
      own.uWet.value = wet;
      group.visible = up > 0.002;
      lean.position.y = this.raise - (TOP + 0.75 + this.raise) * (1 - up) + Math.sin(time * 0.9) * 0.02;
      lean.rotation.z = Math.sin(time * 0.6) * 0.004 + (1 - Math.min(1, up)) * 0.05;
      lean.scale.setScalar(1 + warm * 0.012);
      this.state.up = up;
      this.state.lit = lit;
      return { started: before < 0.02 && up >= 0.02 && rise, moving: Math.abs(speed) };
    },
  };
};
