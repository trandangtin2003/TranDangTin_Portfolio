import { BufferAttribute, BufferGeometry, Color, Group, Matrix4, Quaternion, Vector2, Vector3 } from 'three';
import { ball, drawn, hose, part, pill, ring, rod, turned, type V3 } from './cel';
import { air } from './light';
import { mood, piece, type Forms } from './rower';
import { boatWood, HALF, keel, lid, rimY, straw, width } from './timber';

/* The boat looks along -z. The rower sits on the middle bench; his shape comes from rower.bin. */

/** a plain hull for the boats far away */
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

export const lantern = (color = '#ffb45c', size = 1) => {
  const g = drawn([
    part(turned([[0.0, -0.15], [0.07, -0.145], [0.135, -0.08], [0.155, 0], [0.135, 0.08], [0.07, 0.145], [0, 0.15]], 18), color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0.92),
    ...[-0.075, 0, 0.075].map((y) => part(ring(0.157 - Math.abs(y) * 0.24, 0.004, 22), '#b5522f', [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0], 0.3)),
    part(rod(0.075, 0.075, 0.03), '#7a3b2a', [0, 0.155, 0]), part(rod(0.075, 0.075, 0.03), '#7a3b2a', [0, -0.155, 0]), part(rod(0.008, 0.008, 0.16, 6), '#c4392f', [0, -0.24, 0]), part(ball(0.022, 8), '#c4392f', [0, -0.33, 0]),
  ]);
  g.scale.setScalar(size);
  return g;
};

/* ---------- small things that he takes along ---------- */

/** a lotus: rings of cupped petals, pale at the heart and pink at the tips */
const lotus = (size = 1, bud = 0) => {
  const p: number[] = [], c: number[] = [];
  const [pale, pink] = [new Color('#fdeee9').convertLinearToSRGB(), new Color('#ea6f98').convertLinearToSRGB()];
  const n: number[] = [];
  const petal = (turn: number, lean: number, long: number, wide: number, out: number, curl = 0.9) => {
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const at = (t: number, v: number): Vector3 => {
      /* a spoon with a small point: it rises, bends inwards at the tip and holds water */
      const w = wide * Math.min(1, (t * 2.1 + 0.12) ** 0.7) * Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.3) ** 0.62;
      const a = lean + curl * (t - 0.35);
      const deep = wide * 0.42 * v * v * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t + 0.12)));
      const [x, y, z] = [out + long * t * Math.cos(a) - deep * Math.sin(a), long * t * Math.sin(a) + deep * Math.cos(a), v * w];
      return new Vector3(x * ct - z * st, y, x * st + z * ct).multiplyScalar(size);
    };
    const [I, J] = [8, 6];
    const norm = (t: number, v: number) => { const e = 0.02; const q = at(Math.min(1, t + e), v).sub(at(Math.max(0, t - e), v)).cross(at(Math.min(t, 0.97), v + e).sub(at(Math.min(t, 0.97), v - e))).normalize(); return q; };
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
      const k = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => [x / I, (y / J) * 2 - 1] as const);
      const [q, m] = [k.map(([t, v]) => at(t, v)), k.map(([t, v]) => norm(t, v))];
      const tint = k.map(([t, v]) => Math.min(1, Math.max(0, (t - 0.25) / 0.75) ** 1.3 * 1.05 + 0.12 * Math.abs(v)));
      for (const [list, s1] of [[[0, 1, 2, 0, 2, 3], -1], [[2, 1, 0, 3, 2, 0], 1]] as const) for (const h of list) { p.push(...q[h].toArray()); n.push(m[h].x * s1, m[h].y * s1, m[h].z * s1); const f = pale.clone().lerp(pink, tint[h]); c.push(f.r, f.g, f.b, 0.10); }
    }
  };
  if (bud) for (let i = 0; i < 6; i++) petal((i / 6) * 6.283 + (i % 2) * 0.2, 1.05, 0.13, 0.040, 0.004, 1.1);
  else {
    for (let i = 0; i < 8; i++) petal((i / 8) * 6.283, 0.30, 0.125, 0.042, 0.018, 0.8);
    for (let i = 0; i < 8; i++) petal((i / 8) * 6.283 + 0.39, 0.72, 0.118, 0.040, 0.014, 0.9);
    for (let i = 0; i < 6; i++) petal((i / 6) * 6.283 + 0.1, 1.05, 0.100, 0.034, 0.010, 1.0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(c), 4));
  return g;
};
const leaf = (r: number, color: string, at: V3, tilt: V3) => part(turned([[0, 0.012], [r * 0.3, 0], [r * 0.75, 0.018], [r, 0.05], [r * 0.985, 0.044], [r * 0.7, 0.008], [0, -0.006]], 26), color, at, [1, 1, 1], tilt);
/** a small game controller lies on the front bench */
const pad = () => {
  const [dark, light] = ['#34324a', '#4b4a68'];
  const g = drawn([
    part(ball(0.05, 20), dark, [0, 0, 0], [1.75, 0.42, 0.86]), ...[-1, 1].map((s) => part(pill(0.026, 0.055), dark, [s * 0.066, -0.002, 0.012], [1, 1, 0.8], [1.42, 0, s * 0.32])),
    ...[[-0.03, 0.018], [0.03, 0.018]].map(([x, z]) => part(rod(0.013, 0.011, 0.014, 14), light, [x, 0.024, z])),
    ...([[0.062, -0.026, '#f2c14b'], [0.062, 0.002, '#6fcf7d'], [0.048, -0.012, '#5aa9e6'], [0.076, -0.012, '#ef6a5b']] as const).map(([x, z, c]) => part(ball(0.0072, 8), c, [x, 0.0195, z], [1, 0.8, 1], [0, 0, 0], 0.35)),
    part(rod(0.004, 0.004, 0.026, 6), light, [-0.062, 0.02, -0.012], [1, 1, 1], [Math.PI / 2, 0, 0]), part(rod(0.004, 0.004, 0.026, 6), light, [-0.062, 0.02, -0.012], [1, 1, 1], [0, 0, Math.PI / 2]),
  ]);
  g.scale.setScalar(1.35);
  return g;
};

/* ---------- the rower ---------- */

const SKIN = ['#ffe9dc', '#f2bcae'] as const;
const SHIRT = ['#f3f6ff', '#b9c0e6'] as const;
const CLOTH = ['#e2402f', '#a3263a'] as const;
const RED = '#d9382c';
const UPPER = 0.245;
const FORE = 0.235;
const WRIST = 0.052; /* from the wrist to the shaft in a closed hand */

const S = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const M = (x: number, y: number, t: number) => x + (y - x) * t;

export const createBoat = (F: Forms) => {
  const group = new Group();
  const body = new Group();
  group.add(body);
  body.add(lid(), boatWood());
  const bow = rimY(-1.58) + 0.04;
  body.add(
    drawn([
      /* a coil of rope and a lotus on the bow, a basket with paper lanterns behind him */
      ...[[0.1, 0], [0.098, 0.034], [0.066, 0.05]].map(([r, y], i) => part(ring(r, 0.019), ['#d3b680', '#c9ab74', '#dabf8b'][i], [0.13, bow + y, -1.56], [1, 1, 1.15], [Math.PI / 2, 0, i])), part(hose([[0.2, bow, -1.5], [0.16, bow + 0.01, -1.72], [0.05, bow + 0.03, -1.86], [0.0, bow + 0.05, -1.95]], 0.014, 20), '#d3b680'),
      leaf(0.13, '#3f7d5c', [-0.13, bow - 0.004, -1.52], [0.06, 0, 0.05]), leaf(0.085, '#58936a', [-0.03, bow + 0.004, -1.67], [0.1, 1, -0.04]),
      part(turned([[0.0, 0], [0.17, 0], [0.22, 0.12], [0.23, 0.2], [0.215, 0.2], [0.2, 0.1], [0, 0.06]], 24), '#c89252', [-0.12, -0.02, 0.95]), ...[0.04, 0.085, 0.13, 0.175].map((y) => part(ring(0.188 + y * 0.24, 0.007, 26), '#a8743c', [-0.12, y - 0.02, 0.95], [1, 1, 1], [Math.PI / 2, 0, 0])),
    ]),
  );
  const flowers = drawn([lotus(1.05).translate(-0.15, bow + 0.012, -1.53), lotus(0.95, 1).rotateZ(-0.5).translate(-0.045, bow + 0.03, -1.65)], { line: false });
  body.add(flowers);
  const game = pad();
  game.position.set(-0.17, 0.215, -0.93);
  game.rotation.set(0.06, 0.35, 0.02);
  body.add(game);
  for (const [x, y, z, c, s] of [[-0.21, 0.22, 0.91, '#ff9a4a', 0.62], [-0.03, 0.2, 1.0, '#ffd06a', 0.55], [-0.15, 0.25, 1.07, '#ff7d5a', 0.5]] as const) {
    const l = lantern(c, s);
    l.position.set(x, y, z);
    l.rotation.set(0.4 + x, 0, 0.5 - z * 0.3);
    body.add(l);
  }
  /* the lamp hangs from a bent bamboo at the bow */
  const cane: V3[] = [[0.17, 0.3, -1.36], [0.2, 0.9, -1.45], [0.32, 1.42, -1.6], [0.5, 1.6, -1.72], [0.66, 1.5, -1.78]];
  body.add(drawn([part(hose(cane, 0.02, 34), '#a9a04e'), ...[[0.183, 0.6, -1.4], [0.215, 1.0, -1.475], [0.3, 1.36, -1.585]].map((p) => part(ball(0.026, 10), '#8f8a3e', p as V3, [1, 0.6, 1]))]));
  const lamp = new Group();
  const lampBody = lantern('#ffb14e', 1.25);
  lampBody.position.y = -0.3;
  lamp.add(lampBody, drawn([part(rod(0.006, 0.006, 0.14, 5), '#5d3220', [0, -0.06, 0])], { line: false }));
  lamp.position.set(0.66, 1.5, -1.78);
  body.add(lamp);

  const boy = new Group();
  boy.position.set(0, 0.165, 0.3);
  body.add(boy);
  boy.add(piece(F.trousers, 'cloth', '#4a6fa5', '#2f477c'), piece(F.feet, 'skin', ...SKIN));
  const chest = new Group();
  chest.position.set(0, 0.14, 0.01);
  boy.add(chest);
  chest.add(piece(F.shirt, 'shirt', ...SHIRT), piece(F.scarf, 'cloth', ...CLOTH));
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
      const [cx, cy, cz] = [x - (0.12 * f + 0.62 * f * f) * len, 0.395 + 0.05 * f, 0.1 + f * len * 0.72];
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
  const tails = new Group();
  tails.add(tail(0.03, 1.15, 1), tail(-0.05, 0.78, 1.25));
  chest.add(tails);
  const head = new Group();
  head.position.set(0, 0.425, 0);
  head.scale.setScalar(0.87); /* smaller than he was sculpted: the proportions of a grown man */
  chest.add(head);
  head.add(piece(F.head, 'face', ...SKIN), piece(F.hair, 'hair', '#26212d', '#15121c', '#70729a', '#0e0a14'), drawn([-1, 1].map((s) => part(ball(0.0034, 8), '#e8ecf6', [s * 0.1055, 0.1195, -0.002], [1, 1, 1], [0, 0, 0], 0.5)), { line: false }));
  /* the hat hangs on his back while he says hello, and sits on his head when he rows */
  const hat = new Group();
  /* as in real life: a little wider than his shoulder is long, 44 cm across and 19 cm high */
  hat.add(straw(0.220, 0.192));
  chest.add(hat);

  /* arms: two bones each; a hand is closed round the shaft or open */
  const arm = (s: number) => {
    const upper = piece(F.sleeve, 'sleeve', ...SHIRT), fore = piece(F.forearm, 'skin', ...SKIN), fist = piece(F.fist, 'skin', ...SKIN), palm = piece(F.palm, 'skin', ...SKIN);
    for (const p of [upper, fore, fist, palm]) { p.scale.x = -s; boy.add(p); }
    return { s, upper, fore, fist, palm };
  };
  const arms = [arm(1), arm(-1)];
  const paddle = drawn([part(rod(0.017, 0.019, 1.42, 12), '#c48d53', [0, -0.71, 0]), part(rod(0.016, 0.016, 0.15, 12), '#b37a44', [0, 0.008, 0], [1, 1, 1], [0, 0, Math.PI / 2]), part(ball(0.1, 22), '#d9a566', [0, -1.6, 0], [0.95, 2.35, 0.17]), part(ball(0.1, 16), RED, [0, -1.745, 0], [0.83, 0.98, 0.172]), part(rod(0.0195, 0.0195, 0.05, 12), RED, [0, -1.36, 0]), part(rod(0.0195, 0.0195, 0.02, 12), '#f3e4c2', [0, -1.31, 0])]);
  boy.add(paddle);

  /* ---------- how a hand reaches a place ---------- */
  const UP = new Vector3(0, 1, 0);
  const T = Array.from({ length: 12 }, () => new Vector3());
  const basis = new Matrix4();
  const elbow = (from: Vector3, to: Vector3, pole: Vector3, out: Vector3) => {
    const c = T[0].subVectors(to, from);
    const far = Math.min(c.length(), UPPER + FORE - 0.004);
    c.normalize();
    const cos = (UPPER * UPPER + far * far - FORE * FORE) / (2 * UPPER * far);
    const d = T[1].copy(pole).addScaledVector(c, -pole.dot(c)).normalize();
    return out.copy(from).addScaledVector(c, UPPER * cos).addScaledVector(d, UPPER * Math.sqrt(Math.max(0, 1 - cos * cos)));
  };
  const turnTo = (o: Group, y: Vector3, z: Vector3) => { const Z = T[2].copy(z).addScaledVector(y, -z.dot(y)).normalize(); const X = T[3].crossVectors(y, Z); o.quaternion.setFromRotationMatrix(basis.makeBasis(X, y, Z)); };
  type Hold = { at: Vector3; along: Vector3 };
  const pole = new Vector3(), e1 = new Vector3(), wrist = new Vector3(), hand = new Vector3(), way = new Vector3();
  /** `open` runs from 0 (closed round the shaft) to 1 (an open hand at `free`, that points along `up`) */
  const bend = (i: number, shoulder: Vector3, hold: Hold, open: number, free: Vector3, up: Vector3, face: Vector3) => {
    const { s, upper, fore, fist, palm } = arms[i];
    pole.set(s * M(0.75, 1, open), M(-0.8, -0.62, open), M(0.45, 0.05, open));
    /* a closed hand stands across the shaft */
    elbow(shoulder, hold.at, pole, e1);
    way.subVectors(hold.at, e1).normalize();
    way.addScaledVector(hold.along, -way.dot(hold.along)).normalize();
    wrist.copy(hold.at).addScaledVector(way, -WRIST).lerp(free, open);
    const v = T[4].subVectors(wrist, shoulder);
    if (v.length() > UPPER + FORE - 0.004) wrist.copy(shoulder).addScaledVector(v.normalize(), UPPER + FORE - 0.004);
    elbow(shoulder, wrist, pole, e1);
    upper.position.copy(shoulder);
    turnTo(upper, T[5].subVectors(e1, shoulder).normalize(), T[6].set(0, 0, 1));
    fore.position.copy(e1);
    turnTo(fore, T[5].subVectors(wrist, e1).normalize(), T[6].set(0, 0, 1));
    const isOpen = open > 0.42;
    palm.visible = isOpen;
    fist.visible = !isOpen;
    if (isOpen) { palm.position.copy(wrist); turnTo(palm, hand.copy(up).normalize(), T[6].copy(face).negate()); }
    else { fist.position.copy(wrist).addScaledVector(way, WRIST); const X = T[7].copy(hold.along).multiplyScalar(-s); fist.quaternion.setFromRotationMatrix(basis.makeBasis(X, way, T[8].crossVectors(X, way))); }
  };

  /* ---------- rowing ---------- */
  const [a, b, c, d] = Array.from({ length: 4 }, () => new Vector3());
  let phase = 0.62;
  let side = 1;
  let sideNow = 1;
  let strokes = 0;
  let effort = 0;
  let clock = 0;
  let pace = 0.4;
  let heave = 9;
  const tip = new Vector3();
  const state = { wet: false, tip: new Vector3(), splash: 0, look: 0, wave: 0, hat: 0, knock: 0, surge: 0, glance: 0, hold: 0, /** he looks at the visitor and says hello */ greet: 0, /** where the visitor stands, and where the pointer is, seen from his face */ eye: new Vector3(0, 1.6, -8), gaze: new Vector2() };
  let hi = 0; /* how much he is turned to the visitor */
  let worn = 1; /* where the hat is: 0 on his back, 1 on his head */
  let since = 0; /* how long he has been saying hello */
  let blink = 1.6;
  const gaze = new Vector2();
  const [onBack, onHead] = [new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1.80), new Quaternion()];
  const shoulders = [new Vector3(), new Vector3()];
  const free = new Vector3(), up = new Vector3(), face = new Vector3(), brim = new Vector3();
  const [low, top, along]: Vector3[] = [new Vector3(), new Vector3(), new Vector3()];
  /** `speed` in units per second; the paddle keeps pace with the boat. */
  const step = (dt: number, speed: number, beat = -1) => {
    clock += dt;
    const go = Math.abs(speed);
    /* first the hat, then the paddle */
    effort += (Math.min(1, go / 1.4) * S((worn - 0.5) / 0.4) - effort) * Math.min(1, dt * 3.2);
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
    /* whoever says hello has his right hand free */
    if (state.greet && effort < 0.05) side = 1;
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
    if (w < 0.98) { const r = (1 - w) * (1 - w); a.lerp(d.set(-0.44 * sd, 0.30, -0.25), r); tip.lerp(d.set(1.12 * sd, 0.33, -0.33), r); }
    paddle.position.copy(a);
    b.subVectors(a, tip).normalize();
    paddle.quaternion.setFromUnitVectors(UP, b);
    paddle.rotateY(M(1.15, 0.25, w)); /* at rest the blade lies almost flat */

    /* he says hello to whoever stands in front of the boat, or turns round and waves */
    hi += ((state.greet ? 1 : 0) - hi) * Math.min(1, dt * (state.greet ? 3 : 4.5));
    since = state.greet ? since + dt : 0;
    state.wave = Math.max(0, state.wave - dt);
    state.hat = Math.max(0, state.hat - dt);
    state.knock = Math.max(0, state.knock - dt);
    const round = (since - 0.35) % 5.6;
    const again = state.greet && since > 0.35 ? S(round / 0.4) * S((3.7 - round) / 0.45) * hi : 0;
    const called = S(state.wave / 0.35) * S((2.3 - state.wave) / 0.3);
    const hello = Math.max(again, called);
    state.look += ((called > 0.02 && hi < 0.5 ? 1 : 0) - state.look) * Math.min(1, dt * 7);
    state.surge = 0.12 * w * Math.sin(p * 6.28 - 1.9);
    /* where the visitor is, seen from the bench */
    boy.worldToLocal(c.copy(state.eye));
    const toward = Math.max(-1.1, Math.min(1.1, Math.atan2(-c.x, -c.z)));
    const rise = Math.atan2(c.y - 0.71, Math.hypot(c.x, c.z));
    const twist = (p < 0.5 ? M(0.3, -0.3, pull) : M(-0.3, 0.3, swing)) * w * sd - state.look * 0.75 + hi * toward * 0.4 - hello * hi * 0.05;
    const laugh = Math.sin(clock * 9.2) * 0.006 * hello * hi;
    chest.rotation.set(M(-0.03, p < 0.5 ? M(-0.3, 0.05, pull) : M(0.05, -0.3, swing), w) + Math.sin(clock * 1.7) * 0.012 + hi * 0.03 + laugh, twist, -sd * 0.09 * w * (1 - lift) + hi * hello * (0.045 + 0.012 * Math.sin(clock * 9)));
    chest.position.y = 0.14 + Math.sin(clock * 1.7) * 0.0025 + laugh * 0.5;
    const yaw = -twist * 0.8 * (1 - state.look) - state.look * 1.45 - state.glance * (1 - state.look) * (0.5 + 0.06 * Math.sin(clock * 0.7)) + 0.1 * Math.sin(clock * 0.43) * (1 - w);
    gaze.lerp(state.gaze, Math.min(1, dt * 5));
    head.rotation.set(M(-chest.rotation.x * 0.7 + 0.02 * Math.sin(clock * 0.9), rise - chest.rotation.x + gaze.y * 0.1 + laugh * 2, hi), M(yaw, toward - twist + gaze.x * 0.16 + 0.03 * Math.sin(clock * 0.6), hi), M(-chest.rotation.z * 0.7, -0.05 - 0.05 * hello + 0.02 * Math.sin(clock * 1.3), hi));
    /* his face */
    blink -= dt;
    if (blink < 0) blink = Math.random() < 0.16 ? 0.24 : 2.2 + Math.random() * 3.2;
    mood.uBlink.value = blink < 0.15 ? Math.sin((blink / 0.15) * Math.PI) : 0;
    const near = Math.max(hi, state.look);
    mood.uJoy.value += (M(0.55, 1, near) - mood.uJoy.value) * Math.min(1, dt * 6);
    mood.uOpen.value += (near * M(0.80 + 0.08 * Math.sin(clock * 1.9), 0.94 + 0.06 * Math.sin(clock * 9.2), hello) - mood.uOpen.value) * Math.min(1, dt * 9);
    mood.uLook.value.set(M(0, gaze.x * 0.8, hi), M(0, gaze.y * 0.7, hi));

    /* the hat */
    state.hold = Math.max(0, state.hold - dt);
    worn = Math.max(0, Math.min(1, worn + (state.greet ? -dt / 0.8 : hi < 0.72 ? dt / 1.05 : 0)));
    const wear = S(worn);
    const hop = Math.max(state.hat > 0 ? Math.sin((1 - state.hat / 1.1) * Math.PI) : 0, state.hold > 0 ? 0.13 * S((1.5 - state.hold) / 0.25) * S(state.hold / 0.4) : 0) * wear;
    head.updateMatrix();
    onHead.setFromAxisAngle(d.set(1, 0, 0), 0.1 + hop * 0.7 + Math.sin(clock * 2.3) * 0.012 + w * 0.02 * Math.sin(p * 6.28)).premultiply(head.quaternion);
    if (hop > 0) onHead.multiply(new Quaternion().setFromAxisAngle(UP, hop * 5.2));
    c.set(0.05 * hop, 0.207 + 0.62 * hop, 0.012 + 0.22 * hop).applyMatrix4(head.matrix);
    /* from his back it swings over his head */
    d.set(0, 0.385, 0.165);
    const q1 = (1 - wear) * (1 - wear), q2 = 2 * wear * (1 - wear), q3 = wear * wear;
    hat.position.set(d.x * q1 + 0.05 * q2 + c.x * q3, d.y * q1 + 1.18 * q2 + c.y * q3, d.z * q1 + 0.26 * q2 + c.z * q3);
    hat.quaternion.slerpQuaternions(onBack, onHead, wear);
    tails.scale.setScalar(0.001 + 0.999 * S((worn - 0.45) / 0.5));
    tails.position.set(0, 0.395 * (1 - tails.scale.x), 0.1 * (1 - tails.scale.x));
    chest.updateMatrix();
    shoulders.forEach((v, i) => v.set((i ? -1 : 1) * 0.170, 0.334 + 0.018 * hello * (i === (sd > 0 ? 0 : 1) ? 1 : 0), -0.006).applyMatrix4(chest.matrix));

    /* the outer hand low on the shaft, the inner hand on the grip */
    low.copy(a).addScaledVector(b, -M(0.36, 0.5, w));
    top.copy(a).addScaledVector(b, -0.055);
    const spare = sd > 0 ? 0 : 1;
    const s = spare ? -1 : 1;
    const from = shoulders[spare];
    /* the free hand: waves beside his face, or takes the hat by the brim */
    const beat1 = Math.sin(clock * 9);
    free.set(from.x + s * (0.16 + 0.02 * hi) + beat1 * 0.062, from.y + 0.215 - Math.abs(beat1) * 0.012, from.z - M(-0.1, 0.09, hi));
    up.set(s * 0.10 + Math.sin(clock * 9 - 0.55) * 0.36, 1, -0.06);
    boy.worldToLocal(face.copy(state.eye)).sub(free).normalize();
    let open = hello;
    const take = Math.max(S(hop * 7.5), state.greet ? 0 : S(worn / 0.12) * S((1 - worn) / 0.1));
    if (take > 0.01) {
      brim.set(s * 0.165, -0.022, -0.095).applyQuaternion(hat.quaternion).add(hat.position).applyMatrix4(chest.matrix);
      free.lerp(brim, take);
      up.lerp(d.set(-s * 0.35, 0.9, 0.1), take);
      face.lerp(d.set(-s * 0.4, 0.2, -1), take).normalize();
      open = Math.max(open, take);
    }
    for (const i of [0, 1]) { along.copy(b); bend(i, shoulders[i], { at: (i === 0) === sd > 0 ? low : top, along }, i === spare ? open : 0, free, up, face); }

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
  const inks: { visible: boolean }[] = [];
  group.traverse((x) => { if (x.name === 'line') inks.push(x); });
  return {
    group, head, state, step, hat,
    /** the drawn lines; the mirror in the water does without */
    lines: (on: boolean) => inks.forEach((x) => (x.visible = on)),
    /** at once, without the way there */
    ready: (greet: boolean) => { state.greet = hi = greet ? 1 : 0; worn = greet ? 0 : 1; since = clock = greet ? 1.2 : clock; if (greet) blink = 1.9; },
    set: (p: number, e: number) => ((phase = p), (effort = e)),
    wave: () => { if (state.greet) since = 0.35; else state.wave = 2.3; },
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
