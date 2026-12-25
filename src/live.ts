import type { Game, GameEvent } from './scene/maze';
import { createScene } from './scene/scene';
import { createStrip } from './scene/strip';
import { createWall } from './scene/wall';

type Motion = { on: boolean; follow(f: (on: boolean) => void): void };
type Watch = (el: Element, f: (seen: boolean) => void, options?: IntersectionObserverInit) => IntersectionObserver;
type Loop = { start(): void; stop(): void };

const $ = <T extends HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q);
const $$ = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const root = document.documentElement;

export function start(motion: Motion, watch: Watch) {
  /** A scene only runs while it is on screen and motion is on. */
  const alive = (el: Element, scene: Loop) => {
    let seen = false;
    const check = () => (seen && motion.on ? scene.start() : scene.stop());
    watch(el, (s) => ((seen = s), check()));
    motion.follow(check);
  };
  hero(alive);
  const strip = $('[data-strip]')!;
  once(watch, strip, () => career(strip, alive));
  /* on a phone the last wall stays a picture: he is in it */
  for (const el of $$('[data-lamp]')) if (innerWidth > 760 || el.id !== 'contact') once(watch, el, () => lamp(el, alive));
}

type Alive = (el: Element, scene: Loop) => void;
const once = (watch: Watch, el: Element, f: () => void) => {
  const o = watch(
    el,
    (seen) => {
      if (!seen) return;
      o.disconnect();
      f();
    },
    { rootMargin: '70% 0px' },
  );
};

/* ---------- first screen ---------- */

const NAMES: Record<string, string> = {
  sees: 'Rat  CHASE\nsees the player',
  chase: 'Rat  CHASE',
  patrol: 'Rat  PATROL',
  search: 'Rat  SEARCH',
  dizzy: 'Rat  STUNNED',
  player: 'Player',
};

async function hero(alive: Alive) {
  const section = $('[data-hero]')!;
  const host = $('.hero-picture', section)!;
  const hud = $('[data-hud]', section)!;
  const word = $('[data-word]', hud)!;
  const time = $('[data-time]', hud)!;
  const stones = [...hud.querySelectorAll('.gems .icon')];
  const lensButton = $('[data-lens]', section)!;
  const tags = [0, 1, 2, 3].map(() => {
    const e = document.createElement('div');
    e.className = 'tag';
    e.hidden = true;
    host.append(e);
    return e;
  });
  let pinned = false;
  let intro = true;
  let idle = 0;
  let held = 0;
  const say = (text: string) => (word.textContent = text);
  const help = () => say((matchMedia('(pointer: coarse)').matches ? hud.dataset.tap : hud.dataset.keys)!);

  const scene = await createScene(
    host,
    { face: '/media/tin.webp', normals: '/media/tin-n.webp', heights: '/media/tin-h.webp' },
    {
      onFrame({ labels, game }) {
        /* two names never lie on top of each other: the one behind moves up */
        const taken: { x: number; y: number; w: number; h: number }[] = [];
        const order = labels.map((_, i) => i).sort((a, b) => labels[b].y - labels[a].y);
        for (const i of order) {
          const l = labels[i];
          const e = tags[i];
          if (e.hidden === l.on) e.hidden = !l.on;
          if (!l.on) continue;
          const rows = NAMES[l.key].split('\n').slice(0, innerWidth > 760 ? 2 : 1);
          const text = rows.join('\n');
          if (e.textContent !== text) e.textContent = text;
          const box = { x: l.x, y: l.y, w: Math.max(...rows.map((r) => r.length)) * 7.4, h: rows.length * 16 };
          for (const t of taken) if (Math.abs(t.x - box.x) < (t.w + box.w) / 2 && box.y > t.y - t.h && box.y - box.h < t.y) box.y = t.y - t.h - 2;
          taken.push(box);
          e.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px) translate(-50%, -100%)`;
        }
        /* on a phone, and for the first two seconds, the lens stays with the penguin */
        if (pinned || intro) Object.assign(scene.lens, { tx: labels[3].x, ty: labels[3].y + (innerWidth > 760 ? 26 : -8) });
        if (!game.played) return;
        if (game.over <= 0) time.textContent = game.time.toFixed(1);
        if (performance.now() > idle) leave();
      },
      onEvent(event, game) {
        const lost = game.heldCount < held;
        held = game.heldCount;
        tally(game);
        if (!game.played) return;
        if (event === 'caught') say((lost ? hud.dataset.caught : hud.dataset.bumped)!);
        else if (event === 'exit') say(hud.dataset.gate!);
        else if (event === 'round') help();
        else if (event === 'won') won(game);
      },
    },
  );
  const { game, canvas, lens } = scene;
  const tally = (g: Game) => stones.forEach((s, i) => s.classList.toggle('is-held', i < g.heldCount));

  const won = (g: Game) => {
    let best = g.time;
    try {
      best = Math.min(best, Number(localStorage.getItem('best')) || Infinity);
      localStorage.setItem('best', String(best));
    } catch {
      /* no storage, no record */
    }
    idle = performance.now() + 14000;
    say(`${hud.dataset.won} ${hud.dataset.best}: ${best.toFixed(1)} ${hud.dataset.seconds}. ${hud.dataset.again}.`);
  };
  const busy = () => (idle = performance.now() + 8000);
  const enter = () => {
    busy();
    if (game.played) return;
    game.begin();
    intro = false;
    if (!pinned) lens.tr = 0;
    hud.hidden = false;
    root.classList.add('is-playing');
    help();
  };
  const leave = () => {
    if (!game.played) return;
    game.played = false;
    game.turn([0, 0]);
    down.clear();
    const focused = hud.contains(document.activeElement);
    hud.hidden = true;
    root.classList.remove('is-playing');
    if (focused) $('[data-play]', section)!.focus({ preventScroll: true });
  };

  /* mouse: the lens follows, the lamp swings, a click sends the penguin */
  let lastX = 0;
  const touchy = (e: Event) => (e.target as Element).closest('a, button, .hud');
  const radius = () => Math.min(Math.max(96, Math.min(168, innerWidth * 0.108)), innerHeight * (innerWidth > innerHeight * 0.8 ? 0.19 : 0.115));
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const box = section.getBoundingClientRect();
    const x = e.clientX - box.left;
    scene.push((x - lastX) * 0.0022);
    lastX = x;
    if (pinned || game.played) return;
    intro = false;
    if (lens.tr === 0 && lens.r < 2) Object.assign(lens, { x, y: e.clientY - box.top });
    lens.tx = x;
    lens.ty = e.clientY - box.top;
    lens.tr = (e.target as Element).closest('a, button, .who, .live') ? 0 : radius();
  });
  section.addEventListener('pointerleave', () => !pinned && !intro && (lens.tr = 0));
  section.addEventListener('click', (e) => {
    if (touchy(e)) return;
    const box = section.getBoundingClientRect();
    const cell = scene.cell(e.clientX - box.left, e.clientY - box.top);
    if (!cell) return;
    enter();
    game.turn([0, 0]);
    game.goTo(cell);
  });
  /* the text goes away while playing, so the focus has to move with it */
  const playButton = $('[data-play]', section)!;
  const leaveButton = $('[data-leave]', section)!;
  playButton.addEventListener('click', () => {
    enter();
    leaveButton.focus();
  });
  leaveButton.addEventListener('click', leave);
  lensButton.addEventListener('click', () => {
    pinned = !pinned;
    intro = false;
    lens.tr = pinned ? radius() : 0;
    lensButton.setAttribute('aria-pressed', String(pinned));
    $('[data-label]', lensButton)!.textContent = (pinned ? lensButton.dataset.on : lensButton.dataset.off)!;
  });

  const KEYS: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    KeyW: [0, -1],
    KeyS: [0, 1],
    KeyA: [-1, 0],
    KeyD: [1, 0],
  };
  const down = new Set<string>();
  addEventListener('keydown', (e) => {
    if (!game.played || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') return leave();
    if (!KEYS[e.code]) return;
    e.preventDefault();
    busy();
    down.delete(e.code);
    down.add(e.code);
    game.hero.walk = game.hero.walk.slice(0, 1);
    if (!e.repeat) game.turn(KEYS[e.code]);
  });
  addEventListener('keyup', (e) => {
    if (!down.delete(e.code)) return;
    const last = [...down].pop();
    game.turn(last ? KEYS[last] : [0, 0]);
  });
  addEventListener('scroll', () => game.played && section.getBoundingClientRect().bottom < innerHeight * 0.45 && leave(), { passive: true });

  canvas.addEventListener('webglcontextlost', () => root.classList.remove('is-3d', 'is-playing'));
  root.classList.add('is-3d');
  alive(section, scene);
  /* open the lens once by itself: this is how a visitor learns it is there */
  setTimeout(() => {
    const words = $('.who', section)!.getBoundingClientRect();
    const free = lens.tx - radius() > words.right || lens.ty + radius() < words.top;
    if (intro && free) lens.tr = radius();
  }, 900);
  setTimeout(() => {
    if (!intro) return;
    intro = false;
    lens.tr = 0;
  }, 3800);
  if (import.meta.env.DEV) Object.assign(window, { heroScene: scene });
}
export type { GameEvent };

/* ---------- work experience: the penguin walks from job to job ---------- */

async function career(host: HTMLElement, alive: Alive) {
  const jobs = $$('[data-job]');
  const marks = () => {
    const top = host.getBoundingClientRect().top;
    return jobs.map((j) => $('.when', j)!.getBoundingClientRect().top - top + (innerWidth > 1400 ? 26 : 14));
  };
  const strip = await createStrip(host, marks, { cols: innerWidth > 760 ? 3 : 2, onReach: (i) => jobs[i].classList.add('is-reached') });
  const read = () => strip.readTo(innerHeight * 0.6 - host.getBoundingClientRect().top);
  addEventListener('scroll', read, { passive: true });
  read();
  alive(host, strip);
}

/* ---------- the painted walls: the lamp follows the visitor ---------- */

async function lamp(section: HTMLElement, alive: Alive) {
  const host = $('[data-wall]', section)!;
  const small = innerWidth <= 760;
  const skills = host.dataset.wall === 'skills';
  const wall = await createWall(host, section, { lampX: skills ? 0.42 : 0, lampY: small ? 96 : 128, ...(skills ? { follow: 0.8 } : { follow: 0.12, power: 1.7 }) });
  section.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && wall.aim((e.clientX / innerWidth) * 2 - 1));
  const glide = () => {
    if (matchMedia('(hover: hover)').matches) return;
    const box = host.getBoundingClientRect();
    const way = (innerHeight - box.top) / (innerHeight + box.height);
    wall.aim(small ? 0.75 - way * 0.6 : way * 2.4 - 1.2);
  };
  addEventListener('scroll', glide, { passive: true });
  alive(host, wall);
  host.classList.add('is-live');
}
