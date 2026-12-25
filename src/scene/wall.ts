import { Color, Group, LinearSRGBColorSpace, Mesh, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer, type Shape } from 'three';
import * as glsl from './shaders';
import { clamp, commonUniforms, Lamp, letterN, letterT, painter, raise, shadowMask, stageUniforms, word } from './stage';
import words from './words.json';

/**
 * A painted wall with raised letters, further down the page.
 * The letters stand exactly where the HTML has an element with data-raise="Unity", "C#", "T" or "N".
 */
export async function createWall(host: HTMLElement, root: HTMLElement, view: { still?: boolean; lampX: number; lampY: number; follow: number; power?: number }) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: view.still });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(new Color(12 / 255, 23 / 255, 27 / 255));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const U = commonUniforms();
  U.uVignette.value = 0;
  const S = stageUniforms();
  const paint = painter(U, S);
  const letters = paint(glsl.letter, { stage: true });
  const wall = paint(glsl.backdrop, { stage: true });
  const glow = paint(glsl.halo, { stage: true, clear: true, add: true, over: true });
  const lamp = new Lamp(paint, S);
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 120);
  const stage = new Group();
  scene.add(stage);

  const size = { w: 0, h: 0 };
  let half = { w: 1, h: 1 };
  let unit = 60;
  let ratio = 1;
  const build = () => {
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height || (box.width === size.w && box.height === size.h)) return;
    Object.assign(size, { w: box.width, h: box.height });
    /* one unit is as big as on the first screen, so paint and shadows look the same */
    unit = Math.max(40, box.width / 22);
    half = { w: box.width / unit / 2, h: box.height / unit / 2 };
    const far = Math.max(24, half.h * 3.4);
    camera.fov = (Math.atan(half.h / far) * 360) / Math.PI;
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
    stage.position.z = -far;
    ratio = Math.min(devicePixelRatio || 1, box.width < 700 ? 1.75 : 2);
    fit();

    for (const child of [...stage.children]) {
      if (child instanceof Mesh && child !== lamp.tube && child !== lamp.cable) child.geometry.dispose();
      stage.remove(child);
    }
    const shapes: Shape[] = [];
    let tall = 9;
    for (const element of root.querySelectorAll<HTMLElement>('[data-raise]')) {
      const r = element.getBoundingClientRect();
      const x = (r.left - box.left) / unit - half.w;
      const y = half.h - (r.top - box.top) / unit;
      const [w, h] = [r.width / unit, r.height / unit];
      const name = element.dataset.raise!;
      tall = Math.min(tall, h);
      if (name === 'T') shapes.push(letterT({ x, y, w, h, stem: w * 0.38, bar: Math.min(h * 0.24, w * 0.36) }));
      else if (name === 'N') shapes.push(letterN({ x, y, w, h, stem: w * 0.33 }));
      else shapes.push(...word(words[name as keyof typeof words].path as (string | number)[][], x, y - h, h));
    }
    /* small letters are thinner */
    const depth = Math.min(1.15, tall * 0.2);
    for (const shape of shapes) stage.add(new Mesh(raise(shape, depth), letters));
    stage.add(new Mesh(new PlaneGeometry(half.w * 2.8, half.h * 2.8).translate(0, 0, -depth - 0.02), wall));
    const cover = new Mesh(new PlaneGeometry(half.w * 2.8, half.h * 2.8).translate(0, 0, 1.5), glow);
    cover.renderOrder = 2;
    stage.add(lamp.tube, lamp.cable, cover);

    S.uFrame.value.set(half.w * 1.25, half.h * 1.25);
    S.uMask.value?.dispose();
    S.uMask.value = shadowMask(shapes, S.uFrame.value);
    S.uGround.value = -half.h;
    S.uSink.value = Math.min(half.h * 0.7, box.width < 700 ? 2.6 : 4.2);
    S.uRoof.value.set(half.h, 2.6);
    const length = Math.min(2.65, half.w * 0.46);
    lamp.place = { x: view.lampX * half.w, y: half.h - view.lampY / unit, length, thick: length * 0.19, tilt: 0.56, top: half.h * 1.4 };
    lamp.hang();
  };
  const fit = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h);
    U.uRes.value.set(size.w * ratio, size.h * ratio);
  };

  /* the lamp hangs from a rail and follows the visitor */
  let want = view.lampX;
  let speed = 0;
  let clock = 0;
  const move = (dt: number) => {
    clock += dt;
    U.uT.value = clock;
    const pull = (clamp(want, -view.follow, view.follow) * half.w - lamp.place.x) * 9 - speed * 5;
    speed += pull * dt;
    lamp.place.x += speed * dt;
    lamp.push(-pull * dt * 0.12);
    lamp.swing(dt, clock);
    lamp.hang();
  };

  let running = false;
  let before = 0;
  let frames = 0;
  let slow = 0;
  const tick = (now: number) => {
    if (!running) return;
    requestAnimationFrame(tick);
    const dt = Math.min((now - before) / 1000, 0.05);
    slow = slow * 0.95 + (now - before) * 0.05;
    before = now;
    move(dt);
    renderer.render(scene, camera);
    if (++frames > 60 && slow > 21 && ratio > 0.75) {
      ratio = Math.max(0.75, ratio * 0.82);
      [frames, slow] = [0, 16];
      fit();
    }
  };

  const full = view.power ?? 1;
  S.uPower.value = full;
  build();
  const observer = new ResizeObserver(build);
  if (!view.still) observer.observe(host);

  return {
    canvas,
    /** -1 is the left edge, 1 the right edge */
    aim(x: number) {
      want = x;
    },
    start() {
      if (running) return;
      running = true;
      before = performance.now();
      frames = 0;
      requestAnimationFrame(tick);
    },
    stop() {
      running = false;
    },
    still(options: { x?: number; ratio?: number; grain?: number } = {}) {
      ratio = options.ratio ?? 1;
      fit();
      U.uGrain.value = options.grain ?? 1;
      if (options.x !== undefined) lamp.place.x = options.x * half.w;
      lamp.hang();
      renderer.render(scene, camera);
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}
