/**
 * The maze behind the first screen: walls, sight, path finding and the rules of the chase.
 * No drawing in here, so bots can play it in Node.
 */
export const COLS = 27;
export const ROWS = 9;
export type Cell = [c: number, r: number];
type Pt = { x: number; z: number };

export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const SIDES: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class Maze {
  private e: number[][] = [];
  private s: number[][] = [];

  constructor(
    seed: number,
    readonly cols = COLS,
    readonly rows = ROWS,
    start: Cell = [13, 6],
  ) {
    const rnd = random(seed);
    for (let c = 0; c < cols; c++) {
      this.e.push(Array(rows).fill(1));
      this.s.push(Array(rows).fill(1));
    }
    const seen = new Set([start.join()]);
    const stack: Cell[] = [start];
    while (stack.length) {
      const [c, r] = stack[stack.length - 1];
      /* sideways twice as often: long corridors, because the screen is wide */
      const next = [
        [1, 0],
        [-1, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([x, y]) => [c + x, r + y] as Cell)
        .filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(`${a},${b}`));
      if (!next.length) {
        stack.pop();
        continue;
      }
      const [a, b] = next[(rnd() * next.length) | 0];
      if (a !== c) this.e[Math.min(a, c)][r] = 0;
      else this.s[c][Math.min(b, r)] = 0;
      seen.add(`${a},${b}`);
      stack.push([a, b]);
    }
    /* a third of the walls goes, so there is always a way around */
    for (let c = 0; c < cols - 1; c++)
      for (let r = 0; r < rows - 1; r++) {
        if (rnd() < 0.36) this.e[c][r] = 0;
        if (rnd() < 0.36) this.s[c][r] = 0;
      }
  }

  wallE = (c: number, r: number) => (c < 0 || c >= this.cols - 1 || r < 0 || r >= this.rows ? 1 : this.e[c][r]);
  wallS = (c: number, r: number) => (r < 0 || r >= this.rows - 1 || c < 0 || c >= this.cols ? 1 : this.s[c][r]);
  free = (c: number, r: number, dx: number, dz: number) => (dx > 0 ? !this.wallE(c, r) : dx < 0 ? !this.wallE(c - 1, r) : dz > 0 ? !this.wallS(c, r) : !this.wallS(c, r - 1));

  /** How far you can look from a point in a direction before a wall is in the way. Lamps and eyes use the same rays. */
  ray(px: number, pz: number, angle: number, max: number) {
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    let c = Math.floor(px);
    let r = Math.floor(pz);
    const sx = dx > 0 ? 1 : -1;
    const sz = dz > 0 ? 1 : -1;
    const ix = Math.abs(1 / dx);
    const iz = Math.abs(1 / dz);
    let tx = (dx > 0 ? c + 1 - px : px - c) * ix;
    let tz = (dz > 0 ? r + 1 - pz : pz - r) * iz;
    for (;;) {
      if (tx < tz) {
        if (tx > max) return max;
        if (this.wallE(sx > 0 ? c : c - 1, r)) return tx;
        c += sx;
        tx += ix;
      } else {
        if (tz > max) return max;
        if (this.wallS(c, sz > 0 ? r : r - 1)) return tz;
        r += sz;
        tz += iz;
      }
    }
  }

  /** Cheapest way from a to b. `cost` makes dangerous cells expensive. */
  path(a: Cell, b: Cell, cost?: (c: number, r: number) => number): Cell[] {
    const id = (c: number, r: number) => r * this.cols + c;
    const dist = new Float32Array(this.cols * this.rows).fill(Infinity);
    const from = new Int16Array(this.cols * this.rows).fill(-1);
    const done = new Uint8Array(this.cols * this.rows);
    dist[id(...a)] = 0;
    const open: number[] = [id(...a)];
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[k]]) k = i;
      const at = open.splice(k, 1)[0];
      if (done[at]) continue;
      done[at] = 1;
      if (at === id(...b)) break;
      const c = at % this.cols;
      const r = (at / this.cols) | 0;
      for (const [x, z] of SIDES) {
        if (!this.free(c, r, x, z)) continue;
        const to = id(c + x, r + z);
        const d = dist[at] + 1 + (cost ? cost(c + x, r + z) : 0);
        if (d < dist[to]) {
          dist[to] = d;
          from[to] = at;
          open.push(to);
        }
      }
    }
    const out: Cell[] = [];
    for (let at = id(...b); at !== -1 && dist[at] < Infinity; at = from[at]) out.push([at % this.cols, (at / this.cols) | 0]);
    return out.reverse();
  }
}

export type RatState = 'patrol' | 'chase' | 'search' | 'dizzy';
export type Rat = Pt & { a: number; walk: Cell[]; state: RatState; home: Cell; timer: number; think: number; seen: Cell; sees: boolean; speed: number; pace: number };
export type Artifact = { cell: Cell; held: boolean };
export type GameEvent = 'artifact' | 'caught' | 'exit' | 'won' | 'round';

const cellOf = (p: Pt): Cell => [Math.floor(p.x), Math.floor(p.z)];
const turn = (from: number, to: number, by: number) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-by, Math.min(by, d));
};

/** Places where a round can put the three artifacts and the start. The first set is staged for the first seconds. */
const ROUNDS: { start: Cell; artifacts: Cell[]; exit: Cell }[] = [
  {
    start: [11, 4],
    artifacts: [
      [14, 3],
      [8, 2],
      [19, 4],
    ],
    exit: [13, 1],
  },
  {
    start: [13, 5],
    artifacts: [
      [6, 3],
      [20, 2],
      [16, 5],
    ],
    exit: [10, 1],
  },
  {
    start: [16, 3],
    artifacts: [
      [10, 5],
      [21, 5],
      [12, 1],
    ],
    exit: [18, 1],
  },
];

export const SIGHT = [5.6, 5.2, 4.8];
export const CONE = [0.44, 0.44, 0.44];

export class Game {
  maze: Maze;
  hero = { x: 0, z: 0, a: 0, walk: [] as Cell[], speed: 3.2, pace: 0, safe: 0 };
  rats: Rat[] = [];
  artifacts: Artifact[] = [];
  exit: Cell = [0, 0];
  exitOpen = false;
  time = 0;
  round = -1;
  over = 0;
  /** true while a visitor is steering */
  played = false;
  steer: Cell = [0, 0];
  /** a direction that was tapped shortly before a corner still counts there */
  private tapped: { way: Cell; left: number } = { way: [0, 0], left: 0 };
  events: GameEvent[] = [];
  private rnd: () => number;
  private plan = 0;

  constructor(seed = 5) {
    this.maze = new Maze(seed);
    this.rnd = random(seed * 7 + 1);
    this.next();
  }

  next() {
    const set = ROUNDS[(this.round = (this.round + 1) % ROUNDS.length)];
    Object.assign(this.hero, { x: set.start[0] + 0.5, z: set.start[1] + 0.5, walk: [], safe: 1.5, pace: 0 });
    this.artifacts = set.artifacts.map((cell) => ({ cell, held: false }));
    this.exit = set.exit;
    this.exitOpen = false;
    this.time = 0;
    this.over = 0;
    this.plan = 0;
    this.rats = set.artifacts.map((home, i) => {
      const spot = this.near(home, 3);
      return { x: spot[0] + 0.5, z: spot[1] + 0.5, a: i * 2, walk: [], state: 'patrol', home, timer: 0, think: 0, seen: home, sees: false, speed: 1.4, pace: 0 };
    });
    this.events.push('round');
  }

  /** A visitor takes over: the same maze, a new round, and a moment to look around. */
  begin() {
    this.played = true;
    this.time = this.over = 0;
    this.exitOpen = false;
    this.hero.walk = [];
    this.hero.safe = 3;
    for (const item of this.artifacts) {
      item.held = false;
      if (Math.hypot(item.cell[0] + 0.5 - this.hero.x, item.cell[1] + 0.5 - this.hero.z) < 2) item.cell = this.near(item.cell, 5);
    }
    this.rats.forEach((rat, i) => {
      Object.assign(rat, { state: 'patrol', walk: [], timer: 0, think: 0, sees: false, home: this.artifacts[i].cell });
      if (Math.hypot(rat.x - this.hero.x, rat.z - this.hero.z) > 5) return;
      for (let k = 0; k < 40; k++) {
        const [c, r] = this.near(cellOf(this.hero), 10);
        if (Math.hypot(c + 0.5 - this.hero.x, r + 0.5 - this.hero.z) < 5.5) continue;
        Object.assign(rat, { x: c + 0.5, z: r + 0.5 });
        break;
      }
    });
    this.events.push('round');
  }

  turn(way: Cell) {
    this.steer = way;
    if (way[0] || way[1]) this.tapped = { way, left: 0.28 };
  }

  get heldCount() {
    return this.artifacts.filter((a) => a.held).length;
  }

  private near(cell: Cell, radius: number): Cell {
    for (let i = 0; i < 20; i++) {
      const c = Math.max(0, Math.min(COLS - 1, cell[0] + Math.round((this.rnd() * 2 - 1) * radius)));
      const r = Math.max(0, Math.min(ROWS - 3, cell[1] + Math.round((this.rnd() * 2 - 1) * radius)));
      if (Math.hypot(c + 0.5 - this.hero.x, r + 0.5 - this.hero.z) > 3.5) return [c, r];
    }
    return cell;
  }

  goTo(cell: Cell) {
    const way = this.maze.path(cellOf(this.hero), cell);
    if (way.length > 1) this.hero.walk = way.slice(1);
  }

  /** Where the player will be in a moment: the third cell of a clicked way, or straight on while keys steer him. */
  private soon(): Cell {
    const { walk } = this.hero;
    if (walk.length > 2) return walk[2];
    let [c, r] = walk[walk.length - 1] ?? cellOf(this.hero);
    const [x, z] = this.steer;
    for (let k = walk.length; k < 3 && (x || z) && this.maze.free(c, r, x, z); k++) [c, r] = [c + x, r + z];
    return [c, r];
  }

  private move(p: Pt & { a: number; walk: Cell[]; pace: number }, speed: number, dt: number) {
    let left = speed * dt;
    while (left > 0 && p.walk.length) {
      const [c, r] = p.walk[0];
      const dx = c + 0.5 - p.x;
      const dz = r + 0.5 - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 1e-4) {
        p.walk.shift();
        continue;
      }
      const go = Math.min(d, left);
      p.x += (dx / d) * go;
      p.z += (dz / d) * go;
      p.pace += go;
      p.a = turn(p.a, Math.atan2(dz, dx), 11 * dt);
      left -= go;
      if (go === d) p.walk.shift();
    }
  }

  private danger = (c: number, r: number) => {
    let sum = 0;
    for (const rat of this.rats) {
      const d = Math.hypot(rat.x - c - 0.5, rat.z - r - 0.5);
      sum += (rat.state === 'chase' ? 16 : rat.state === 'dizzy' ? 0 : 9) / (0.6 + d * d);
    }
    return sum;
  };

  step(dt: number) {
    const { hero, maze } = this;
    if (this.over > 0) {
      this.over -= dt;
      if (this.over <= 0) this.next();
      return;
    }
    this.time += dt;
    hero.safe = Math.max(0, hero.safe - dt);

    /* the penguin: keys, a clicked path, or the autopilot */
    if (this.played) {
      this.tapped.left -= dt;
      const [sx, sz] = this.steer[0] || this.steer[1] || this.tapped.left <= 0 ? this.steer : this.tapped.way;
      if (sx || sz) {
        const [c, r] = cellOf(hero);
        const inside = Math.hypot(hero.x - c - 0.5, hero.z - r - 0.5) < 0.2;
        const heading = hero.walk[0];
        const back = heading && Math.sign(heading[0] + 0.5 - hero.x) * sx + Math.sign(heading[1] + 0.5 - hero.z) * sz < 0;
        if ((inside || !heading || back) && maze.free(c, r, sx, sz)) {
          hero.walk = [[c + sx, r + sz]];
          if (this.tapped.way[0] === sx && this.tapped.way[1] === sz) this.tapped.left = 0;
        }
      }
    } else if ((this.plan -= dt) <= 0) {
      this.plan = 0.35;
      const here = cellOf(hero);
      const goals = this.exitOpen ? [this.exit] : this.artifacts.filter((a) => !a.held).map((a) => a.cell);
      let best: Cell[] = [];
      let low = Infinity;
      for (const goal of goals) {
        const way = maze.path(here, goal, this.danger);
        const price = way.reduce((n, [c, r]) => n + 1 + this.danger(c, r), 0);
        if (way.length > 1 && price < low) [low, best] = [price, way];
      }
      if (best.length) hero.walk = best.slice(1);
    }
    this.move(hero, hero.speed + (this.artifacts[1]?.held ? 0.4 : 0), dt);

    const [hc, hr] = cellOf(hero);
    this.artifacts.forEach((item, i) => {
      if (item.held || Math.hypot(item.cell[0] + 0.5 - hero.x, item.cell[1] + 0.5 - hero.z) > 0.45) return;
      item.held = true;
      /* its rat wakes up and knows where to run */
      Object.assign(this.rats[i], { state: 'chase', timer: 3, seen: [hc, hr] });
      this.events.push('artifact');
      if (this.heldCount === 3) {
        this.exitOpen = true;
        this.events.push('exit');
      }
    });
    if (this.exitOpen && Math.hypot(this.exit[0] + 0.5 - hero.x, this.exit[1] + 0.5 - hero.z) < 0.45) {
      this.over = this.played ? 6 : 2.4;
      this.events.push('won');
      return;
    }

    this.rats.forEach((rat, i) => {
      const dx = hero.x - rat.x;
      const dz = hero.z - rat.z;
      const d = Math.hypot(dx, dz);
      const angle = Math.atan2(dz, dx);
      const off = Math.abs(Math.atan2(Math.sin(angle - rat.a), Math.cos(angle - rat.a)));
      rat.sees = rat.state !== 'dizzy' && d < SIGHT[i] && (off < CONE[i] + 0.12 || d < 0.9) && maze.ray(rat.x, rat.z, angle, d) >= d - 0.02;
      rat.timer -= dt;
      rat.think -= dt;
      if (rat.state === 'dizzy') {
        this.move(rat, rat.timer > 1.2 ? 5 : 0, dt);
        rat.a += dt * 5;
        if (rat.timer <= 0) Object.assign(rat, { state: 'patrol', walk: [], think: 0 });
        return;
      }
      if (rat.sees) Object.assign(rat, { state: 'chase', timer: 2.2, seen: [hc, hr] });
      else if (rat.state === 'chase' && rat.timer > 1.2) rat.seen = [hc, hr];
      if (rat.state === 'chase' && rat.timer <= 0) Object.assign(rat, { state: 'search', timer: 3 });
      if (rat.state === 'search' && rat.timer <= 0) Object.assign(rat, { state: 'patrol', think: 0 });
      if (rat.think <= 0) {
        rat.think = 0.25;
        const here = cellOf(rat);
        if (rat.state === 'chase') {
          /* one follows, one cuts the way off, one does not leave its treasure alone */
          const ahead = i === 1 && d > 2.2 ? this.soon() : rat.seen;
          const far = i === 2 && Math.hypot(rat.home[0] - rat.x, rat.home[1] - rat.z) > 8;
          rat.walk = maze.path(here, far ? rat.home : ahead).slice(1);
        } else if (!rat.walk.length) rat.walk = maze.path(here, this.near(rat.state === 'search' ? rat.seen : rat.home, rat.state === 'search' ? 2 : 4)).slice(1);
      }
      this.move(rat, rat.state === 'chase' ? 2.85 : rat.state === 'search' ? 1.9 : 1.35, dt);
      if (d < 0.62 && hero.safe <= 0) {
        /* caught: the rat takes its artifact back, nobody dies */
        const own = this.artifacts[i].held ? i : this.artifacts.findIndex((a) => a.held);
        if (own >= 0) this.artifacts[own].held = false;
        this.exitOpen = this.heldCount === 3;
        hero.safe = 2.4;
        this.plan = 0;
        /* the rat tumbles back, so the way on is free */
        const back = this.maze.path(cellOf(rat), rat.home).slice(1, 4);
        const away =
          back.length && Math.hypot(back[back.length - 1][0] + 0.5 - hero.x, back[back.length - 1][1] + 0.5 - hero.z) > 1.4
            ? back
            : this.maze.path(cellOf(rat), this.near(cellOf(rat), 4)).slice(1, 4);
        Object.assign(rat, { state: 'dizzy', timer: 1.8, walk: away });
        this.events.push('caught');
      }
    });
  }
}
