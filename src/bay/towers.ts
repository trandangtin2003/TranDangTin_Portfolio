import { BufferAttribute, BufferGeometry, DataTexture, Frustum, GLSL3, Group, InstancedMesh, LinearFilter, Matrix4, Object3D, RawShaderMaterial, RedFormat, Sphere, UnsignedByteType, type PerspectiveCamera, type Texture } from 'three';
import { air, glsl } from './light';
import type { Rock } from './way';

const RINGS = 73;
const ROUND = 128;
const KINDS = 5;

export type TowerData = { shape: Int16Array; limit: number };
export const readTowers = (file: ArrayBuffer): TowerData => ({ limit: new Float32Array(file, 0, 1)[0], shape: new Int16Array(file.slice(4)) });

/** One tower as a grid around its axis; `skip` leaves out rings and columns for those far away. */
const grid = (d: TowerData, kind: number, skip: number) => {
  const cols = ROUND / skip + 1;
  const rows = (RINGS - 1) / skip + 1;
  const position = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const index: number[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const o = (kind * RINGS * ROUND + j * skip * ROUND + ((i * skip) % ROUND)) * 3;
      const n = j * cols + i;
      for (let c = 0; c < 3; c++) position[n * 3 + c] = (d.shape[o + c] / 32767) * d.limit;
      uv.set([i / (cols - 1), j / (rows - 1)], n * 2);
      if (i < cols - 1 && j < rows - 1) index.push(n, n + cols, n + 1, n + 1, n + cols, n + cols + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
};

/** Bare rock and foliage, both painted with four flat tones; `shell` is a second, ragged layer of leaves that stands off the rock. */
export const createTowers = (rocks: Rock[], data: TowerData, picture: Texture, leaves: Texture) => {
  const group = new Group();
  const o = new Object3D();
  const material = (kind: number, shell = false) => {
    const m = new RawShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { ...air, uPicture: { value: picture }, uLeaves: { value: leaves }, uKind: { value: kind } },
      vertexShader: `precision highp float; precision highp sampler2D; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip, uKind; uniform sampler2D uPicture; in mat4 instanceMatrix; in vec3 position; in vec2 uv; out vec3 vP; out vec2 vU; flat out mat3 vM; flat out float vK; flat out vec2 vO;
void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vU = uv; mat3 m = mat3(instanceMatrix); vK = max(1., floor(length(m[0]) * .48 + .5)); vO = (modelMatrix * instanceMatrix[3]).xz; vM = mat3(m[0] / dot(m[0], m[0]), m[1] / dot(m[1], m[1]), m[2] / dot(m[2], m[2]));
  ${shell ? `float t = clamp(uv.y, .008, .992); vec3 n = normalize(vM * (textureLod(uPicture, vec2(uv.x, 1. - (uKind * 2. + t) / ${KINDS * 2}.), 2.).rgb * 2. - 1.)); float leaf = textureLod(uPicture, vec2(uv.x, 1. - (uKind * 2. + 1. + t) / ${KINDS * 2}.), 2.5).r; w.xyz += n * (.15 + 1.25 * leaf);` : ''}
  vP = vec3(w.x, w.y * uFlip, w.z); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${glsl}
uniform sampler2D uPicture, uLeaves; uniform float uKind; in vec3 vP; in vec2 vU; flat in mat3 vM; flat in float vK; flat in vec2 vO; out vec4 O;
void main() {
  if (uFlip < 0. && vP.y < -.02) discard;
  float t = clamp(vU.y, .008, .992), far = distance(vP, uEye); vec2 m = texture(uPicture, vec2(vU.x, 1. - (uKind * 2. + 1. + t) / ${KINDS * 2}.)).rg; vec2 cl = texture(uLeaves, vec2(vU.x * vK, (vP.y - .85 * distance(vP.xz, vO)) / 5.)).rg; float fine = smoothstep(190., 70., far);
  ${shell ? 'float a = m.x + (cl.g - .52) * .45 - (1. - smoothstep(.5, .6, normalize(vM * (texture(uPicture, vec2(vU.x, 1. - (uKind * 2. + t) / 10.)).rgb * 2. - 1.)).y * .5 + .5)) * .8; float cover = smoothstep(.5, .5 + clamp(fwidth(a), .02, .3), a); if (cover < .05) discard;' : ''}
  vec3 n = normalize(vM * (texture(uPicture, vec2(vU.x, 1. - (uKind * 2. + t) / ${KINDS * 2}.)).rgb * 2. - 1.));
  /* the light stands ahead over the water, the sky fills from above */
  vec3 key = normalize(uEye + uKey - vP); float l = dot(n, key), up = n.y * .5 + .5;
  /* a second, finer brush: near the eye the big strokes break up into small ones */
  vec2 f = abs(n.x) > abs(n.z) ? vP.zy : vP.xy; vec2 b = texture(uStroke, f * vec2(.034, .021)).xy - .5; vec3 small = texture(uStroke, f * vec2(.16, .1)).rgb - .5; float close = smoothstep(95., 25., far);
  float leaf = .2 + uDirect * .5 * max(l, -.3) + .22 * up * up + (m.y - .62) * .5 + b.x * .1 + (cl.r - .42) * .78 * fine${shell ? ' + .05' : ' - .07 * fine'}; float rock = .27 - .075 * smoothstep(.7, 1., uStars) + uDirect * .56 * max(l, -.35) + .14 * up + (m.y - .6) * .8 + b.y * .13 + small.y * .14 * close;
  vec3 g = tones(leaf, leafDark, leafMid, leafLit, leafHi)${shell ? '; vec3 c = g;' : `, r = tones(rock, rockDark, rockMid, rockLit, mix(rockLit, sunCol, .16 + .34 * uDirect));
  vec3 c = mix(r, g, smoothstep(.42, .5, m.x + (cl.g - .5) * .5 * fine));`}
  /* the dark line the tide leaves, and light thrown back by the water */
  c = mix(c, rockDark * .72, smoothstep(1.35, .3, vP.y + b.x * .7) * .8); c += seaFar * .1 * smoothstep(7., .5, vP.y) * (1. - up);
  O = vec4(distant(c, vP), ${shell ? 'cover' : '1.'});
}`,
    });
    m.alphaToCoverage = shell;
    return m;
  };
  /* one set for the eye, a coarser one for the mirror */
  const steps = [1, 2, 4];
  const grids = Array.from({ length: KINDS }, (_, kind) => steps.map((n) => grid(data, kind, n)));
  const places = rocks.map((r) => {
    o.position.set(r.x, 0, r.z);
    o.rotation.y = r.a;
    o.scale.set(r.h * r.w, r.h, r.h * r.w);
    o.updateMatrix();
    return o.matrix.clone();
  });
  const sets = [0, 1].map((mirrored) =>
    Array.from({ length: KINDS }, (_, kind) => {
      const mat = material(kind);
      const most = rocks.filter((r) => r.k === kind).length;
      return steps.map((_, step) => {
        const mesh = new InstancedMesh(grids[kind][step], mat, most);
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.visible = !mirrored;
        group.add(mesh);
        return mesh;
      });
    }),
  );
  const shells = Array.from({ length: KINDS }, (_, kind) => {
    const mat = material(kind, true);
    const most = rocks.filter((r) => r.k === kind).length;
    return [1].map((step) => {
      const mesh = new InstancedMesh(grids[kind][step], mat, most);
      mesh.count = 0;
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    });
  });
  const view = new Matrix4();
  const frustum = new Frustum();
  const ball = new Sphere();
  const level = new Uint8Array(rocks.length);
  const order = rocks.map((_, i) => ({ i, d: 0 }));
  return {
    group,
    /** choose what to draw for this camera */
    see(camera: PerspectiveCamera) {
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const set of [...sets, shells]) for (const kind of set) for (const mesh of kind) mesh.count = 0;
      /* the nearest first, so that hidden rocks are not painted at all */
      for (const q of order) q.d = Math.hypot(rocks[q.i].x - camera.position.x, rocks[q.i].z - camera.position.z) - rocks[q.i].h * rocks[q.i].w * 0.4;
      order.sort((a, b) => a.d - b.d);
      order.forEach(({ i, d }) => {
        const r = rocks[i];
        ball.center.set(r.x, 0, r.z);
        ball.radius = r.h * 1.12;
        if (!frustum.intersectsSphere(ball)) return;
        /* a little slack, so that no rock flickers between two steps */
        const want = d < 40 ? 0 : d < 130 ? 1 : 2;
        const slack = d < 46 && d > 34 ? 1 : d < 138 && d > 122 ? 1 : 0;
        if (!slack || Math.abs(level[i] - want) > 1) level[i] = want;
        for (const [m, set] of sets.entries()) {
          const mesh = set[r.k][m ? 2 : level[i]];
          mesh.setMatrixAt(mesh.count++, places[i]);
          mesh.instanceMatrix.needsUpdate = true;
        }
        if (d < 100) {
          const mesh = shells[r.k][0];
          mesh.setMatrixAt(mesh.count++, places[i]);
          mesh.instanceMatrix.needsUpdate = true;
        }
      });
    },
    mirrored(on: boolean) {
      sets.forEach((set, m) => { for (const kind of set) for (const mesh of kind) mesh.visible = on === !!m && mesh.count > 0; });
      for (const kind of shells) for (const mesh of kind) mesh.visible = !on && mesh.count > 0;
    },
  };
};

/* ---------- how far the next rock is, for the foam along the shore ---------- */

export const SHORE = { x: -84, z: -372, w: 168, d: 408 };
export const shoreMap = (rocks: Rock[], data: TowerData) => {
  const [W, H] = [336, 816];
  const map = new Uint8Array(W * H).fill(255);
  const foot = (k: number, a: number) => {
    const i = Math.round((((a / (Math.PI * 2)) % 1) + 1) * ROUND) % ROUND;
    const o = (k * RINGS * ROUND + 4 * ROUND + i) * 3;
    return (Math.hypot(data.shape[o], data.shape[o + 2]) / 32767) * data.limit;
  };
  for (const r of rocks) {
    const size = r.h * r.w;
    const far = size * 0.95 + 9;
    const [x0, x1] = [(r.x - far - SHORE.x) / SHORE.w, (r.x + far - SHORE.x) / SHORE.w].map((v) => Math.max(0, Math.min(W - 1, Math.round(v * W))));
    const [z0, z1] = [(r.z - far - SHORE.z) / SHORE.d, (r.z + far - SHORE.z) / SHORE.d].map((v) => Math.max(0, Math.min(H - 1, Math.round(v * H))));
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const x = SHORE.x + ((i + 0.5) / W) * SHORE.w - r.x;
        const z = SHORE.z + ((j + 0.5) / H) * SHORE.d - r.z;
        const d = Math.hypot(x, z) - foot(r.k, Math.atan2(z, x) + r.a) * size;
        const v = Math.max(0, Math.min(255, (d / 9) * 255));
        if (v < map[j * W + i]) map[j * W + i] = v;
      }
  }
  const t = new DataTexture(map, W, H, RedFormat, UnsignedByteType);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};
