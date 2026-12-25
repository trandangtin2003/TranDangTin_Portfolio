import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  Group,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  LineSegments,
  Mesh,
  NoColorSpace,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RedFormat,
  Scene,
  Texture,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { gem, part, penguin, rat, stones, wallPicture, type V3 } from './figures';
import { COLS, CONE, Game, ROWS, SIGHT, type Cell, type GameEvent } from './maze';
import * as glsl from './shaders';
import { clamp, commonUniforms, Lamp, letterN, letterT, mix, painter, raise, shadowMask, stageUniforms, type Box } from './stage';

const X0 = -COLS / 2;
const Z0 = -4.8;
const { LAMPS, RAYS } = glsl;
const FAR = 24;
/** how far the back wall stands behind the letters */
const WALL = 3.1;
const Q = Math.PI / 2;

export type View = {
  still?: boolean;
  onEvent?: (event: GameEvent | 'taken' | 'left', game: Game) => void;
  onFrame?: (info: { labels: { x: number; y: number; on: boolean; key: string }[]; game: Game }) => void;
};

export async function createScene(host: HTMLElement, files: { face: string; normals: string; heights: string }, view: View = {}) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: view.still });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(new Color(12 / 255, 23 / 255, 27 / 255));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const load = (src: string) =>
    new Promise<HTMLImageElement>((done, fail) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = fail;
      image.src = src;
    });
  const [faceImage, normalImage, heightImage] = await Promise.all([load(files.face), load(files.normals), load(files.heights)]);
  const picture = (image: HTMLImageElement) => {
    const t = new Texture(image);
    t.colorSpace = NoColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };

  const game = new Game(5);
  const { maze } = game;

  /* ---------- light data shared by every surface ---------- */
  const rays = new Float32Array(RAYS * LAMPS);
  const raysTexture = new DataTexture(rays, RAYS, LAMPS, RedFormat, FloatType);
  const U = commonUniforms();
  U.uRays.value = raysTexture;
  U.uWalls.value = wallPicture(maze);
  const S = stageUniforms();
  S.uA.value = picture(faceImage);
  S.uN.value = picture(normalImage);
  S.uH.value = picture(heightImage);
  const material = painter(U, S);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 80);
  scene.add(camera);

  /* ---------- maze ---------- */
  {
    const ground = new Mesh(new PlaneGeometry(COLS, ROWS).rotateX(-Q), material(glsl.floor(X0, Z0)));
    ground.position.set(0, 0, Z0 + ROWS / 2);
    scene.add(ground);
    scene.add(stones(maze, X0, Z0, material(glsl.wall, { many: true })));
  }

  const flash = { value: 0 };
  const hero = new Mesh(penguin(), material(glsl.figure, { colors: true, own: { uFlash: flash } }));
  const ratShape = rat();
  const plain = material(glsl.figure, { colors: true, own: { uFlash: { value: 0 } } });
  const rats = game.rats.map(() => new Mesh(ratShape, plain));
  const gemShape = gem();
  const gems = game.artifacts.map(() => new Mesh(gemShape, plain));
  const gate = new Mesh(part(new TorusGeometry(0.42, 0.05, 10, 36), [1.5, 1.75, 1.95]), plain);
  for (const m of [hero, ...rats, ...gems, gate]) {
    m.rotation.order = 'YXZ';
    scene.add(m);
  }

  const boards: Mesh[] = [];
  const glow = (size: number, color: V3) => {
    const m = new Mesh(new PlaneGeometry(size, size), material(glsl.glow, { clear: true, add: true, own: { uC: { value: new Vector3(...color) } } }));
    m.renderOrder = 4;
    boards.push(m);
    scene.add(m);
    return m;
  };
  const lantern = [glow(3.4, [0.62, 0.28, 0.08]), glow(0.9, [1, 0.72, 0.4])];
  const eyes = rats.map(() => [glow(0.5, [0.9, 0.09, 0.045]), glow(0.5, [0.9, 0.09, 0.045])]);
  const shine = gems.map(() => glow(1.7, [0.06, 0.52, 0.3]));
  const gateGlow = glow(2.4, [0.2, 0.42, 0.62]);

  const mists = (
    [
      [0.35, -7.2, 3.4, 0.5, false],
      [-0.02, -4.9, 1.9, 1.0, true],
    ] as const
  ).map(([y, z, h, k, top]) => {
    const m = new Mesh(new PlaneGeometry(40, h), material(glsl.mist(top, k), { clear: true, over: top }));
    m.position.set(0, y, z);
    m.renderOrder = top ? 3 : 2;
    scene.add(m);
    return m;
  });

  /* ---------- lines of the Scene view, only visible in the lens ---------- */
  const MAX = 6000;
  const linePoints = new Float32Array(MAX * 3);
  const lineColors = new Float32Array(MAX * 3);
  const lineShape = new BufferGeometry();
  lineShape.setAttribute('position', new BufferAttribute(linePoints, 3).setUsage(DynamicDrawUsage));
  lineShape.setAttribute('color', new BufferAttribute(lineColors, 3).setUsage(DynamicDrawUsage));
  const lines = new LineSegments(lineShape, material(glsl.line, { colors: true, clear: true, over: true }));
  lines.frustumCulled = false;
  lines.renderOrder = 9;
  scene.add(lines);
  let used = 0;
  const seg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: V3, thick = true) => {
    for (const k of thick ? [-0.012, 0, 0.012] : [0]) {
      if (used + 2 > MAX) return;
      linePoints.set([ax + k, ay, az + k, bx + k, by, bz + k], used * 3);
      lineColors.set([...c, ...c], used * 3);
      used += 2;
    }
  };
  const capsule = (x: number, z: number, r: number, h: number) => {
    const c: V3 = [0.45, 1, 0.5];
    for (const y of [0, h / 2, h])
      for (let i = 0; i < 24; i++)
        seg(
          x + Math.cos((i / 24) * 6.2832) * r,
          y,
          z + Math.sin((i / 24) * 6.2832) * r,
          x + Math.cos(((i + 1) / 24) * 6.2832) * r,
          y,
          z + Math.sin(((i + 1) / 24) * 6.2832) * r,
          c,
          false,
        );
    for (let i = 0; i < 4; i++) seg(x + Math.cos(i * Q) * r, 0, z + Math.sin(i * Q) * r, x + Math.cos(i * Q) * r, h, z + Math.sin(i * Q) * r, c, false);
  };
  const drawLines = () => {
    used = 0;
    capsule(X0 + game.hero.x, Z0 + game.hero.z, 0.36, 1);
    const trail = (x: number, z: number, walk: Cell[], c: V3) => {
      let [px, pz] = [x, z];
      for (const [wc, wr] of walk) {
        seg(X0 + px, 0.06, Z0 + pz, X0 + wc + 0.5, 0.06, Z0 + wr + 0.5, c);
        [px, pz] = [wc + 0.5, wr + 0.5];
      }
    };
    trail(game.hero.x, game.hero.z, game.hero.walk, [0.5, 0.95, 1]);
    game.rats.forEach((q, i) => {
      capsule(X0 + q.x, Z0 + q.z, 0.44, 1.2);
      trail(q.x, q.z, q.walk, [1, 0.86, 0.2]);
      if (q.state === 'dizzy') return;
      let last: V3 = [X0 + q.x, 0.08, Z0 + q.z];
      for (let k = 0; k <= 22; k++) {
        const a = q.a - CONE[i] + (2 * CONE[i] * k) / 22;
        const t = maze.ray(q.x, q.z, a, SIGHT[i]);
        const at: V3 = [X0 + q.x + Math.cos(a) * t, 0.08, Z0 + q.z + Math.sin(a) * t];
        seg(...last, ...at, [1, 0.32, 0.26]);
        last = at;
      }
      seg(...last, X0 + q.x, 0.08, Z0 + q.z, [1, 0.32, 0.26]);
    });
    lineShape.setDrawRange(0, used);
    lineShape.attributes.position.needsUpdate = lineShape.attributes.color.needsUpdate = true;
  };

  /* ---------- the stage, fixed to the camera ---------- */
  const stage = new Group();
  camera.add(stage);
  stage.position.z = -FAR;
  const letterMaterial = material(glsl.letter, { stage: true });
  const himMaterial = material(glsl.him, { stage: true, clear: true });
  const backMaterial = material(glsl.backdrop, { stage: true });
  const haloMaterial = material(glsl.halo, { stage: true, clear: true, add: true, over: true });
  const lamp = new Lamp(material, S);
  /* the shadows on his face, small and soft, drawn before the picture */
  const eclipse = new WebGLRenderTarget(200, 226, { depthBuffer: false });
  const eclipseScene = new Scene();
  eclipseScene.add(new Mesh(new PlaneGeometry(1, 1), material(glsl.eclipse, { stage: true, over: true })));
  const eclipseCamera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1);
  S.uE.value = eclipse.texture;
  let frame = { w: 1, h: 1, tall: false };

  const buildStage = () => {
    for (const child of [...stage.children]) {
      if (child instanceof Mesh && child !== lamp.tube && child !== lamp.cable) child.geometry.dispose();
      stage.remove(child);
    }
    const { w, h, tall } = frame;
    const top = tall ? 0.7 * h : 0.6 * h;
    const height = tall ? 0.74 * h : 1.06 * h;
    const T: Box = tall
      ? { x: -0.975 * w, y: top, w: 0.6 * w, h: height, stem: 0.24 * w, bar: 0.12 * h }
      : { x: -0.945 * w, y: top, w: 0.745 * w, h: height, stem: 0.27 * w, bar: 0.32 * h };
    const N: Box = tall ? { x: 0.385 * w, y: top, w: 0.59 * w, h: height, stem: 0.2 * w } : { x: 0.205 * w, y: top, w: 0.745 * w, h: height, stem: 0.245 * w };
    const outlines = [letterT(T), letterN(N)];
    for (const shape of outlines) stage.add(new Mesh(raise(shape, 1.5), letterMaterial));
    stage.add(new Mesh(new PlaneGeometry(w * 2.6, h * 2.6).translate(0, 0, -WALL), backMaterial));

    /* him: the letter Í, hair level with the letters */
    const tallness = tall ? 0.76 * h : 1.1 * h;
    const wide = (tallness * faceImage.width) / faceImage.height;
    const headTop = top - 0.01 * h;
    const y = headTop + tallness * (38 / 860) - tallness / 2;
    const me = new Mesh(new PlaneGeometry(wide, tallness).translate(0, y, 0.9), himMaterial);
    me.renderOrder = 1;
    /* the height map spans 255 of the 1180 pixels his picture is tall */
    S.uMe.value.set(wide, tallness, (tallness * 255) / 1180, y);
    stage.add(me);

    /* the wall runs into the dark ceiling, evenly, so the menu can be read; the lamp is not touched by it */
    S.uRoof.value.set(1.124 * h, 0.444 * h);
    S.uFrame.value.set(w * 1.25, h * 1.25);
    S.uMask.value?.dispose();
    S.uMask.value = shadowMask(outlines, S.uFrame.value, { image: faceImage, x: -wide / 2, y: y + tallness / 2, w: wide, h: tallness });

    /* the accent */
    lamp.place = tall
      ? { x: -0.03 * w, y: 0.806 * h, length: 0.38 * w, thick: 0.074 * w, tilt: 0.56, top: h * 1.3 }
      : {
          /* on a small laptop the menu is closer to the middle, so the lamp makes room */
          x: (-0.035 - Math.max(0, 1180 - host.clientWidth) * 0.00026) * w,
          y: 0.782 * h,
          length: Math.min(0.24 * w, 0.4 * h),
          thick: Math.min(0.046 * w, 0.077 * h),
          tilt: 0.56,
          top: h * 1.3,
        };
    const cover = new Mesh(new PlaneGeometry(w * 2.6, h * 2.6).translate(0, 0, 1.5), haloMaterial);
    cover.renderOrder = 2;
    stage.add(lamp.tube, lamp.cable, cover);
  };

  /* ---------- size and camera ---------- */
  const at = new Vector3();
  let look = { h: 8.6, z: 10.2, pitch: 0.42, fov: 32 };
  let poses = [look, look];
  let near = 0;
  let camX = 0;
  let ratio = 1;
  let ceiling = 2;
  const size = { w: 0, h: 0 };
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || (w === size.w && h === size.h)) return;
    size.w = w;
    size.h = h;
    const tall = w / h < 0.8;
    poses = tall
      ? [
          { h: 9.4, z: 9.9, pitch: 0.602, fov: 46 },
          { h: 9.8, z: 8.2, pitch: 0.8, fov: 46 },
        ]
      : [
          { h: 8.6, z: 10.2, pitch: 0.408, fov: 32 },
          { h: 9.8, z: 9.0, pitch: 0.7, fov: 32 },
        ];
    ceiling = Math.min(devicePixelRatio || 1, tall ? 1.75 : 2);
    ratio = Math.min(ratio || ceiling, ceiling);
    if (!view.still) ratio = ceiling;
    applyRatio();
    frame = { h: FAR * Math.tan((poses[0].fov * Math.PI) / 360), w: 0, tall };
    frame.w = (frame.h * w) / h;
    buildStage();
  };
  const applyRatio = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h);
    U.uRes.value.set(size.w * ratio, size.h * ratio);
    U.uTaps.value = ratio < 1.3 && size.w < 700 ? 1 : 2;
  };
  const placeCamera = (dt: number) => {
    const [a, b] = poses;
    const k = near * near * (3 - 2 * near);
    look = { h: mix(a.h, b.h, k), z: mix(a.z, b.z, k), pitch: mix(a.pitch, b.pitch, k), fov: mix(a.fov, b.fov, k) };
    const reach = frame.tall ? 11 : 6.4;
    const want = clamp(X0 + game.hero.x, -reach, reach);
    camX = dt > 0 ? camX + (want - camX) * (1 - Math.exp(-dt / 0.35)) : want;
    camera.fov = look.fov;
    camera.aspect = size.w / size.h;
    camera.position.set(camX, look.h, look.z);
    camera.rotation.set(-look.pitch, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    stage.position.y = k * frame.h * 0.42;
    /* whoever plays gets the dark: the lamp and the red set go out, the lantern stays */
    U.uWarm.value = S.uSet.value = Math.max(0, 1 - k * 1.5);
    const edge = at.set(camX, 0.4, Z0).project(camera).y * frame.h;
    S.uGround.value = edge - stage.position.y + (frame.tall ? 0.03 : 0.02) * frame.h;
    for (const m of [...boards, ...mists]) m.quaternion.copy(camera.quaternion);
    for (const m of mists) m.position.x = camX;
  };

  /* ---------- one frame ---------- */
  const local = (o: Object3D, x: number, y: number, z: number) => at.set(x, y, z).applyMatrix4(o.matrixWorld);
  const lampAt = (i: number, p: Vector3, reach: number, color: V3, power: number, dir?: number, cone = 0) => {
    U.uLp.value[i].set(p.x, p.y, p.z, reach);
    U.uLc.value[i].set(...color, power);
    U.uLd.value[i].set(dir === undefined ? 0 : Math.cos(dir), dir === undefined ? 0 : Math.sin(dir), Math.cos(cone), dir === undefined ? 0 : 1);
    if (power < 0.01) return;
    const gx = clamp(p.x - X0, 0.02, COLS - 0.02);
    const gz = clamp(p.z - Z0, 0.02, ROWS - 0.02);
    for (let j = 0; j < RAYS; j++) rays[i * RAYS + j] = maze.ray(gx, gz, ((j + 0.5) / RAYS) * Math.PI * 2, reach);
  };
  const toStage = (p: Vector3) => at.copy(p).project(camera).x * frame.w;
  let clock = 0;
  let gateSize = 0;
  const gemPlace = game.artifacts.map(() => new Vector3());

  const pose = (dt: number) => {
    clock += dt;
    U.uT.value = clock;
    const { hero: h } = game;
    const waddle = h.pace * 5.2;
    hero.position.set(X0 + h.x, Math.abs(Math.sin(waddle)) * 0.05, Z0 + h.z);
    hero.rotation.set(0, Q - h.a, Math.sin(waddle) * 0.13);
    flash.value = h.safe > 0 && game.time > 1.6 ? (0.5 + 0.5 * Math.sin(clock * 16)) * 0.6 : 0;
    hero.updateMatrixWorld();
    const flicker = 1 + 0.05 * Math.sin(clock * 9) + 0.04 * Math.sin(clock * 23 + 1);
    const wick = local(hero, 0.5, 0.46, 0.27).clone();
    lampAt(0, wick, game.artifacts[0].held ? 7.4 : 6.2, [3.1 * flicker, 1.42 * flicker, 0.44 * flicker], 1);
    for (const m of lantern) m.position.copy(wick);
    let alarm = 0;
    let alarmX = 0;
    game.rats.forEach((q, i) => {
      const m = rats[i];
      const hop = q.pace * (q.state === 'chase' ? 6 : 5);
      m.position.set(X0 + q.x, Math.abs(Math.sin(hop)) * (q.state === 'chase' ? 0.09 : 0.03), Z0 + q.z);
      m.rotation.set(q.state === 'chase' ? 0.1 : 0, Q - q.a, Math.sin(hop) * 0.06);
      m.updateMatrixWorld();
      const awake = q.state === 'dizzy' ? 0.12 : 1;
      const hot = q.state === 'chase' ? 1 : 0.5;
      lampAt(1 + i, local(m, 0, 0.62, 0.3).clone(), SIGHT[i], [3 * hot, 0.24 * hot, 0.1 * hot], awake, q.a, CONE[i]);
      eyes[i].forEach((g, s) => {
        g.position.copy(local(m, s ? -0.095 : 0.095, 0.875, 0.42));
        g.scale.setScalar(mix(0.6, 1.15, hot) * awake);
      });
      if (q.sees) {
        const x = toStage(m.position);
        if (Math.abs(x) < frame.w) [alarm, alarmX] = [alarm + 1, x];
      }
    });
    game.artifacts.forEach((item, i) => {
      const home = at.set(X0 + item.cell[0] + 0.5, 0.46 + Math.sin(clock * 2 + i) * 0.05, Z0 + item.cell[1] + 0.5).clone();
      if (item.held) {
        const a = clock * 2.6 + i * 2.1;
        home.set(hero.position.x + Math.cos(a) * 0.42, 1.36 + Math.sin(clock * 3 + i) * 0.05, hero.position.z + Math.sin(a) * 0.42);
      }
      gemPlace[i].lerp(home, dt > 0 ? 1 - Math.exp(-dt * 9) : 1);
      gems[i].position.copy(gemPlace[i]);
      gems[i].scale.setScalar(item.held ? 0.55 : 1);
      gems[i].rotation.y = clock * 1.4 + i;
      shine[i].position.copy(gemPlace[i]);
      shine[i].scale.setScalar(item.held ? 0.45 : 1);
      lampAt(4 + i, gemPlace[i], 2.4, [0.1, 1.35, 0.8], item.held ? 0 : 1);
    });
    gateSize += ((game.exitOpen ? 1 : 0) - gateSize) * (1 - Math.exp(-dt * 6));
    gate.position.set(X0 + game.exit[0] + 0.5, 0.55, Z0 + game.exit[1] + 0.5);
    gate.scale.setScalar(Math.max(gateSize, 0.001));
    gate.rotation.y = clock * 0.8;
    gateGlow.position.copy(gate.position);
    gateGlow.scale.setScalar(Math.max(gateSize, 0.001));
    lampAt(7, gate.position, 3.4, [0.7, 1.35, 1.9], gateSize);
    raysTexture.needsUpdate = true;

    lamp.swing(dt, clock);
    lamp.hang();
    const heat = S.uFire.value;
    heat.set(toStage(wick), 1.15 * flicker);
    const red = S.uAlarm.value;
    if (alarm) red.x += (alarmX - red.x) * (red.y < 0.05 ? 1 : 1 - Math.exp(-dt * 8));
    red.y += ((alarm ? 1.3 : 0) - red.y) * (1 - Math.exp(-dt * 5));
  };

  /* ---------- the lens ---------- */
  const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0 };
  const setLens = (dt: number) => {
    const k = dt > 0 ? 1 - Math.exp(-dt * 14) : 1;
    lens.x += (lens.tx - lens.x) * k;
    lens.y += (lens.ty - lens.y) * k;
    lens.r += (lens.tr - lens.r) * (dt > 0 ? 1 - Math.exp(-dt * 7) : 1);
    if (lens.r < 1.5 && lens.tr === 0) lens.r = 0;
    U.uLens.value.set(lens.x * ratio, (size.h - lens.y) * ratio, lens.r * ratio);
  };

  let drawn = 0;
  const draw = () => {
    lines.visible = lens.r > 0;
    if (lines.visible) drawLines();
    /* the shadows on his face follow a slow lamp: every other frame is enough, and none in the dark */
    if (S.uSet.value > 0 && (view.still || drawn++ % 2 === 0)) {
      renderer.setRenderTarget(eclipse);
      renderer.render(eclipseScene, eclipseCamera);
      renderer.setRenderTarget(null);
    }
    renderer.render(scene, camera);
    if (!view.onFrame) return;
    const spot = (o: Object3D, y: number, key: string) => {
      const p = at.copy(o.position).setY(y).project(camera);
      const x = (p.x * 0.5 + 0.5) * size.w;
      const v = (-p.y * 0.5 + 0.5) * size.h;
      return { x, y: v, key, on: lens.r > 20 && Math.hypot(x - lens.x, v - lens.y) < lens.r + 6 };
    };
    view.onFrame({ game, labels: [...rats.map((m, i) => spot(m, 1.42, game.rats[i].sees ? 'sees' : game.rats[i].state)), spot(hero, 1.2, 'player')] });
  };

  /* ---------- the loop: fixed steps for the rules, quality that steps down by itself ---------- */
  let running = false;
  let handle = 0;
  let before = 0;
  let rest = 0;
  let slow = 0;
  let frames = 0;
  const tick = (now: number) => {
    if (!running) return;
    handle = requestAnimationFrame(tick);
    const dt = Math.min((now - before) / 1000, 0.1);
    before = now;
    rest += dt;
    while (rest >= 1 / 60) {
      game.step(1 / 60);
      rest -= 1 / 60;
    }
    for (const e of game.events.splice(0)) view.onEvent?.(e, game);
    near += ((game.played ? 1 : 0) - near) * (1 - Math.exp(-dt * 4));
    placeCamera(dt);
    pose(dt);
    setLens(dt);
    draw();
    if (++frames > 20 && dt < 0.1) {
      slow = slow * 0.95 + dt * 1000 * 0.05;
      if (slow > 21 && ratio > 0.75 && frames > 60) {
        ratio = Math.max(0.75, ratio * 0.82);
        frames = 21;
        slow = 16;
        applyRatio();
      }
    }
  };
  const start = () => {
    if (running) return;
    running = true;
    before = performance.now();
    frames = 0;
    handle = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(handle);
  };

  /* the first picture of the page shows second 2.6: go on from there */
  if (!view.still) for (let i = 0; i < 156; i++) game.step(1 / 60);
  game.events.length = 0;
  resize();
  placeCamera(0);
  pose(0);
  const observer = new ResizeObserver(() => {
    resize();
    placeCamera(0);
  });
  if (!view.still) observer.observe(host);

  const plane = new Plane(new Vector3(0, 1, 0), 0);
  const caster = new Raycaster();
  const point = new Vector2();
  const hit = new Vector3();

  return {
    canvas,
    game,
    start,
    stop,
    lens,
    /** the maze cell under a point of the picture, if there is one */
    cell(x: number, y: number): Cell | null {
      point.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
      caster.setFromCamera(point, camera);
      if (!caster.ray.intersectPlane(plane, hit)) return null;
      const c = Math.floor(hit.x - X0);
      const r = Math.floor(hit.z - Z0);
      return c >= 0 && r >= 0 && c < COLS && r < ROWS ? [c, r] : null;
    },
    push(v: number) {
      lamp.push(v);
    },
    paint: S.uPaint.value,
    /** for stills and tests: run the game to a second and draw it once */
    still(
      seconds: number,
      options: {
        play?: boolean;
        swing?: number;
        lens?: [number, number, number];
        ratio?: number;
        grain?: number;
        camera?: [x: number, y: number, z: number, down: number, angle: number];
        maze?: boolean;
      } = {},
    ) {
      stop();
      ratio = options.ratio ?? ratio;
      U.uGrain.value = options.grain ?? 1;
      applyRatio();
      for (let i = 0; i < seconds * 60; i++) game.step(1 / 60);
      near = options.play ? 1 : 0;
      placeCamera(0);
      if (options.maze === false) for (const o of scene.children) o.visible = o === camera;
      if (options.camera) {
        const [x, y, z, down, angle] = options.camera;
        camera.position.set(x, y, z);
        camera.rotation.x = -down;
        camera.fov = angle;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        for (const m of boards) m.quaternion.copy(camera.quaternion);
        for (const m of mists) m.visible = false;
      }
      gemPlace.forEach((p, i) => p.set(X0 + game.artifacts[i].cell[0] + 0.5, 0.46, Z0 + game.artifacts[i].cell[1] + 0.5));
      for (let i = 0; i < 90; i++) pose(1 / 60);
      lamp.angle = options.swing ?? 0;
      lamp.speed = 0;
      lamp.hang();
      if (options.lens) [lens.tx, lens.ty, lens.tr] = options.lens;
      setLens(0);
      draw();
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}
