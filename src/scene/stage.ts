import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, ExtrudeGeometry, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, NormalBlending,
  Path, RawShaderMaterial, Shape, Vector2, Vector3, Vector4, type IUniform, type Texture,
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as glsl from './shaders';

/** The red set that comes back on this page: raised letters on a painted wall, lit by one hanging lamp. */

export type Uniforms = Record<string, IUniform>;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const four = () => Array.from({ length: glsl.LAMPS }, () => new Vector4());
/** What every shader here can ask for. */
export const commonUniforms = () => ({
  uRays: { value: null as Texture | null }, uWalls: { value: null as Texture | null }, uLp: { value: four() }, uLc: { value: four() }, uLd: { value: four() },
  uLens: { value: new Vector3() }, uT: { value: 0 }, uTaps: { value: 2 }, uRes: { value: new Vector2(1, 1) }, uGrain: { value: 1 }, uVignette: { value: 0.55 }, uFog: { value: 1 }, uWarm: { value: 1 },
});
export const stageUniforms = () => ({
  uMask: { value: null as Texture | null }, uFrame: { value: new Vector2(1, 1) }, uBarA: { value: new Vector3() }, uBarB: { value: new Vector3() }, uPaint: { value: new Color(0.87, 0.056, 0.013) },
  uFire: { value: new Vector2() }, uAlarm: { value: new Vector2() }, uPower: { value: 1 }, uGround: { value: 0 }, uSink: { value: 2.1 }, uRoof: { value: new Vector2(1e3, 1) }, uSet: { value: 1 }, uThick: { value: 0.2 }, uMe: { value: new Vector4(1, 1, 1, 0) }, uA: { value: null as Texture | null }, uN: { value: null as Texture | null }, uH: { value: null as Texture | null }, uE: { value: null as Texture | null },
});

export type MaterialOptions = { stage?: boolean; own?: Uniforms; colors?: boolean; many?: boolean; clear?: boolean; add?: boolean; over?: boolean };
export const painter = (common: Uniforms, set: Uniforms) => (fragmentShader: string, o: MaterialOptions = {}) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    defines: { ...(o.colors && { USE_COLOR: 1 }), ...(o.many && { USE_INSTANCING: 1 }) },
    uniforms: { ...common, ...(o.stage ? set : {}), ...o.own },
    vertexShader: `precision highp float;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix, modelViewMatrix; in vec3 position, normal, color; in vec2 uv; in mat4 instanceMatrix;
${o.stage ? glsl.stageVertex : glsl.vertex}`,
    fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; uniform vec3 cameraPosition;\n${fragmentShader}`,
    transparent: !!o.clear,
    depthWrite: !o.clear,
    depthTest: !o.over,
    blending: o.add ? AdditiveBlending : NormalBlending,
  });

/* ---------- letters ---------- */

export type Box = { x: number; y: number; w: number; h: number; stem: number; bar?: number };
const polygon = (points: [number, number][]) => new Shape(points.map(([x, y]) => new Vector2(x, y)));
export const letterT = ({ x, y, w, h, stem, bar = 1 }: Box) =>
  polygon([[x, y], [x + w, y], [x + w, y - bar], [x + (w + stem) / 2, y - bar], [x + (w + stem) / 2, y - h], [x + (w - stem) / 2, y - h], [x + (w - stem) / 2, y - bar], [x, y - bar]]);
export const letterN = ({ x, y, w, h, stem }: Box) => {
  const e = stem * 1.12;
  const k = (h * stem) / (w - e);
  return polygon([[x, y], [x + e, y], [x + w - stem, y - h + k], [x + w - stem, y], [x + w, y], [x + w, y - h], [x + w - e, y - h], [x + stem, y - k], [x + stem, y - h], [x, y - h]]);
};

/** A word from the font, as shapes: left edge x, baseline y, capitals as tall as `size`. */
export const word = (path: (string | number)[][], x: number, y: number, size: number) => {
  const outlines: Path[] = [];
  let p = new Path();
  for (const [op, ...a] of path) {
    const n = (a as number[]).map((v, i) => (i % 2 ? y : x) + v * size);
    if (op === 'M') p.moveTo(n[0], n[1]);
    else if (op === 'L') p.lineTo(n[0], n[1]);
    else if (op === 'Q') p.quadraticCurveTo(n[0], n[1], n[2], n[3]);
    else {
      outlines.push(p);
      p = new Path();
    }
  }
  /* the font draws letters one way around and the holes in them the other way */
  const area = (o: Path) => o.getPoints(6).reduce((sum, a, i, all) => sum + a.x * all[(i + 1) % all.length].y - all[(i + 1) % all.length].x * a.y, 0);
  const solid = outlines.filter((o) => area(o) < 0).map((o) => {
    const shape = new Shape();
    shape.curves = o.curves;
    shape.currentPoint = o.currentPoint;
    return shape;
  });
  for (const hole of outlines.filter((o) => area(o) >= 0)) {
    const at = hole.getPoints(4)[0];
    const inside = solid.find((s) => {
      const points = s.getPoints(6);
      let odd = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) if (points[i].y > at.y !== points[j].y > at.y && at.x < ((points[j].x - points[i].x) * (at.y - points[i].y)) / (points[j].y - points[i].y) + points[i].x) odd = !odd;
      return odd;
    });
    inside?.holes.push(hole);
  }
  return solid;
};

export const raise = (shape: Shape, depth: number, curves = 9) => {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 2, curveSegments: curves });
  g.translate(0, 0, -depth);
  return toCreasedNormals(g, 0.3);
};

/** What stands in the way of the light, seen from the front: letters in red, a person in green. */
export const shadowMask = (shapes: Shape[], frame: Vector2, person?: { image: CanvasImageSource; x: number; y: number; w: number; h: number }) => {
  const size = 1024;
  const px = (x: number) => (x / frame.x) * (size / 2) + size / 2;
  const py = (y: number) => size / 2 - (y / frame.y) * (size / 2);
  const sheet = () => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c.getContext('2d')!;
  };
  const m = sheet();
  m.fillStyle = '#000';
  m.fillRect(0, 0, size, size);
  if (person) {
    const cut = sheet();
    cut.drawImage(person.image, px(person.x), py(person.y), px(person.x + person.w) - px(person.x), py(person.y - person.h) - py(person.y));
    cut.globalCompositeOperation = 'source-in';
    cut.fillStyle = '#0f0';
    cut.fillRect(0, 0, size, size);
    m.drawImage(cut.canvas, 0, 0);
  }
  m.globalCompositeOperation = 'lighter';
  m.fillStyle = '#f00';
  for (const s of shapes) {
    m.beginPath();
    for (const ring of [s, ...s.holes]) {
      ring.getPoints(6).forEach((p, i) => (i ? m.lineTo(px(p.x), py(p.y)) : m.moveTo(px(p.x), py(p.y))));
      m.closePath();
    }
    m.fill('evenodd');
  }
  const t = new CanvasTexture(m.canvas);
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  return t;
};

/* ---------- the lamp: a bar on a cable, slanted like the accent in his name ---------- */

export type LampPlace = { x: number; y: number; length: number; thick: number; tilt: number; top: number };
export class Lamp {
  tube: Mesh;
  cable: Mesh;
  place: LampPlace = { x: 0, y: 1, length: 1, thick: 0.2, tilt: 0.56, top: 2 };
  angle = 0;
  speed = 0;

  constructor(paint: ReturnType<typeof painter>, private set: ReturnType<typeof stageUniforms>) {
    this.tube = new Mesh(new BufferGeometry(), paint(glsl.tube, { stage: true }));
    this.cable = new Mesh(new BufferGeometry(), paint(glsl.cable, { stage: true }));
  }

  /** a pendulum that is never quite still */
  swing(dt: number, clock: number) {
    this.speed += (-this.angle * 5.2 - this.speed * 0.55 + Math.sin(clock * 0.7) * 0.05) * dt;
    this.angle = clamp(this.angle + this.speed * dt, -0.21, 0.21);
  }

  push(v: number) {
    this.speed = clamp(this.speed + v, -0.9, 0.9);
  }

  hang() {
    const { x, y, length, thick, tilt, top } = this.place;
    const rope = top - y;
    const cx = x + Math.sin(this.angle) * rope;
    const cy = top - Math.cos(this.angle) * rope;
    const z = 1.5;
    const t = tilt + this.angle;
    const [dx, dy] = [Math.cos(t) * length * 0.5, Math.sin(t) * length * 0.5];
    this.set.uBarA.value.set(cx - dx, cy - dy, z + 0.3);
    this.set.uBarB.value.set(cx + dx, cy + dy, z + 0.3);
    this.set.uThick.value = thick;
    const [nx, ny] = [-Math.sin(t) * thick * 0.46, Math.cos(t) * thick * 0.46];
    const quad = (g: BufferGeometry, p: number[]) => {
      g.setAttribute('position', new BufferAttribute(new Float32Array([p[0], p[1], z, p[2], p[3], z, p[4], p[5], z, p[0], p[1], z, p[4], p[5], z, p[6], p[7], z]), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(18).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(12), 2));
    };
    quad(this.tube.geometry, [cx - dx - nx, cy - dy - ny, cx + dx - nx, cy + dy - ny, cx + dx + nx, cy + dy + ny, cx - dx + nx, cy - dy + ny]);
    const w = thick * 0.035;
    quad(this.cable.geometry, [cx - w, cy, cx + w, cy, x + w, top, x - w, top]);
  }
}
