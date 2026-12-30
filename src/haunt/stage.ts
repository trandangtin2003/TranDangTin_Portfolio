import { Color, Group, LinearMipmapLinearFilter, LinearSRGBColorSpace, NoColorSpace, PerspectiveCamera, RepeatWrapping, Scene, Texture, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { V3 } from '../bay/cel';
import { air, setEvening } from '../bay/light';
import { mood, press, readForms } from '../bay/rower';
import { BOARD, createKeyboard, createMonitor, ENTER } from './desk';
import { createFigure } from './figure';
import { dark, GLASS } from './paint';
import { createEditor, createScreen, type Desk, type Words } from './screen';
import { createSea, createSpray } from './water';

/**
 * The computer in the water. It falls onto the old portrait, its keyboard comes up, and the editor opens his picture.
 * What happens after Enter is told in play.ts. All lengths are metres; the page only knows where the middle of the scene lies and how
 * many pixels a metre has.
 */
export type View = { eye: V3; aim: V3; /** pixels per metre at a distance of one metre */ lens: number; /** where the aim lies in the window */ x: number; y: number; roll: number };
export type Box = { left: number; top: number; width: number; height: number };

const WHITE = new Color(1, 1, 1);
const S = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** the picture in the page is this much wider than the place of the computer, on each side */
export const BLEED = 0.12;
/** the place from which the scene is seen while nothing happens: a little from the left and from above */
export const REST = { turn: -23, rise: 18, far: 5.2, aim: [0.0, 0.45, 0.36] as V3, wide: 1.54, tall: 478 / 460, x: 0.457, y: 0.471 };
export const FALL = 2.7; /* seconds until his picture is open */
/** seconds until it hits the water */
export const HIT = 0.52;

export const createStage = async (o: { base?: string; photo: HTMLImageElement; words: Words; small: boolean; /** is waited for between the heavy steps */ rest?: () => Promise<void> }) => {
  const base = o.base ?? '/bay/';
  const calm = o.rest ?? (() => Promise.resolve());
  const [strokes, body, legs] = await Promise.all([
    (async () => { const i = new Image(); i.src = `${base}strokes.webp`; await i.decode(); const t = new Texture(i); t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true; return t; })(),
    fetch(`${base}rower.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))),
    fetch(`${base}stand.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))),
    document.fonts.load('700 74px Arima'), document.fonts.load('600 30px "Be Vietnam Pro"'), document.fonts.load('700 30px "Be Vietnam Pro"'), document.fonts.load('500 30px "Be Vietnam Pro"'), o.photo.decode().catch(() => undefined),
  ]);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.DEV });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.03, 60);
  camera.matrixAutoUpdate = true;

  let seed = 77;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  await calm();
  const monitor = createMonitor();
  await calm();
  const board = createKeyboard();
  await calm();
  const editor = createEditor(o.photo, o.words, o.small);
  const screen = createScreen(editor);
  const mirror = new WebGLRenderTarget(4, 4, { samples: 4 });
  mirror.texture.colorSpace = NoColorSpace;
  const sea = createSea(mirror.texture);
  const spray = createSpray(chance, (x, z) => sea.ring(x, z, 0.22));
  await calm();
  const he = createFigure({ ...readForms(body), ...readForms(legs) });
  await calm();
  /* the monitor first, its picture over whatever stands behind the glass, then he, then the glass */
  monitor.group.traverse((x) => (x.renderOrder = -3));
  monitor.group.add(screen.mesh, screen.front);
  /** everything that can sink, and that is mirrored in the black water */
  const world = new Group();
  world.add(monitor.group, board.group, he.root);
  scene.add(world, sea.plane, spray.mesh);
  he.root.visible = false;

  /* the colours of the bay are shared: this scene keeps its own copy and puts it in place before it paints */
  const mine = { time: 0 };
  const dress = () => {
    setEvening(0.05);
    air.figLit.value.lerp(WHITE, 0.45);
    air.uStroke.value = strokes;
    air.uFlip.value = 1;
    air.uTime.value = mine.time;
    air.uKey.value.set(-46, 40, 120); /* the light comes from the upper left, from the visitor's side */
    air.uLamps.value = 1;
    for (const l of air.uLight.value) l.set(0, 0, 0, 0);
    air.uEye.value.copy(camera.position);
    air.uRes.value.set(canvas.width, canvas.height);
    air.uLine.value = line;
  };
  /** the bay paints with the same light: whatever is changed here is put back after each picture */
  const lent = [...Object.values(air), ...Object.values(mood), press] as { value: unknown }[];
  type Copies = { copy(v: unknown): unknown; clone(): unknown };
  const copies = (v: unknown): v is Copies => !!v && typeof (v as Copies).copy === 'function' && typeof (v as Copies).clone === 'function' && !(v as { isTexture?: boolean }).isTexture;
  const copy = (v: unknown): unknown => (Array.isArray(v) ? v.map(copy) : copies(v) ? v.clone() : v);
  const put1 = (now: unknown, was: unknown) => { if (Array.isArray(now)) now.forEach((x, i) => put1(x, (was as unknown[])[i])); else if (copies(now)) now.copy(was); };
  const swap = (to: unknown[]) => lent.map((u, i) => { const was = copy(u.value); if (Array.isArray(u.value) || copies(u.value)) put1(u.value, to[i]); else u.value = to[i]; return was; });
  let face = lent.map((u) => copy(u.value));
  /** runs with this scene's own light and face */
  const own = <R,>(f: () => R): R => { const theirs = swap(face); try { return f(); } finally { face = swap(theirs); } };
  let line = 1;
  /** how far the computer has sunk into the water */
  let drop = 0;
  const sink = (v: number) => { drop = v; dark.uDrop.value = v; world.position.y = -v; };
  let box: Box = { left: 0, top: 0, width: 10, height: 10 };
  let ratio = 1;
  /** the canvas covers this box of the window */
  const narrow = { value: 0 };
  const cover = (b: Box, r: number) => {
    narrow.value = S((1.25 - b.width / b.height) / 0.7);
    if (b.width !== box.width || b.height !== box.height || r !== ratio) { renderer.setPixelRatio(r); renderer.setSize(b.width, b.height, false); canvas.style.width = `${b.width}px`; canvas.style.height = `${b.height}px`; }
    box = b; ratio = r;
  };
  const eye = new Vector3();
  const look = (v: View) => {
    /* a view is told in the coordinates of the computer; the water stays at y = 0 */
    camera.position.set(v.eye[0], v.eye[1] - drop, v.eye[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(eye.set(v.aim[0], v.aim[1] - drop, v.aim[2]));
    camera.rotateZ((v.roll * Math.PI) / 180);
    const [cx, cy, near, far] = [v.x - box.left, v.y - box.top, 0.03, 60];
    camera.projectionMatrix.makePerspective((-cx / v.lens) * near, ((box.width - cx) / v.lens) * near, (cy / v.lens) * near, (-(box.height - cy) / v.lens) * near, near, far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
    /* the drawn line keeps its weight, whatever the size of the canvas */
    line = Math.max(0.5, Math.min(1.6, (v.lens / Math.hypot(v.eye[0] - v.aim[0], v.eye[1] - v.aim[1], v.eye[2] - v.aim[2]) / 400) * (900 / Math.max(200, box.height)) * 0.62));
  };
  /** the quiet view for a place in the window that is `width` wide and begins at left, top */
  const rest = (b: Box): View => {
    const [a, e] = [(REST.turn * Math.PI) / 180, (REST.rise * Math.PI) / 180];
    const m = b.width / REST.wide;
    return { eye: [REST.aim[0] + Math.sin(a) * Math.cos(e) * REST.far, REST.aim[1] + Math.sin(e) * REST.far, REST.aim[2] + Math.cos(a) * Math.cos(e) * REST.far], aim: REST.aim, lens: m * REST.far, x: b.left + b.width * REST.x, y: b.top + b.height * REST.y, roll: 0 };
  };
  /** the quiet picture reaches this far around the place of the computer, as parts of its width */
  const hem = (b: Box) => { const w = b.width; const [l, y] = [b.left - box.left, box.height - (b.top - box.top)]; sea.hem.set((l - w * BLEED) * ratio, (l + w * (1 + BLEED)) * ratio, (y - b.height - w * BLEED) * ratio, (y + w * 0.2) * ratio); };
  const at = new Vector3();
  /** where a point of the scene is in the window */
  const where = (p: V3) => { at.set(p[0], p[1] - drop, p[2]).project(camera); return { x: box.left + ((at.x + 1) / 2) * box.width, y: box.top + ((1 - at.y) / 2) * box.height }; };

  /** the point of the plane y = height that lies under a point of the window */
  const ground = (x: number, y: number, height: number): [number, number] => { at.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2, 0.5).unproject(camera).sub(camera.position); const k = (height - drop - camera.position.y) / at.y; return [camera.position.x + at.x * k, camera.position.z + at.z * k]; };

  const desk: Desk = { boot: 0, open: 0, play: false, hot: false, near: 1, here: true, fps: 60, log: 'ready', sign: null };
  const u = screen.u;
  let wet = 0;
  const done = new Set<string>();
  const once = (name: string, f: () => void) => { if (!done.has(name)) { done.add(name); f(); } };
  const put = (y: number, tilt: number, roll: number) => { monitor.group.position.set(0, y, 0); monitor.group.rotation.set(tilt, 0, roll); };
  const lay = (y: number, tilt: number, roll: number) => { board.group.position.set(0.015, y + 0.045, BOARD.z); board.group.rotation.set(BOARD.tilt + tilt, 0, roll); };
  /** the arrival, `t` seconds after it begins */
  const arrive = (t: number, dt: number, hit?: (x: number, y: number) => void) => {
    if (t < 0) { monitor.group.visible = board.group.visible = false; sea.foam[0] = sea.foam[1] = u.uPower.value = desk.boot = desk.open = 0; board.glow(0); sea.glow.set(0, 0, 0, 0); return; }
    const drop = HIT;
    const f = t / drop;
    monitor.group.visible = true;
    if (f < 1) put(2.5 * (1 - f * f), -0.10 * (1 - f), 0.16 * (1 - f));
    else {
      const s = t - drop;
      const q = Math.exp(-s * 2.3);
      put(-0.21 * q * Math.cos(s * 6.4) * Math.min(1, s * 14) + bob(t), 0.055 * q * Math.sin(s * 5.6), -0.075 * q * Math.sin(s * 4.7));
      once('hit', () => { sea.ring(0, 0.05, 1); sea.ring(0, 0.25, 0.7); spray.splash(0, 0.12, 2.5, 74, 0.5); const p = where([0, 0, 0.2]); hit?.(p.x, p.y); });
      if (s > 0.26) once('hit2', () => { sea.ring(0, 0.1, 0.6); spray.splash(0, 0.2, 1.1, 16, 0.55); });
    }
    sea.foam[0] = S((t - drop) / 0.25);
    const k = (t - 0.74) / 0.62;
    board.group.visible = k > 0;
    if (k > 0) {
      const rise = k < 1 ? 1 - (1 - k) ** 3 : 1;
      const s = Math.max(0, t - 0.74);
      lay(mix(-0.55, 0, rise) + 0.05 * Math.sin(s * 5.2) * Math.exp(-s * 1.7) + bob(t + 1.3) * 0.8, 0.34 * (1 - rise) + 0.05 * Math.sin(s * 4.4) * Math.exp(-s * 1.6), 0.03 * Math.sin(s * 3.9) * Math.exp(-s * 1.3));
      once('up', () => { sea.ring(0, BOARD.z, 0.5); });
      if (k > 0.42) once('through', () => { sea.ring(0.05, BOARD.z, 0.9); spray.splash(0.02, BOARD.z, 1.35, 34, 0.42); });
      wet -= dt;
      if (s < 1.4 && k > 0.5 && wet < 0) { wet = 0.045; spray.drip(-0.5 + chance() * 1.05, 0.035, BOARD.z + 0.19 + chance() * 0.02); }
    }
    sea.foam[1] = S((k - 0.4) / 0.4);
    { const v = S((t - 1.35) / 0.3) * shine(t); board.glow(v); sea.glow.set(0.015 + ENTER.x, BOARD.z + 0.16, v * 0.8, 0); }
    u.uPower.value = S((t - 1.02) / 0.42);
    desk.boot = Math.max(0, Math.min(1, (t - 1.22) / 0.62));
    desk.hot = t > 1.92 && t < 2.6;
    desk.open = Math.max(0, Math.min(1, (t - 2.16) / 0.42));
    monitor.led.visible = t > 0.95 && (t > 1.4 || Math.sin(t * 40) > 0);
  };
  const bob = (t: number) => 0.0075 * Math.sin(t * 1.15) + 0.004 * Math.sin(t * 0.63 + 1);
  /** Enter breathes: it wants to be pressed */
  const shine = (t: number) => 1 + 0.27 * Math.sin(t * 3.1);
  /** nothing happens: things float, Enter shines */
  const still = (t: number) => {
    monitor.group.visible = board.group.visible = monitor.led.visible = true;
    put(bob(t), 0.004 * Math.sin(t * 0.9), 0.006 * Math.sin(t * 0.71));
    lay(bob(t + 1.3) * 0.8, 0.010 * Math.sin(t * 0.83 + 1), 0.006 * Math.sin(t * 0.67 + 2));
    sea.foam[0] = sea.foam[1] = 1;
  };
  /** the ring of daylight in the window: centre and radius in pixels */
  const ring = () => {
    const d = dark.uDawn.value;
    const [c, e] = [where([d.x, d.y + drop, d.z]), where([d.x + 1, d.y + drop, d.z])];
    return { x: c.x, y: c.y, r: d.w * Math.hypot(e.x - c.x, e.y - c.y), soft: 110 };
  };
  const paint = (v: View) => {
    look(v);
    if (dark.uDawn.value.w >= 0) { const { x, y, r, soft } = ring(); sea.day.set((x - box.left) * ratio, (box.height - (y - box.top)) * ratio, r * ratio, soft * ratio); }
    editor.paint(desk);
    dress();
    if (sea.black.value > 0.001) {
      /* first the mirrored world, seen from below the water */
      const [w, h] = [Math.max(2, Math.round(canvas.width * 0.5)), Math.max(2, Math.round(canvas.height * 0.5))];
      if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
      sea.plane.visible = spray.mesh.visible = false;
      world.scale.y = -1;
      world.position.y = drop;
      world.updateMatrixWorld(true);
      air.uFlip.value = -1;
      air.uEye.value.y = -camera.position.y;
      air.uRes.value.set(w, h);
      renderer.setRenderTarget(mirror);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      sea.plane.visible = spray.mesh.visible = true;
      world.scale.y = 1;
      world.position.y = -drop;
      world.updateMatrixWorld(true);
      air.uFlip.value = 1;
      air.uEye.value.y = camera.position.y;
      air.uRes.value.set(canvas.width, canvas.height);
    }
    renderer.render(scene, camera);
  };
  const flow = (dt: number) => { mine.time += dt; sea.step(dt); spray.step(dt); for (const w of u.uPush.value) w.z += dt; };
  let pushes = 0;
  return {
    canvas, renderer, scene, camera, monitor, board, screen, sea, spray, he, desk, mood, dark, air, done, once,
    world, sink, narrow, ring, cover, hem, look, rest, where, ground, arrive, still, put, lay, bob, shine, paint, flow, own,
    /** the glass moves where something touches it */
    push(x: number, y: number, power: number) { u.uPush.value[pushes++ % u.uPush.value.length].set(x, y - GLASS.y, 0, power); },
    /** all shaders are built before the first picture, without holding up the page */
    async warm() { he.root.visible = true; const hidden: { visible: boolean }[] = []; he.root.traverse((x) => { if (!x.visible) { hidden.push(x); x.visible = true; } }); const all = renderer.compileAsync(scene, camera); hidden.forEach((x) => (x.visible = false)); he.root.visible = false; await all; },
    time: () => mine.time,
    free() { renderer.dispose(); renderer.forceContextLoss(); },
  };
};
export type Stage = Awaited<ReturnType<typeof createStage>>;
