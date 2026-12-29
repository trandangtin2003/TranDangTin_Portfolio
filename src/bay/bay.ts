import { ClampToEdgeWrapping, Color, Group, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, NoColorSpace, PerspectiveCamera, Raycaster, RepeatWrapping, Scene, Texture, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from 'three';
import { createBeam } from './beam';
import { createBoat } from './boat';
import { createKoi } from './koi';
import { createLife } from './life';
import { air, setEvening } from './light';
import { readForms } from './rower';
import { createSky } from './sky';
import { createSlab, day, type Carving } from './slab';
import { createTowers, readTowers, shoreMap } from './towers';
import { createWater } from './water';
import { at, heading, REACH, rocks, STOPS } from './way';

export { REACH, STOPS } from './way';
export type { Carving } from './slab';

const picture = async (src: string, o: { repeat?: boolean; both?: boolean; mips?: boolean; clear?: boolean } = {}) => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = src;
  await image.decode();
  const t = new Texture(image);
  t.colorSpace = NoColorSpace;
  t.wrapS = o.repeat || o.both ? RepeatWrapping : ClampToEdgeWrapping;
  t.wrapT = o.both ? RepeatWrapping : ClampToEdgeWrapping;
  t.minFilter = o.mips ? LinearMipmapLinearFilter : LinearFilter;
  t.generateMipmaps = !!o.mips;
  t.premultiplyAlpha = !!o.clear;
  if (o.clear) t.anisotropy = 12; /* the koi lie flat, and the eye is low */
  t.needsUpdate = true;
  return t;
};
const S = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type Touched = 'slab' | 'boy' | 'hat' | 'boat' | 'lantern' | 'firefly' | 'bird' | 'fish' | 'junk' | 'sky' | 'moon' | 'cliff' | 'water';
export type BayOptions = {
  still?: boolean;
  base?: string;
  carvings: Carving[];
  /** something was touched; `far` runs from 0 (near) to 1 (far away) */
  onTouch?: (what: Touched, far: number, i: number) => void;
  onStop?: (i: number) => void;
  onStroke?: (kind: 'catch' | 'exit', power: number) => void;
  onRise?: (i: number) => void;
  /** how far the bar of the music has gone, or -1 */
  beat?: () => number;
  /** the graphics chip was taken away, and given back */
  onLost?: () => void;
  onBack?: () => void;
};
export type Bay = Awaited<ReturnType<typeof createBay>>;

export async function createBay(host: HTMLElement, o: BayOptions) {
  const base = o.base ?? '/bay/';
  const [clouds, towers, strokes, leaves, scales, shape, rower] = await Promise.all([
    picture(`${base}clouds.webp`, { repeat: true }),
    picture(`${base}towers.webp`, { repeat: true, mips: true }),
    picture(`${base}strokes.webp`, { both: true, mips: true }),
    picture(`${base}leaves.webp`, { both: true, mips: true }),
    picture('/media/koi.webp', { mips: true, clear: true }),
    fetch(`${base}towers.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}rower.bin`).then((r) => r.arrayBuffer()),
  ]);
  air.uStroke.value = strokes;
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: o.still });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(new Color(0));
  renderer.info.autoReset = false;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  canvas.addEventListener('webglcontextlost', () => o.onLost?.());
  canvas.addEventListener('webglcontextrestored', () => o.onBack?.());

  const data = readTowers(shape);
  const list = rocks();
  const scene = new Scene();
  /** everything that is mirrored in the water */
  const world = new Group();
  const rockery = createTowers(list, data, towers, leaves);
  const drift = { value: 0.854 };
  const meteor = { value: new Vector4(0, 0, 9, 0) };
  world.add(createSky(clouds, drift, meteor), rockery.group);
  const craft = createBoat(readForms(rower));
  craft.group.scale.setScalar(1.3);
  world.add(craft.group);
  scene.add(world);
  const mirror = new WebGLRenderTarget(4, 4, { samples: 0 });
  mirror.texture.colorSpace = NoColorSpace;
  const whirls = STOPS.map(() => new Vector4(0, 0, 0, 0));
  const water = createWater(mirror.texture, shoreMap(list, data));
  scene.add(water.mesh);
  const life = createLife(whirls, water.ring, o.still);
  world.add(life.world);
  scene.add(life.above);
  const koi = createKoi(scales, water.sea, water.ring, matchMedia('(pointer: coarse)').matches ? 48 : 84);
  life.above.add(koi.mesh);
  const beam = createBeam();
  world.add(beam.mesh);
  const slabs = STOPS.map((_, i) => createSlab(i + 1));
  slabs.forEach((s, i) => {
    s.write(o.carvings[i]);
    world.add(s.group);
  });

  const camera = new PerspectiveCamera(40, 1, 0.3, 1400);
  const size = { w: 0, h: 0, ratio: 1, wide: true, mirror: 0.42 };
  const boat = { s: 0, p: new Vector3(), dir: new Vector3(0, 0, -1), speed: 0 };
  const settle = () => {
    /* the stones stand to the right of the boat, on narrow screens right ahead of it */
    STOPS.forEach((stop, i) => {
      const p = at(stop.s, new Vector3());
      const d = heading(stop.s, new Vector3());
      const [ahead, side] = size.wide ? [3.6, 6.2] : [9.5, 1.1];
      slabs[i].raise = size.wide ? 0 : 0.95;
      const g = slabs[i].group;
      g.position.set(p.x + d.x * ahead - d.z * side, 0, p.z + d.z * ahead + d.x * side);
      const back = size.wide ? -11 : -12;
      const right = size.wide ? 2.7 : 0.5;
      const [ex, ez] = [p.x + d.x * back - d.z * right, p.z + d.z * back + d.x * right];
      g.rotation.y = Math.atan2(ex - g.position.x, ez - g.position.z);
      whirls[i].x = g.position.x;
      whirls[i].y = g.position.z;
    });
  };
  const resize = (ratio = size.ratio) => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    Object.assign(size, { w, h, ratio, wide: w > h * 1.05 });
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    air.uRes.value.set(Math.round(w * ratio), Math.round(h * ratio));
    const part = Math.min(size.mirror, 720 / (w * ratio));
    mirror.setSize(Math.max(2, Math.round(w * ratio * part)), Math.max(2, Math.round(h * ratio * part)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    settle();
  };

  /* ---------- the eye follows the boat and never rolls ---------- */
  const eye = new Vector3();
  const look = new Vector3();
  const aim = new Vector3();
  const right = new Vector3();
  const sway = new Vector2();
  const him = new Vector3();
  const across = new Vector3();
  /** at the start the eye stands before the rower (0); when the boat leaves, it goes round to its place behind (1) */
  const round = { at: 1, to: 1 };
  /** where the eye stands: angle from ahead, distance, height; where he sits on the screen; how wide the view is */
  const FRONT = { wide: { turn: -0.27, far: 6.6, up: 1.85, x: 0.3, aim: 0.86, fov: 23 }, tall: { turn: -0.12, far: 7.4, up: 2, x: 0.5, aim: 2.35, fov: 40 } };
  const then = new Vector3();
  const home = () => state.pose || (state.goal < 0.45 && boat.s < 1.6);
  /** on an upright screen the words stand above him: `top` is where his hair may begin, `low` where the bar begins (parts of the height) */
  const face = (top: number, low: number) => {
    const f = FRONT.tall;
    const view = Math.max(3.3, Math.min(6.2, 1.0 / Math.max(0.08, low - top)));
    f.far = view / 2 / Math.tan((f.fov * Math.PI) / 360);
    f.aim = 1.4 + (top - 0.5) * view;
  };
  const place = (snap: boolean, dt: number) => {
    then.copy(boat.p);
    at(boat.s, boat.p);
    heading(boat.s, boat.dir);
    right.set(-boat.dir.z, 0, boat.dir.x);
    if (snap) { round.to = home() ? 0 : 1; round.at = round.to; craft.ready(!round.to); }
    const toward = Math.max(...slabs.map((s) => Math.min(1, s.state.up)));
    const f = size.wide ? FRONT.wide : FRONT.tall;
    const [side, height, back] = size.wide ? [2.7, 2.75, -11] : [0.5, 3.7, -12];
    const t = round.at;
    const e = t * t * t * (t * (t * 6 - 15) + 10);
    const mid = Math.sin(Math.PI * e);
    /* it passes the boat on the left, a little higher and never too near */
    const angle = f.turn + (Math.atan2(side, back) - Math.PI * 2 - f.turn) * e;
    const far = f.far + (Math.hypot(side, back) - f.far) * S(0.1, 1, e) + mid * 0.6;
    aim.copy(boat.p).addScaledVector(boat.dir, Math.cos(angle) * far).addScaledVector(right, Math.sin(angle) * far);
    aim.y = f.up + (height - f.up) * e + mid * 0.5 + sway.y * (0.18 - 0.06 * (1 - e));
    him.copy(boat.p).addScaledVector(boat.dir, -0.39).setY(f.aim);
    across.subVectors(him, aim).setY(0).normalize();
    across.set(-across.z, 0, across.x); /* to the right on the screen */
    aim.addScaledVector(across, sway.x * 0.35);
    /* before him the eye keeps its distance; behind him the boat may run ahead a little */
    then.subVectors(boat.p, then).multiplyScalar(snap ? 0 : 1 - S(0.35, 1, e));
    eye.add(then);
    look.add(then);
    const k = snap ? 1 : 1 - Math.exp(-dt * (3.2 + 3 * mid));
    eye.lerp(aim, k);
    const fov = f.fov + ((size.wide ? 40 : 56) - f.fov) * S(0.15, 0.95, e);
    if (Math.abs(fov - camera.fov) > 0.001) { camera.fov = fov; camera.updateProjectionMatrix(); }
    him.addScaledVector(across, f.far * Math.tan((f.fov * Math.PI) / 360) * camera.aspect * (1 - 2 * f.x) * (1 - S(0, 0.6, e)));
    aim.copy(boat.p).addScaledVector(boat.dir, 16).addScaledVector(right, size.wide ? 3 + toward * 0.8 : 0.7);
    aim.y = size.wide ? 3.75 - toward * 0.35 : 4.6;
    aim.lerpVectors(him, aim, S(0.3, 1, e));
    look.lerp(aim, k);
    craft.state.eye.copy(eye);
    const surge = craft.state.surge;
    craft.group.position.copy(boat.p).addScaledVector(boat.dir, surge);
    craft.group.rotation.y = Math.atan2(-boat.dir.x, -boat.dir.z);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    air.uEye.value.copy(eye);
    water.wake.set(boat.p.x + boat.dir.x * surge, boat.p.z + boat.dir.z * surge, boat.dir.x, boat.dir.z);
  };

  const draw = () => {
    renderer.info.reset();
    camera.updateMatrixWorld();
    rockery.see(camera);
    /* first the mirrored bay, small, then the bay itself with the water that shows the mirror */
    water.mesh.visible = life.above.visible = false;
    rockery.mirrored(true);
    craft.lines(false);
    world.scale.y = -1;
    world.updateMatrixWorld(true);
    air.uFlip.value = -1;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    world.scale.y = 1;
    world.updateMatrixWorld(true);
    air.uFlip.value = 1;
    water.mesh.visible = life.above.visible = true;
    rockery.mirrored(false);
    craft.lines(true);
    water.mesh.position.set(eye.x, 0, eye.z);
    renderer.render(scene, camera);
  };

  /* ---------- pointer ---------- */
  const caster = new Raycaster();
  const mouse = new Vector2();
  const old = new Vector3();
  let hot = -1;
  let focus = -1;
  const ray = (x: number, y: number) => {
    mouse.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
    caster.setFromCamera(mouse, camera);
    return caster.ray.direction;
  };
  const onWater = (d: Vector3) => (d.y < -0.004 ? Math.min(90, -eye.y / d.y) : 90);
  const slabUnder = () => {
    for (let i = 0; i < slabs.length; i++) if (slabs[i].state.up > 0.5 && caster.intersectObject(slabs[i].touch).length) return i;
    return -1;
  };
  const near = (p: Vector3, d: Vector3, r: number) => { aim.subVectors(p, eye); const far = aim.dot(d); return far > 0 && aim.addScaledVector(d, -far).length() < r; };
  const cliff = (d: Vector3) => {
    let far = 999;
    for (const r of list) {
      const [x, z] = [r.x - eye.x, r.z - eye.z];
      const flat = Math.hypot(d.x, d.z);
      const along = (x * d.x + z * d.z) / flat;
      const off = Math.abs(x * d.z - z * d.x) / flat;
      const radius = r.h * r.w * 0.34;
      if (along <= 0 || off > radius) continue;
      const t = (along - Math.sqrt(radius * radius - off * off)) / flat;
      if (t < far && eye.y + d.y * t < r.h * 0.95 && eye.y + d.y * t > 0) far = t;
    }
    return far;
  };
  const head = new Vector3();
  const hit = (x: number, y: number): { what: Touched; i: number; far: number } => {
    const d = ray(x, y);
    const s = slabUnder();
    craft.head.getWorldPosition(head);
    if (round.to ? near(head.setY(head.y + 0.4), d, 0.42) : false) return { what: 'hat', i: 0, far: 0 };
    if (near(head.setY(round.to ? head.y - 0.8 : head.y + 0.2), d, round.to ? 0.62 : 0.34) || near(head.setY(head.y - 0.62), d, 0.5)) return { what: 'boy', i: 0, far: 0 };
    const f = life.find(eye, d);
    if (s >= 0 && (!f || f.far > 9)) return { what: 'slab', i: s, far: 0 };
    if (f) return { what: f.kind, i: f.i, far: Math.min(1, f.far / 60) };
    if (near(head.copy(boat.p).setY(0.5), d, 1.3)) return { what: 'boat', i: 0, far: 0 };
    const w = onWater(d);
    const c = cliff(d);
    if (c < w && c < 400) return { what: 'cliff', i: 0, far: Math.min(1, c / 150) };
    if (d.y < -0.004) return { what: 'water', i: 0, far: Math.min(1, w / 60) };
    if (d.angleTo(air.uMoon.value) < 0.075 || d.angleTo(air.uSun.value) < 0.075) return { what: 'moon', i: 0, far: 1 };
    return { what: 'sky', i: 0, far: 1 };
  };

  /* ---------- time ---------- */
  const state = { goal: 0, stop: -1, strokes: 0, /** pictures from the lab: he looks at the eye wherever the boat is */ pose: false };
  let clock = 0;
  let shake = Infinity;
  let risen = false;
  const step = (dt: number) => {
    clock += dt;
    air.uTime.value += dt;
    /* a critically damped spring pulls the boat to where the visitor scrolled */
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      boat.speed += (16 * (state.goal - boat.s) - 8 * boat.speed) * h;
      boat.speed = Math.max(-9.5, Math.min(9.5, boat.speed));
      boat.s += boat.speed * h;
    }
    const k = Math.max(0, Math.min(1, boat.s / REACH));
    round.to = home() ? 0 : 1;
    round.at = Math.max(0, Math.min(1, round.at + Math.max(-dt / 2.3, Math.min(dt / 2.9, round.to - round.at))));
    craft.state.greet = round.to ? 0 : 1;
    setEvening(k);
    /* at the start a tall cloud stands beside the moon, at the end the sky before the sun is open */
    drift.value = 0.854 - 0.224 * k;
    water.sea.value = S(0.43, 0.56, k) * (1 - S(0.64, 0.76, k));
    day.value = S(0.67, 0.76, k);
    meteor.value.z += dt;
    let stop = -1;
    STOPS.forEach((s, i) => {
      const d = boat.s - s.s;
      if (d > -Math.max(4.6, boat.speed * 0.9) && d < 2.6) stop = i;
      const slab = slabs[i];
      const near = S(36, 14, Math.abs(d + 1)); /* the whirlpool shows from far away where the next stone will be */
      whirls[i].z += ((slab.state.up > 0.9 ? 0.5 : near) - whirls[i].z) * Math.min(1, dt * 2.4);
      whirls[i].w = slab.state.up;
      const r = slab.step(dt, stop === i, hot === i || focus === i, clock);
      if (r.started) { o.onRise?.(i); shake = clock + 0.4; koi.fright(slab.group.position.x, slab.group.position.z, 7); }
      /* water pours off and rings run out while the stone moves */
      if (slab.group.visible && r.moving > 0.12 && Math.random() < dt * 26) {
        const a = Math.random() * 6.28;
        const [cx, cz] = [Math.cos(slab.group.rotation.y), -Math.sin(slab.group.rotation.y)];
        const f = (Math.random() - 0.5) * 7.4;
        life.splash(slab.group.position.x + cx * f + Math.cos(a) * 0.5, slab.group.position.z + cz * f + Math.sin(a) * 0.5, 2, 1.05, 0.2);
        if (Math.random() < 0.3) water.ring(slab.group.position.x + cx * f, slab.group.position.z + cz * f, 0.8);
      }
    });
    /* the water only shows the nearest whirlpool */
    let first = 0;
    whirls.forEach((w, i) => { if (w.z > whirls[first].z) first = i; });
    water.whirl.copy(whirls[first]);
    beam.mesh.position.set(whirls[first].x, 0, whirls[first].y);
    beam.on.value += ((whirls[first].w > 0.02 || boat.s > STOPS[first].s + 2 ? 0 : whirls[first].z) - beam.on.value) * Math.min(1, dt * 2.5);
    beam.mesh.visible = beam.on.value > 0.01;
    craft.state.glance += ((stop >= 0 ? slabs[stop].state.up : 0) - craft.state.glance) * Math.min(1, dt * 2.5);
    if (stop !== state.stop) {
      state.stop = stop;
      o.onStop?.(stop);
    }
    if (clock > shake) { shake = Infinity; craft.rock(!risen); risen = true; water.ring(boat.p.x, boat.p.z, 1); }
    craft.step(dt, boat.speed, o.beat?.() ?? -1);
    if (craft.state.splash) {
      const t = craft.state.tip;
      water.ring(t.x, t.z, craft.state.wet ? 1 : 0.6);
      if (craft.state.wet) koi.fright(t.x, t.z, 1.7);
      life.splash(t.x, t.z, craft.state.wet ? 5 : 3, craft.state.wet ? 0.62 : 0.4);
      o.onStroke?.(craft.state.wet ? 'catch' : 'exit', Math.min(1, Math.abs(boat.speed) / 5));
    }
    water.pace(Math.min(1, Math.abs(boat.speed) / 4.5));
    water.step(dt);
    if (life.pointer.on) {
      /* how fast the pointer moves over the water, in world units */
      const far = Math.min(26, onWater(life.pointer.ray));
      aim.copy(eye).addScaledVector(life.pointer.ray, far).setY(0);
      life.pointer.move.lerp(old.subVectors(aim, life.pointer.at).divideScalar(Math.max(dt, 0.008)).clampLength(0, 26), 0.35);
      life.pointer.at.copy(aim);
    } else life.pointer.move.multiplyScalar(0.8);
    life.step(dt, boat, eye);
    koi.step(dt, boat, water.whirl);
  };

  /** let some time pass at once, so that the lanterns are out and the boat rocks; the first picture on the page shows the same moment */
  const ripen = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.04) step(0.04);
  };
  let trail = 0;
  let last = 0;
  let frame = 0;
  let running = false;
  const times: number[] = [];
  let cap = 1;
  let able = false; /* this machine paints the bay in time */
  let top = 1; /* the most pixels it was given at the start */
  let calm = 0;
  let patience = 6;
  const best = () => Math.min(devicePixelRatio || 1, 2, Math.sqrt((matchMedia('(pointer: coarse)').matches ? 0.95e6 : 1.35e6) / (host.clientWidth * host.clientHeight)));
  const loop = (now: number) => {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    /* a screen with 120 pictures a second does not need them all */
    if (raw < 0.01) return;
    last = now;
    const dt = Math.max(0, Math.min(0.05, raw));
    step(dt);
    place(false, dt);
    draw();
    /* too slow, if one picture in six comes late: first fewer pixels, then a smaller mirror */
    if (raw > 0 && raw < 0.25) times.push(raw);
    if (times.length >= 45) {
      const late = times.filter((t) => t > 0.025).length;
      const sorted = times.sort((a, b) => a - b);
      const [low, mid, high] = [sorted[4], sorted[22], sorted[40]];
      times.length = 0;
      /* an even 30 a second on a machine that can do more is a power saver; fewer pixels would not help */
      const saver = able && high - low < 0.004 && mid < 0.036;
      calm = late ? 0 : calm + 1;
      const down = late >= 7 && !saver && cap > 0.56;
      /* after a hiccup the pixels come back, each time after a longer wait */
      const up = calm >= patience && cap < top;
      if (down || up) {
        cap = down ? cap * 0.86 : Math.min(top, cap / 0.86);
        if (up) patience *= 2;
        calm = 0;
        size.mirror = cap < 0.8 ? 0.3 : 0.42;
        resize(best() * cap);
        draw(); /* a new size empties the canvas */
      }
    }
  };
  const start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  resize(o.still ? 1 : best());
  return {
    canvas, camera, boat, state, start, stop, life, craft, air,
    resize: () => resize(o.still ? size.ratio : best() * cap),
    paint: () => { if (!running) draw(); },
    /** draw everything once, so that nothing has to be prepared while the visitor is under way */
    async warm() {
      step(0.001);
      place(true, 0);
      slabs.forEach((s) => (s.group.visible = true));
      life.world.children.forEach((c) => (c.visible = true));
      await renderer.compileAsync(scene, camera);
      draw();
      slabs.forEach((s) => (s.group.visible = false));
      ripen(4);
      place(true, 0);
      draw();
      if (o.still || (import.meta.env.DEV && location.search.includes('full'))) return;
      /* time a few pictures and start with as many pixels as this machine can paint in time */
      const gl = renderer.getContext();
      const one = new Uint8Array(4);
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      sync();
      /* the quickest of a few counts, because a resting chip has to wake up first */
      let cost = 999;
      for (let i = 0; i < 8 && (i < 4 || cost < 60); i++) {
        const from = performance.now();
        draw();
        sync();
        cost = Math.min(cost, performance.now() - from);
      }
      /* without a graphics chip it would be a slide show: the page then opens in quick view */
      if (cost * 0.36 > 50) throw new Error(`too slow for the bay: ${Math.round(cost)} ms`);
      cap = Math.max(0.6, Math.min(1, Math.sqrt(13.5 / cost)));
      top = cap;
      able = cost < 20;
      if (cap < 0.97) { resize(best() * cap); place(true, 0); draw(); }
    },
    carve(carvings: Carving[]) { slabs.forEach((s, i) => s.write(carvings[i])); },
    /** put the boat somewhere at once */
    put(s: number) { state.goal = boat.s = s; boat.speed = 0; place(true, 0); },
    point(x: number, y: number) {
      const d = ray(x, y);
      if (!life.pointer.on) { life.pointer.at.copy(eye).addScaledVector(d, Math.min(26, onWater(d))).setY(0); life.pointer.on = true; }
      life.pointer.ray.copy(d);
      sway.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
      /* his eyes follow the pointer */
      craft.head.getWorldPosition(head).setY(head.y + 0.2).project(camera);
      craft.state.gaze.set(Math.max(-1, Math.min(1, (sway.x - head.x) * 1.1)), Math.max(-1, Math.min(1, (sway.y - head.y) * 1.1)));
      const h = hit(x, y);
      hot = h.what === 'slab' ? h.i : -1;
      if (h.what === 'water' && h.far < 0.6 && performance.now() - trail > 130 && life.pointer.move.length() > 2) { trail = performance.now(); water.ring(life.pointer.at.x, life.pointer.at.z, 0.35); }
      return h;
    },
    leave() { life.pointer.on = false; hot = -1; sway.set(0, 0); craft.state.gaze.set(0, 0); },
    touch(x: number, y: number) {
      const h = hit(x, y);
      const d = ray(x, y).clone();
      if (h.what === 'lantern') life.light(h.i);
      else if (h.what === 'boy') craft.wave();
      else if (h.what === 'hat') craft.lift();
      else if (h.what === 'boat') { water.ring(boat.p.x, boat.p.z, 0.8); craft.knock(); }
      else if (h.what === 'bird') life.scare();
      else if (h.what === 'junk') life.sway(h.i);
      else if (h.what === 'sky') { if (air.uStars.value > 0.25) meteor.value.set(Math.atan2(d.x, -d.z), Math.asin(d.y), 0, Math.random() < 0.5 ? 1 : -1); else life.flight(boat); }
      else if (h.what === 'water') {
        const w = onWater(d);
        aim.copy(eye).addScaledVector(d, w);
        const n = life.scatter();
        if (n > 5) h.what = 'firefly';
        else {
          water.ring(aim.x, aim.z, 1);
          life.splash(aim.x, aim.z, 4, 0.55);
          koi.feed(aim.x, aim.z);
          if (w < 45 && ++state.strokes % 3 === 0 && life.jump(aim.x, aim.z)) h.what = 'fish';
        }
      }
      if (h.what === 'cliff' || h.what === 'sky') life.puff(right.x * (d.dot(right) > 0 ? -5 : 5), 1.2, right.z * (d.dot(right) > 0 ? -5 : 5));
      o.onTouch?.(h.what, h.far, h.i);
      return h;
    },
    focus(i: number) { focus = i; },
    face,
    FRONT,
    /** he looks at the visitor */
    facing: () => round.at < 0.5,
    /** where a stone stands on the screen */
    where(i: number) {
      const g = slabs[i].group;
      g.updateWorldMatrix(true, true);
      const low = 0.2 - slabs[i].raise;
      const box = [[-3.4, low], [3.4, low], [-3.4, 3.5], [3.4, 3.5]].map(([x, y]) => aim.set(x, y, 0.2).applyMatrix4(slabs[i].touch.parent!.matrixWorld).project(camera).clone());
      const xs = box.map((b) => ((b.x + 1) / 2) * size.w);
      const ys = box.map((b) => ((1 - b.y) / 2) * size.h);
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys), up: slabs[i].state.up };
    },
    /** the boy's head on the screen, and the place of the next stone */
    seat() { craft.head.getWorldPosition(head); aim.copy(head).setY(head.y + (round.at < 0.5 ? 0.48 : 0.7)).project(camera); return { x: ((aim.x + 1) / 2) * size.w, y: ((1 - aim.y) / 2) * size.h }; },
    spot(i: number) { aim.set(whirls[i].x, 2.7, whirls[i].y).project(camera); return { x: ((aim.x + 1) / 2) * size.w, y: ((1 - aim.y) / 2) * size.h }; },
    /** let some time pass before the first picture, so that a stone already stands */
    settle(seconds: number) { ripen(seconds); place(true, 0); },
    parts: { world, water, rockery, slabs, renderer },
    stops: STOPS,
    /** let time pass without the loop, then paint one picture (tests) */
    advance(seconds: number) { ripen(seconds); place(true, 0); draw(); },
    /** the same with the camera as it moves in the loop */
    film(seconds: number) { for (let t = 0; t < seconds - 0.001; t += 1 / 60) { step(1 / 60); place(false, 1 / 60); } draw(); },
    /** one picture of a film, with a camera of its own (lab) */
    shoot(dt: number, aimAt: (c: PerspectiveCamera, frame: { p: Vector3; dir: Vector3; right: Vector3 }) => void) { step(dt); place(true, dt); aimAt(camera, { p: boat.p, dir: boat.dir, right }); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); eye.copy(camera.position); air.uEye.value.copy(eye); draw(); },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio: size.ratio, mirror: [mirror.width, mirror.height] }),
    /** one picture without the loop, for tests and for the still in front of the bay */
    still(k: number, ratio = 1, seconds = 4, view?: number[], act?: string | null) {
      resize(ratio);
      state.goal = boat.s = k * REACH;
      place(true, 0);
      ripen(seconds);
      if (act === 'wave') craft.wave();
      if (act === 'hat') craft.lift();
      if (act === 'light') life.light(3);
      if (act) for (let t = 0; t < (act === 'hat' ? 0.5 : 1.2); t += 1 / 60) step(1 / 60);
      place(true, 0);
      if (view) {
        /* a look from close by, measured from the boat: right, up, ahead of eye and aim */
        const p = (i: number) => new Vector3(0, view[i + 1], 0).add(boat.p).addScaledVector(right, view[i]).addScaledVector(boat.dir, view[i + 2]);
        camera.position.copy(p(0));
        camera.lookAt(p(3));
        eye.copy(camera.position);
        air.uEye.value.copy(eye);
      }
      draw();
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}
