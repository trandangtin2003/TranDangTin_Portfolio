import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DataTexture, Euler, InstancedMesh, Matrix4, Object3D, OctahedronGeometry, Quaternion, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector3, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Maze } from './maze';

/* ---------- characters, made from spheres, cones and tubes ---------- */

export type V3 = [number, number, number];
export const part = (g: BufferGeometry, color: V3, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) => {
  const out = g.index ? g.toNonIndexed() : g;
  out.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s)));
  const n = out.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(color, i * 3);
  out.setAttribute('color', new BufferAttribute(a, 3));
  return out;
};
const ball = (r: number, detail = 20) => new SphereGeometry(r, detail, Math.round(detail * 0.7));
const both = (f: (s: number) => BufferGeometry) => [f(1), f(-1)];
const Q = Math.PI / 2;
const COAT: V3 = [0.13, 0.17, 0.27];
const WHITE: V3 = [0.94, 0.92, 0.88];
const ORANGE: V3 = [1, 0.62, 0.2];
const SCARF: V3 = [1, 0.55, 0.12];
const BRASS: V3 = [0.62, 0.44, 0.2];

export const penguin = () =>
  mergeGeometries([
    part(ball(0.27, 48), COAT, [0, 0.37, 0], [1, 1.26, 0.95]), part(ball(0.245, 48), WHITE, [0, 0.35, 0.085], [0.88, 1.14, 0.78]), part(ball(0.2, 44), COAT, [0, 0.71, 0]),
    ...both((s) => part(ball(0.105, 36), WHITE, [s * 0.068, 0.715, 0.1], [1, 1.1, 0.85])), ...both((s) => part(ball(0.03, 8), [0.02, 0.02, 0.03], [s * 0.075, 0.735, 0.183])),
    part(new ConeGeometry(0.055, 0.17, 12), ORANGE, [0, 0.675, 0.25], [1, 1, 0.8], [Q, 0, 0]), ...both((s) => part(ball(0.1, 12), COAT, [s * 0.285, 0.42, 0.02], [0.34, 1.7, 0.8], [0, 0, s * 0.5])),
    ...both((s) => part(ball(0.085, 12), ORANGE, [s * 0.11, 0.03, 0.09], [1, 0.42, 1.5])), part(new TorusGeometry(0.165, 0.05, 16, 48), SCARF, [0, 0.565, 0], [1, 1, 1], [Q, 0, 0]),
    part(ball(0.05, 10), SCARF, [-0.1, 0.47, 0.2], [1, 2, 0.5], [0, 0, 0.3]), part(new CylinderGeometry(0.014, 0.014, 0.34, 6), BRASS, [0.41, 0.6, 0.2], [1, 1, 1], [0.35, 0, -0.62]),
    /* the lantern: ring, roof, flame behind glass, four posts, foot */
    part(new TorusGeometry(0.04, 0.011, 8, 16), BRASS, [0.5, 0.69, 0.27]), part(new ConeGeometry(0.115, 0.085, 6), BRASS, [0.5, 0.61, 0.27]), part(ball(0.078, 12), [2, 1.55, 1.14], [0.5, 0.49, 0.27], [1, 1.15, 1]),
    ...[0, 1, 2, 3].map((k) => part(new CylinderGeometry(0.008, 0.008, 0.18, 5), BRASS, [0.5 + Math.cos(k * Q + 0.6) * 0.085, 0.49, 0.27 + Math.sin(k * Q + 0.6) * 0.085])), part(new CylinderGeometry(0.1, 0.11, 0.035, 12), BRASS, [0.5, 0.39, 0.27]),
  ])!.scale(1.2, 1.2, 1.2);

export const rat = () => {
  const fur: V3 = [0.42, 0.37, 0.43];
  const pink: V3 = [0.8, 0.5, 0.5];
  const tail = new CatmullRomCurve3(([[0, 0.2, -0.3], [0.12, 0.1, -0.6], [-0.1, 0.08, -0.85], [0.12, 0.1, -1.15], [0.02, 0.2, -1.35]] as V3[]).map((p) => new Vector3(...p)));
  return mergeGeometries([
    part(ball(0.36), fur, [0, 0.44, -0.05], [1, 1.12, 1.15]), part(ball(0.24), fur, [0, 0.42, 0.12], [0.95, 1, 0.9]), part(ball(0.21), fur, [0, 0.82, 0.2], [0.95, 0.88, 1.15]),
    part(new ConeGeometry(0.15, 0.38, 16), fur, [0, 0.76, 0.46], [1, 1, 0.85], [Q + 0.12, 0, 0]), part(ball(0.04, 8), pink, [0, 0.755, 0.65]),
    ...both((s) => part(ball(0.19, 16), fur, [s * 0.21, 1.05, 0.1], [1, 1, 0.22], [0, s * -0.25, s * -0.2])), ...both((s) => part(ball(0.135, 14), pink, [s * 0.212, 1.05, 0.135], [1, 1, 0.12], [0, s * -0.25, s * -0.2])),
    ...both((s) => part(ball(0.045, 10), [2, 1.12, 1.06], [s * 0.095, 0.875, 0.385])), ...both((s) => part(ball(0.08, 10), pink, [s * 0.2, 0.42, 0.33], [0.8, 0.7, 1.3])), ...both((s) => part(ball(0.1, 10), pink, [s * 0.2, 0.05, 0.12], [1, 0.4, 1.8])),
    part(new TorusGeometry(0.2, 0.035, 8, 22), [0.95, 0.7, 0.28], [0, 0.64, 0.1], [1, 1, 1], [Q - 0.25, 0, 0]), part(new TubeGeometry(tail, 24, 0.035, 7), pink),
  ])!;
};

export const gem = () => {
  const g = part(new OctahedronGeometry(0.17), [1.02, 1.62, 1.36]);
  g.scale(1, 1.35, 1);
  return g;
};

/** Every wall of a maze as one mesh of rounded stones. */
export const stones = (maze: Maze, x0: number, z0: number, material: Material) => {
  const list: V3[] = [];
  for (let c = -1; c < maze.cols; c++) for (let r = 0; r < maze.rows; r++) if (maze.wallE(c, r)) list.push([x0 + c + 1, z0 + r + 0.5, Q]);
  for (let c = 0; c < maze.cols; c++) for (let r = -1; r < maze.rows; r++) if (maze.wallS(c, r)) list.push([x0 + c + 0.5, z0 + r + 1, 0]);
  const mesh = new InstancedMesh(new RoundedBoxGeometry(1.17, 0.4, 0.17, 2, 0.045), material, list.length);
  const o = new Object3D();
  list.forEach(([x, z, a], i) => {
    o.position.set(x, 0.2, z);
    o.rotation.y = a;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.frustumCulled = false;
  return mesh;
};

/** The walls around every cell, as a small picture the floor shader can read. */
export const wallPicture = (maze: Maze) => {
  const data = new Uint8Array(maze.cols * maze.rows * 4);
  for (let r = 0; r < maze.rows; r++) for (let c = 0; c < maze.cols; c++) data.set([maze.wallE(c, r), maze.wallS(c, r), maze.wallE(c - 1, r), maze.wallS(c, r - 1)].map((v) => v * 255), (r * maze.cols + c) * 4);
  const texture = new DataTexture(data, maze.cols, maze.rows);
  texture.needsUpdate = true;
  return texture;
};
