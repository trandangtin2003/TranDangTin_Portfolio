import { Color, DataTexture, FloatType, LinearSRGBColorSpace, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, RedFormat, Scene, Vector3, WebGLRenderer } from 'three';
import { gem, penguin, stones, wallPicture, type V3 } from './figures';
import { Maze, type Cell } from './maze';
import * as glsl from './shaders';
import { clamp, commonUniforms, painter, stageUniforms } from './stage';

const { LAMPS, RAYS } = glsl;
/** how far a wall that is one cell high reaches up on the screen */
const LEAN = 0.62;

/**
 * The same maze seen from above, as a corridor down the side of the page.
 * The penguin finds its way from job to job and is always about as far as the visitor has read.
 */
export async function createStrip(host: HTMLElement, marks: () => number[], view: { still?: boolean; cols: number; onReach?: (index: number) => void; onMove?: (y: number) => void }) {
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: view.still });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(new Color(12 / 255, 23 / 255, 27 / 255));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const U = commonUniforms();
  U.uFog.value = 0;
  U.uVignette.value = 0;
  const rays = new Float32Array(RAYS * LAMPS);
  const raysTexture = new DataTexture(rays, RAYS, LAMPS, RedFormat, FloatType);
  U.uRays.value = raysTexture;
  const paint = painter(U, stageUniforms());
  const figure = paint(glsl.figure, { colors: true, own: { uFlash: { value: 0 } } });
  const bird = new Mesh(penguin(), figure);
  bird.rotation.order = 'YXZ';
  const board = (size: number, color: V3) => new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), paint(glsl.glow, { clear: true, add: true, own: { uC: { value: new Vector3(...color) } } }));
  const lantern = [board(3, [0.5, 0.22, 0.06]), board(0.8, [1, 0.72, 0.4])];
  const gemShape = gem();

  const camera = new OrthographicCamera();
  camera.rotation.x = -Math.PI / 2;
  const lean = new Matrix4();
  let scene = new Scene();
  let maze: Maze;
  let gems: { mesh: Mesh; shine: Mesh; cell: Cell; held: number; s: number }[] = [];
  let path: { x: number; z: number; s: number }[] = [];
  let cell = 44;
  const size = { w: 0, h: 0 };
  const PAD = 0.12;

  const build = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || (w === size.w && h === size.h)) return;
    Object.assign(size, { w, h });
    cell = w / (view.cols + PAD * 2);
    const rows = Math.ceil(h / cell) + 1;
    maze = new Maze(11, view.cols, rows, [view.cols >> 1, 0]);
    U.uWalls.value?.dispose();
    U.uWalls.value = wallPicture(maze);
    scene = new Scene();
    /* z starts at 2, where the floor shader has no light from the red set */
    const ground = new Mesh(new PlaneGeometry(view.cols, rows).rotateX(-Math.PI / 2), paint(glsl.floor(0, 2)));
    ground.position.set(view.cols / 2, 0, 2 + rows / 2);
    scene.add(ground, stones(maze, 0, 2, paint(glsl.wall, { many: true })), bird, ...lantern);
    for (const m of lantern) m.renderOrder = 4;

    const held = gems.map((g) => g.held);
    gems = marks().map((y, i) => {
      const at: Cell = [[1, 2, 0, 2, 1][i % 5] % view.cols, clamp(Math.floor(y / cell), 1, rows - 2)];
      const mesh = new Mesh(gemShape, figure);
      const shine = board(1.7, [0.05, 0.46, 0.27]);
      shine.renderOrder = 4;
      scene.add(mesh, shine);
      return { mesh, shine, cell: at, held: held[i] ?? 0, s: 0 };
    });
    path = [];
    let from: Cell = [view.cols >> 1, 0];
    let s = 0;
    for (const [i, to] of [...gems.map((g) => g.cell), [view.cols >> 1, rows - 1] as Cell].entries()) {
      for (const [c, r] of maze.path(from, to).slice(path.length ? 1 : 0)) {
        const last = path[path.length - 1];
        if (last) s += Math.hypot(c + 0.5 - last.x, r + 0.5 - last.z);
        path.push({ x: c + 0.5, z: r + 0.5, s });
      }
      from = to;
      if (gems[i]) gems[i].s = s;
    }

    Object.assign(camera, { left: -w / cell / 2, right: w / cell / 2, top: h / cell / 2, bottom: -h / cell / 2, near: 1, far: 80 });
    camera.position.set(view.cols / 2, 50, 2 + h / cell / 2 - PAD);
    camera.updateProjectionMatrix();
    /* lean the picture: what is higher moves up on the screen, so walls show their front */
    lean.set(1, 0, 0, 0, 0, 1, LEAN, LEAN * 50, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.projectionMatrix.multiply(lean);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    U.uRes.value.set(w * ratio, h * ratio);
    if (!view.still) draw(0);
  };

  let clock = 0;
  let done = 0;
  let want = 0;
  let angle = Math.PI / 2;
  let pace = 0;
  const place = (s: number) => {
    let i = 1;
    while (i < path.length - 1 && path[i].s < s) i++;
    const [a, b] = [path[i - 1], path[i]];
    const t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, a: Math.atan2(b.z - a.z, b.x - a.x) };
  };
  const lampAt = (i: number, x: number, y: number, z: number, reach: number, color: V3, power: number) => {
    U.uLp.value[i].set(x, y, z + 2, reach);
    U.uLc.value[i].set(...color, power);
    U.uLd.value[i].set(0, 0, 1, 0);
    if (power < 0.01) return;
    const gx = clamp(x, 0.02, maze.cols - 0.02);
    const gz = clamp(z, 0.02, maze.rows - 0.02);
    for (let j = 0; j < RAYS; j++) rays[i * RAYS + j] = maze.ray(gx, gz, ((j + 0.5) / RAYS) * Math.PI * 2, reach);
  };

  const move = (dt: number) => {
    clock += dt;
    U.uT.value = clock;
    /* far behind the reader it runs, close by it walks */
    const gap = want - done;
    const step = clamp(gap, -dt * (2.6 + Math.abs(gap) * 1.7), dt * (2.6 + Math.abs(gap) * 1.7));
    done += step;
    pace += Math.abs(step);
    const p = place(done);
    const facing = Math.abs(step) < 1e-4 ? angle : step < 0 ? p.a + Math.PI : p.a;
    angle += Math.atan2(Math.sin(facing - angle), Math.cos(facing - angle)) * Math.min(1, dt * 11);
    const waddle = pace * 5.2;
    bird.position.set(p.x, Math.abs(Math.sin(waddle)) * 0.05, p.z + 2);
    bird.rotation.set(0, Math.PI / 2 - angle, Math.sin(waddle) * 0.13);
    bird.updateMatrixWorld();
    const wick = new Vector3(0.5, 0.46, 0.27).applyMatrix4(bird.matrixWorld);
    const flicker = 1 + 0.05 * Math.sin(clock * 9) + 0.04 * Math.sin(clock * 23 + 1);
    lampAt(0, wick.x, wick.y, wick.z - 2, 6.4, [3.1 * flicker, 1.42 * flicker, 0.44 * flicker], 1);
    for (const m of lantern) m.position.copy(wick);
    gems.slice(0, LAMPS - 1).forEach((g, i) => {
      if (!g.held && done > g.s - 0.4) {
        g.held = 1e-3;
        view.onReach?.(i);
      }
      if (g.held) g.held = Math.min(1, g.held + dt * 1.8);
      const k = 1 - g.held * g.held;
      g.mesh.position.set(g.cell[0] + 0.5, 0.46 + Math.sin(clock * 2 + i) * 0.05 + g.held * 1.6, g.cell[1] + 2.5);
      g.mesh.rotation.y = clock * 1.4 + i + g.held * 7;
      g.mesh.scale.setScalar(Math.max(k, 0.001) * 1.15);
      g.shine.position.copy(g.mesh.position);
      g.shine.scale.setScalar(Math.max(k, 0.001));
      lampAt(1 + i, g.cell[0] + 0.5, 0.5, g.cell[1] + 0.5, 2.5, [0.1, 1.35, 0.8], k);
    });
    raysTexture.needsUpdate = true;
    view.onMove?.((p.z + PAD) * cell);
  };
  const draw = (dt: number) => {
    move(dt);
    renderer.render(scene, camera);
  };

  let running = false;
  let before = 0;
  const tick = (now: number) => {
    if (!running) return;
    requestAnimationFrame(tick);
    const dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    draw(dt);
  };
  build();
  const observer = new ResizeObserver(build);
  if (!view.still) observer.observe(host);

  return {
    canvas,
    /** the visitor has read down to this height of the strip, in pixels */
    readTo(y: number) {
      const z = y / cell - PAD;
      let s = 0;
      for (const p of path) if (p.z <= z) s = p.s;
      want = s;
    },
    start() {
      if (running) return;
      running = true;
      before = performance.now();
      requestAnimationFrame(tick);
    },
    stop() {
      running = false;
    },
    still(y: number) {
      this.readTo(y);
      for (let i = 0; i < 900; i++) move(1 / 60);
      draw(1 / 60);
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, cell, steps: path.length };
    },
  };
}
