import { CatmullRomCurve3, Vector3 } from 'three';

/** The boat's way through the bay. `z` runs away from the visitor. */
const POINTS: [number, number][] = [[0, 24], [0, 0], [3, -24], [-5, -54], [6, -88], [-4, -122], [5, -154], [0, -184], [0, -224]];
export const curve = new CatmullRomCurve3(POINTS.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
curve.arcLengthDivisions = 600;
export const LENGTH = curve.getLength();
const START = 24;
export const REACH = LENGTH - START - 40;
export const at = (s: number, out = new Vector3()) => curve.getPointAt(Math.max(0, Math.min(1, (s + START) / LENGTH)), out);
export const heading = (s: number, out = new Vector3()) => curve.getTangentAt(Math.max(0, Math.min(1, (s + START) / LENGTH)), out);

/** Where the whirlpools wait, as a distance along the way. */
export const STOPS = [0.18, 0.385, 0.59, 0.795, 0.99].map((f) => ({ s: f * REACH }));

export type Rock = { k: number; x: number; z: number; h: number; w: number; a: number };
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** The first view is composed by hand, the rest of the bay grows along the way. */
export const rocks = (): Rock[] => {
  const list: Rock[] = [
    /* a dark wall close by on the left, a tall tower on the right, the gap with the moon between them */
    { k: 0, x: -33, z: -26, h: 46, w: 0.95, a: 2.4 }, { k: 1, x: 47, z: -74, h: 62, w: 0.8, a: 0.6 }, { k: 2, x: 74, z: -58, h: 34, w: 1, a: 2.1 }, { k: 3, x: -44, z: -104, h: 52, w: 0.9, a: 1.2 },
    { k: 1, x: -30, z: -152, h: 50, w: 0.85, a: 3.3 }, { k: 4, x: 56, z: -140, h: 34, w: 0.95, a: 5.1 }, { k: 0, x: 72, z: -150, h: 44, w: 0.9, a: 0.2 }, { k: 2, x: -84, z: -150, h: 50, w: 0.9, a: 2.6 },
  ];
  const r = seeded(77);
  const p = new Vector3();
  const free = (x: number, z: number, radius: number) => {
    const here = new Vector3(x, 0, z);
    for (let s = -20; s < REACH + 60; s += 6) if (at(s, p).distanceTo(here) < radius + 12) return false;
    /* room for the stones, and an open horizon where the sun comes up */
    for (const stop of STOPS) { const d = heading(stop.s); at(stop.s, p); if (p.addScaledVector(d, 3.6).add(new Vector3(-d.z * 6.2, 0, d.x * 6.2)).distanceTo(here) < radius + 10.5) return false; }
    if (z < -REACH - 10 && Math.abs(x) < radius + 26 - (z + REACH) * 0.12) return false;
    return list.every((o) => Math.hypot(o.x - x, o.z - z) > (o.h * o.w * 0.4 + radius) * 0.78);
  };
  const add = (n: number, near: number, far: number, low: number, high: number) => {
    for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
      const s = (r() * 1.25 - 0.02) * REACH;
      at(s, p);
      const side = r() < 0.5 ? -1 : 1;
      const h = low + (high - low) * r() ** 1.3;
      const k = Math.floor(r() * 5);
      const w = 0.8 + r() * 0.35;
      const radius = h * w * [0.42, 0.3, 0.6, 0.36, 0.85][k];
      const x = p.x + side * (near + (far - near) * r() + radius);
      const z = p.z - r() * 14;
      if (z > -96 && Math.abs(x) < 90) continue;
      if (!free(x, z, radius)) continue;
      list.push({ k, x, z, h, w, a: r() * 6.28 });
      i++;
    }
  };
  add(9, 14, 32, 26, 58);
  add(11, 12, 44, 6, 17);
  add(28, 58, 190, 34, 78);
  /* behind the end of the way the bay goes on */
  for (const [k, x, z, h] of [[1, 58, -280, 56], [0, -52, -296, 48], [3, 84, -372, 50], [2, -96, -330, 54], [4, 116, -350, 46], [1, -74, -400, 60]]) list.push({ k, x, z, h, w: 0.9, a: x });
  /* and before its beginning, where one looks when he says hello */
  for (const [k, x, z, h, w, a] of [[1, 42, 104, 40, 0.85, 1.1], [3, 84, 150, 56, 0.9, 2.2], [0, -78, 150, 50, 0.9, 0.4], [2, -118, 210, 58, 0.95, 4], [1, -160, 170, 60, 0.9, 3.4]]) list.push({ k, x, z, h, w, a });
  return list;
};
