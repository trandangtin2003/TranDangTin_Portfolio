import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { air } from './light';
import { ball, drawn, hose, part, pill, ring, rod, turned, type V3 } from './cel';

/* The boat looks along -z. Its floor is a little below the water line. */

const HALF = 1.95;
const width = (z: number) => 0.6 * Math.max(0, 1 - Math.abs(z / HALF) ** 2.7) ** 0.62;
const rimY = (z: number) => 0.25 + 0.27 * Math.abs(z / HALF) ** 2.4 + (z < 0 ? 0.1 * Math.abs(z / HALF) ** 4 : 0);
const keel = (z: number) => -0.24 + 0.44 * Math.abs(z / HALF) ** 3.2;

export const hull = (inside: boolean, color: string) => {
  const [nz, na] = [40, 18];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= nz; i++)
    for (let j = 0; j <= na; j++) {
      const z = (-1 + (2 * i) / nz) * HALF * (inside ? 0.993 : 1);
      const a = (-1 + (2 * j) / na) * (Math.PI / 2);
      const w = width(z) * (inside ? 0.93 : 1);
      const k = keel(z) + (inside ? 0.06 : 0);
      /* planks: the side goes out in small steps */
      const s = Math.sin(a);
      position.push(Math.sign(s) * Math.abs(s) ** 0.78 * w, rimY(z) - (rimY(z) - k) * Math.cos(a) ** 0.85, z);
      if (i < nz && j < na) {
        const q = i * (na + 1) + j;
        const t = q + na + 1;
        index.push(...(inside ? [q, t, q + 1, q + 1, t, t + 1] : [q, q + 1, t, q + 1, t + 1, t]));
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return part(g, color);
};
const along = (side: number, out: number, up: number, n = 26): V3[] => Array.from({ length: n + 1 }, (_, i) => (-1 + (2 * i) / n) * HALF * 0.992).map((z) => [side * (width(z) + out), rimY(z) + up, z]);
/* how wide the inside is at a height */
const room = (z: number, y: number) => {
  const c = Math.max(0, Math.min(1, (rimY(z) - y) / (rimY(z) - keel(z) - 0.06))) ** (1 / 0.85);
  return Math.sqrt(1 - c * c) ** 0.78 * width(z) * 0.93;
};
const plank = (z: number, y: number, deep: number) => {
  const n = 6;
  const p: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [z - deep / 2 + (deep * i) / n, z - deep / 2 + (deep * (i + 1)) / n];
    const [a, b] = [room(z0, y), room(z1, y)];
    quad([-a, y, z0], [-b, y, z1], [b, y, z1], [a, y, z0]);
    if (i === 0) quad([-a, y - 0.045, z0], [-a, y, z0], [a, y, z0], [a, y - 0.045, z0]);
    if (i === n - 1) quad([-b, y, z1], [-b, y - 0.045, z1], [b, y - 0.045, z1], [b, y, z1]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return part(g, '#a8683c');
};
/* a small deck closes each end */
const deck = (from: number, to: number) => {
  const p: number[] = [];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const [a, b, y0, y1] = [width(z0) * 0.98, width(z1) * 0.98, rimY(z0) + 0.004, rimY(z1) + 0.004];
    p.push(-a, y0, z0, -b, y1, z1, b, y1, z1, -a, y0, z0, b, y1, z1, a, y0, z0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return part(g, '#b97c4c');
};
/* an unseen lid over the opening keeps the sea out of the boat */
const lid = () => {
  const n = 30;
  const p: number[] = [];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [(-1 + (2 * i) / n) * HALF, (-1 + (2 * (i + 1)) / n) * HALF];
    const [a, b, y0, y1] = [width(z0), width(z1), rimY(z0), rimY(z1)];
    p.push(-a, y0, z0, -b, y1, z1, b, y1, z1, -a, y0, z0, b, y1, z1, a, y0, z0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  const m = new Mesh(g, new MeshBasicMaterial({ colorWrite: false, side: DoubleSide }));
  m.renderOrder = 1;
  return m;
};

export const lantern = (color = '#ffb45c', size = 1) => {
  const g = drawn([
    part(turned([[0.0, -0.15], [0.07, -0.145], [0.135, -0.08], [0.155, 0], [0.135, 0.08], [0.07, 0.145], [0, 0.15]], 18), color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0.92),
    part(rod(0.075, 0.075, 0.03), '#7a3b2a', [0, 0.155, 0]), part(rod(0.075, 0.075, 0.03), '#7a3b2a', [0, -0.155, 0]), part(rod(0.008, 0.008, 0.16, 6), '#c4392f', [0, -0.24, 0]), part(ball(0.022, 8), '#c4392f', [0, -0.33, 0]),
  ]);
  g.scale.setScalar(size);
  return g;
};

/* ---------- the boy ---------- */

const SKIN = '#f0b98c';
const SHIRT = '#fbf1de';
const SHORTS = '#3f5f8f';
const HAIR = '#2b1d24';
const RED = '#d9382c';
const STRAW = '#ecca8c';

const UPPER = 0.23;
const FORE = 0.235;

export const createBoat = () => {
  const group = new Group();
  const body = new Group();
  group.add(body);
  body.add(lid());
  body.add(
    drawn([
      hull(false, '#8a4f2e'), hull(true, '#b57a49'), part(hose(along(1, 0, 0), 0.032, 52), '#d39a5f'), part(hose(along(-1, 0, 0), 0.032, 52), '#d39a5f'), ...[-1, 1].map((s) => part(hose(along(s, 0.012, -0.1).map(([x, y, z]) => [x * 0.985, y, z] as V3), 0.012, 52), '#5d3220')),
      plank(0.34, 0.12, 0.3), plank(-0.98, 0.16, 0.2), plank(1.36, 0.2, 0.22), deck(-1.94, -1.56), deck(1.62, 1.94),
      /* ribs, a coil of rope, a basket with paper lanterns to hand out */
      ...[-0.6, -0.1, 0.8].map((z) => part(hose(Array.from({ length: 9 }, (_, j) => { const a = ((-1 + j / 4) * Math.PI) / 2; return [Math.sin(a) * width(z) * 0.9, rimY(z) - 0.02 - (rimY(z) - keel(z) - 0.09) * Math.cos(a) ** 0.85, z] as V3; }), 0.018, 16), '#7d4a2b')),
      part(ring(0.13, 0.03), '#cdb07a', [0.16, 0.03, -1.3], [1, 1, 1.2], [Math.PI / 2, 0, 0]), part(ring(0.09, 0.03), '#cdb07a', [0.16, 0.07, -1.3], [1, 1, 1.2], [Math.PI / 2, 0, 0]),
      part(turned([[0.0, 0], [0.17, 0], [0.22, 0.12], [0.23, 0.2], [0.215, 0.2], [0.2, 0.1], [0, 0.06]], 20), '#c89252', [-0.12, 0.0, 0.93]),
    ]),
  );
  for (const [x, y, z, c, s] of [[-0.2, 0.25, 0.9, '#ff9a4a', 0.62], [-0.02, 0.23, 0.98, '#ffd06a', 0.55], [-0.14, 0.27, 1.05, '#ff7d5a', 0.5]] as const) {
    const l = lantern(c, s);
    l.position.set(x, y, z);
    l.rotation.set(0.4 + x, 0, 0.5 - z * 0.3);
    body.add(l);
  }
  /* the lamp hangs from a bent bamboo at the bow */
  body.add(drawn([part(hose([[0.1, 0.2, -1.42], [0.16, 0.9, -1.5], [0.3, 1.42, -1.62], [0.5, 1.6, -1.72], [0.66, 1.5, -1.78]], 0.02, 30), '#a9a04e')]));
  const lamp = new Group();
  const lampBody = lantern('#ffb14e', 1.25);
  lampBody.position.y = -0.3;
  lamp.add(lampBody, drawn([part(rod(0.006, 0.006, 0.14, 5), '#5d3220', [0, -0.06, 0])], { line: false }));
  lamp.position.set(0.66, 1.5, -1.78);
  body.add(lamp);

  /* he sits on the middle plank */
  const boy = new Group();
  boy.position.set(0, 0.16, 0.3);
  body.add(boy);
  boy.add(
    drawn([
      part(ball(0.2, 22), SHORTS, [0, 0.09, 0], [1.02, 0.72, 0.95]), ...[-1, 1].flatMap((s) => [part(pill(0.092, 0.24), SHORTS, [s * 0.105, 0.09, -0.02], [1, 1, 1], [-1.42, 0, s * -0.2]), part(pill(0.062, 0.26), SKIN, [s * 0.15, 0.1, -0.31], [1, 1, 1], [-2.75, 0, s * 0.05]), part(ball(0.066, 12), SKIN, [s * 0.155, -0.17, -0.44], [0.85, 0.55, 1.5])]),
    ]),
  );
  const chest = new Group();
  chest.position.set(0, 0.14, 0.01);
  boy.add(chest);
  chest.add(drawn([part(turned([[0, -0.06], [0.17, -0.05], [0.19, 0.03], [0.175, 0.16], [0.17, 0.27], [0.145, 0.36], [0.08, 0.41], [0, 0.42]], 26), SHIRT, [0, 0, 0], [1.05, 1, 0.82]), part(ring(0.098, 0.034), RED, [0, 0.405, -0.005], [1, 0.95, 1], [Math.PI / 2 - 0.12, 0, 0])]));
  const tail = (x: number, len: number, seed: number) => {
    const n = 22;
    const g = new BufferGeometry();
    const p: number[] = [];
    const idx: number[] = [];
    const k: number[] = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      /* it streams back and to the left, where it stands out against the water, and ends in a point */
      const w = (0.05 + 0.045 * Math.sin(f * 2.6)) * (1 - 0.75 * f ** 4);
      const [cx, cy, cz] = [x - (0.12 * f + 0.62 * f * f) * len, 0.41 + 0.05 * f, 0.09 + f * len * 0.72];
      p.push(cx - w * 0.5, cy - w * 0.86, cz, cx + w * 0.5, cy + w * 0.86, cz);
      k.push(f * seed, f * seed);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const order = g.index!.array;
    const out = part(g, RED);
    const c = out.attributes.color;
    for (let i = 0; i < c.count; i++) c.setW(i, k[order[i]]);
    return drawn([out], { ribbon: true, line: false });
  };
  chest.add(tail(0.03, 1.15, 1), tail(-0.05, 0.78, 1.25));
  const head = new Group();
  head.position.set(0, 0.43, 0);
  chest.add(head);
  head.add(
    drawn([
      part(rod(0.05, 0.055, 0.1), SKIN, [0, 0.0, 0.01]), part(ball(0.165, 28), SKIN, [0, 0.165, -0.012], [1, 1.02, 0.98]), ...[-1, 1].map((s) => part(ball(0.038, 12), SKIN, [s * 0.162, 0.15, 0.012], [0.55, 1, 0.85])),
      part(ball(0.172, 26), HAIR, [0, 0.19, 0.026], [1.03, 0.98, 1]), ...Array.from({ length: 11 }, (_, i) => { const a = -1.9 + (i / 10) * 3.8; return part(ball(0.05, 10), HAIR, [Math.sin(a) * 0.145, 0.075 + 0.035 * Math.sin(i * 2.3), 0.028 + Math.cos(a) * 0.125], [0.8, 1.5 + 0.35 * Math.sin(i * 1.7), 0.75], [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.3]); }),
      ...[-0.1, -0.035, 0.03, 0.095].map((x, i) => part(ball(0.05, 10), HAIR, [x, 0.235 - 0.012 * (i % 2), -0.142], [0.9, 1.05, 0.5], [0.25, 0, x * 3])),
    ]),
    /* the face: he turns round now and then */
    drawn([
      ...[-1, 1].map((s) => part(ball(0.02, 10), '#2a1a1e', [s * 0.062, 0.15, -0.166], [0.95, 1.45, 0.35])), ...[-1, 1].map((s) => part(ball(0.0062, 6), '#ffffff', [s * 0.062 + 0.006, 0.161, -0.1735], [1, 1, 0.5], [0, 0, 0], 1)), ...[-1, 1].map((s) => part(ball(0.026, 10), '#f08f78', [s * 0.102, 0.108, -0.143], [1, 0.6, 0.35])),
      part(hose([[-0.028, 0.092, -0.168], [0, 0.08, -0.173], [0.028, 0.092, -0.168]], 0.0045, 8), '#a8433a'), ...[-1, 1].map((s) => part(hose([[s * 0.04, 0.192, -0.166], [s * 0.066, 0.2, -0.163], [s * 0.09, 0.193, -0.152]], 0.0055, 6), HAIR)),
    ], { line: false }),
  );
  const hat = new Group();
  hat.position.set(0, 0.262, 0.012);
  hat.rotation.set(0.1, 0, 0.03);
  hat.add(
    drawn([
      part(turned([[0.415, -0.028], [0.405, -0.014], [0.27, 0.085], [0.13, 0.19], [0.03, 0.262], [0, 0.272]], 40), STRAW), part(turned([[0, 0.24], [0.13, 0.17], [0.27, 0.068], [0.412, -0.03]], 40), '#b98a50'),
      ...[0.09, 0.17, 0.25, 0.33].map((r) => part(ring(r, 0.004, 40), '#c79a58', [0, 0.268 - r * 0.72, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
    ]),
    drawn([part(hose([[-0.17, 0.02, -0.02], [-0.13, -0.16, -0.08], [0, -0.235, -0.1], [0.13, -0.16, -0.08], [0.17, 0.02, -0.02]], 0.008, 20), RED)], { line: false }),
  );
  head.add(hat);

  /* arms: two bones each, the hands hold the paddle */
  const arm = () => {
    const upper = drawn([part(pill(0.05, UPPER - 0.02), SHIRT), part(ball(0.068, 14), SHIRT, [0, 0.02, 0], [1, 1.15, 1]), part(rod(0.062, 0.055, 0.05), SHIRT, [0, UPPER - 0.05, 0])]);
    const fore = drawn([part(pill(0.036, FORE - 0.02), SKIN), part(ball(0.05, 12), SKIN, [0, FORE, 0], [0.9, 1.1, 0.8])]);
    boy.add(upper, fore);
    return { upper, fore };
  };
  const arms = [arm(), arm()];
  const paddle = drawn([part(rod(0.018, 0.02, 1.42, 10), '#c08a50', [0, -0.71, 0]), part(rod(0.06, 0.06, 0.03, 10), '#c08a50', [0, 0, 0], [1.25, 1, 0.6]), part(ball(0.1, 18), '#d9a566', [0, -1.6, 0], [0.95, 2.35, 0.17])]);
  boy.add(paddle);

  /* ---------- rowing ---------- */
  const UP = new Vector3(0, 1, 0);
  const [a, b, c, d, e] = Array.from({ length: 5 }, () => new Vector3());
  const q = new Quaternion();
  const bend = (which: number, shoulder: Vector3, hand: Vector3, side: number) => {
    const { upper, fore } = arms[which];
    c.subVectors(hand, shoulder);
    const far = Math.min(c.length(), UPPER + FORE - 0.004);
    c.normalize();
    const cos = (UPPER * UPPER + far * far - FORE * FORE) / (2 * UPPER * far);
    /* elbows point outwards, down and a little back */
    d.set(side * 0.75, -0.8, 0.45);
    d.addScaledVector(c, -d.dot(c)).normalize();
    e.copy(shoulder).addScaledVector(c, UPPER * cos).addScaledVector(d, UPPER * Math.sqrt(Math.max(0, 1 - cos * cos)));
    upper.position.copy(shoulder);
    upper.quaternion.copy(q.setFromUnitVectors(UP, d.subVectors(e, shoulder).normalize()));
    fore.position.copy(e);
    fore.quaternion.copy(q.setFromUnitVectors(UP, d.subVectors(hand, e).normalize()));
  };
  const S = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const M = (x: number, y: number, t: number) => x + (y - x) * t;
  let phase = 0.62;
  let side = 1;
  let sideNow = 1;
  let strokes = 0;
  let effort = 0;
  let clock = 0;
  let pace = 0.4;
  let heave = 9;
  const tip = new Vector3();
  const state = { wet: false, tip: new Vector3(), splash: 0, look: 0, wave: 0, hat: 0, knock: 0, surge: 0, glance: 0, hold: 0 };
  /** `speed` in units per second; the paddle keeps pace with the boat. */
  const step = (dt: number, speed: number, beat = -1) => {
    clock += dt;
    const go = Math.abs(speed);
    effort += (Math.min(1, go / 1.4) - effort) * Math.min(1, dt * 3.2);
    const before = phase;
    /* one stroke to a bar of the music, two when the boat is fast; when there is music, on its beat */
    pace += ((go < 2.3 ? 0.4 : 0.8) - pace) * Math.min(1, dt * 2);
    let rate = pace;
    if (beat >= 0 && effort > 0.3) { const want = pace > 0.6 ? (beat * 2) % 1 : beat; const off = ((((want - phase) % 1) + 1.5) % 1) - 0.5; rate *= 1 + Math.max(-0.3, Math.min(0.3, off * 1.4)); }
    if (effort > 0.04) phase += dt * Math.sign(speed || 1) * rate * (0.35 + 0.65 * effort);
    else phase += (0.62 - phase) * Math.min(1, dt * 2); /* at rest the paddle lies across the boat */
    if (Math.floor(phase) !== Math.floor(before)) {
      strokes++;
      if (strokes % 3 === 0) side = -side;
      phase -= Math.floor(phase);
    }
    sideNow += (side - sideNow) * Math.min(1, dt * (phase > 0.5 ? 7 : 0.5));
    const sd = sideNow;
    /* 0 to .46 pull through the water, .46 to .58 lift, .58 to .94 swing forward, .94 to 1 dip */
    const p = ((phase % 1) + 1) % 1;
    const pull = S(p / 0.46);
    const swing = S((p - 0.56) / 0.38);
    const lift = p < 0.46 ? 0 : p < 0.94 ? Math.sin(((p - 0.46) / 0.48) * Math.PI) : 0;
    const w = effort;
    const z = p < 0.5 ? M(-1.02, 0.5, pull) : M(0.5, -1.02, swing);
    tip.set(sd * M(0.2, M(1.13, 1.22, lift), w), M(0.34, M(-0.46, 0.14, Math.min(1, lift * 1.5)), w), M(-1.12, z, w));
    a.set(sd * M(-0.3, M(0.1, 0.16, pull), w), M(0.42, M(0.79, 0.74, pull), w), M(-0.22, M(-0.4, -0.2, p < 0.5 ? pull : 1 - swing), w));
    if (w < 0.98) { const r = (1 - w) * (1 - w); a.lerp(new Vector3(-0.5 * sd, 0.31, -0.22), r); tip.lerp(new Vector3(1.05 * sd, 0.33, -0.36), r); }
    paddle.position.copy(a);
    b.subVectors(a, tip).normalize();
    paddle.quaternion.setFromUnitVectors(UP, b);
    /* he turns round and waves */
    state.wave = Math.max(0, state.wave - dt);
    state.hat = Math.max(0, state.hat - dt);
    state.knock = Math.max(0, state.knock - dt);
    const hello = S(state.wave / 0.35) * S((2.3 - state.wave) / 0.3);
    state.look += ((hello > 0.02 ? 1 : 0) - state.look) * Math.min(1, dt * 7);
    state.surge = 0.12 * w * Math.sin(p * 6.28 - 1.9);
    const twist = (p < 0.5 ? M(0.3, -0.3, pull) : M(-0.3, 0.3, swing)) * w * sd - state.look * 0.75;
    chest.rotation.set(M(-0.03, p < 0.5 ? M(-0.3, 0.05, pull) : M(0.05, -0.3, swing), w) + Math.sin(clock * 1.7) * 0.012, twist, -sd * 0.09 * w * (1 - lift));
    head.rotation.set(-chest.rotation.x * 0.7 + 0.02 * Math.sin(clock * 0.9), -twist * 0.8 * (1 - state.look) - state.look * 1.45 - state.glance * (1 - state.look) * (0.5 + 0.06 * Math.sin(clock * 0.7)) + 0.1 * Math.sin(clock * 0.43) * (1 - w), -chest.rotation.z * 0.7);
    state.hold = Math.max(0, state.hold - dt);
    const hop = Math.max(state.hat > 0 ? Math.sin((1 - state.hat / 1.1) * Math.PI) : 0, state.hold > 0 ? 0.13 * S((1.5 - state.hold) / 0.25) * S(state.hold / 0.4) : 0);
    hat.position.set(0.05 * hop, 0.262 + 0.62 * hop, 0.012 + 0.22 * hop);
    hat.rotation.set(hop * 0.7 + 0.1 + Math.sin(clock * 2.3) * 0.012 + w * 0.02 * Math.sin(p * 6.28), hop * 5.2, 0.03 + Math.sin(clock * 1.9) * 0.012);
    chest.updateMatrix();
    const shoulder = (s: number, out: Vector3) => out.set(s * 0.168, 0.335, -0.01).applyMatrix4(chest.matrix);
    /* the outer hand low on the shaft, the inner hand on the grip */
    const low = b.clone().multiplyScalar(-0.5).add(a);
    const top = a.clone().addScaledVector(b, -0.02);
    const right = sd > 0 ? low : top;
    const left = sd > 0 ? top : low;
    const [sr, sl] = [shoulder(1, new Vector3()), shoulder(-1, new Vector3())];
    const reach = (s: Vector3, h: Vector3) => { const v = h.clone().sub(s); const l = v.length(); return l > UPPER + FORE ? s.clone().addScaledVector(v, (UPPER + FORE - 0.002) / l) : h; };
    /* the free hand: waves, or reaches for the hat */
    const free = (s: number, from: Vector3, hold: Vector3) => {
      if (hello > 0.01) hold.lerp(d.set(from.x + s * 0.2 + Math.sin(clock * 11) * 0.09, from.y + 0.37, from.z + 0.1), hello);
      if (hop > 0.01) hold.lerp(d.set(from.x - s * 0.02, from.y + 0.4, from.z + 0.02), Math.min(1, hop * 7.5));
      return hold;
    };
    const spare = sd > 0 ? 0 : 1;
    bend(0, sr, reach(sr, spare === 0 ? free(1, sr, right) : right), 1);
    bend(1, sl, reach(sl, spare === 1 ? free(-1, sl, left) : left), -1);

    /* the boat answers: it leans into the stroke, lifts its nose and swings a little */
    const swell = Math.sin(clock * 1.1) * 0.016 + Math.sin(clock * 0.63 + 1) * 0.013;
    /* the wave of a stone that comes up */
    heave += dt;
    const wave = heave < 4 ? Math.sin(heave * 3.4) * Math.exp(-heave * 0.95) : 0;
    body.position.y = swell + wave * 0.12 - 0.012 * w * Math.sin(p * 6.28);
    body.rotation.set(Math.sin(clock * 0.8) * 0.009 + 0.014 * w * Math.sin(p * 6.28 + 0.6), -sd * 0.02 * w * Math.sin(p * 6.28), Math.sin(clock * 0.95) * 0.014 + Math.sin(state.knock * 25) * state.knock * 0.09 + wave * 0.075 - sd * 0.022 * w * (p < 0.5 ? 1 : 0.2));
    lamp.rotation.set(Math.sin(clock * 1.3) * 0.08 + 0.1 * w * Math.sin(p * 6.28), 0, Math.sin(clock * 1.05 + 1) * 0.1);
    group.updateMatrixWorld(true);
    paddle.localToWorld(state.tip.set(0, -1.62, 0));
    const wet = state.tip.y < 0.02 && w > 0.2;
    state.splash = wet !== state.wet ? 1 : 0;
    state.wet = wet;
    lampBody.getWorldPosition(c);
    air.uLight.value[0].set(c.x, c.y, c.z, 1 + Math.sin(clock * 11) * 0.03 + Math.sin(clock * 5.3) * 0.04);
    group.localToWorld(c.set(-0.1, 0.3, 0.95));
    air.uLight.value[1].set(c.x, c.y, c.z, 0.55);
  };
  return {
    group, head, state, step, hat,
    set: (p: number, e: number) => ((phase = p), (effort = e)),
    wave: () => (state.wave = 2.3),
    lift: () => (state.hat = 1.1),
    knock: () => (state.knock = 0.5),
    /** the water lifts the boat; he keeps a hand on his hat, the first time it flies off */
    rock(first: boolean) {
      heave = 0;
      if (first) state.hat = 1.1;
      else state.hold = 1.5;
    },
  };
};
