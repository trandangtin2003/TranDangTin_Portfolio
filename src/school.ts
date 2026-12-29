/** A school of fish in numbers: where they are, where they look and how they bend. The pool under the pages counts in pixels, the bay in metres. */
const TAU = Math.PI * 2;
const near = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export type Place = { x: number; y: number };
export type Fish = Place & { a: number; v: number; bend: number; phase: number; size: number; kind: number; deep: number; group: number; fright: number; pace: number };
/** a handful of food: how much is left, how long it has been there */
export type Food = Place & { left: number; t: number };
export type Box = { l: number; t: number; r: number; b: number };
export type Around = {
  goals: Place[];
  fears?: (Place & { r: number })[];
  food?: Food[];
  /** places where they would rather not stay */
  quiet?: Box[];
  /** the way each group travels as a whole, on top of its own swimming */
  travel?: Place[];
};
/** how many numbers `write` gives for one fish */
export const NUMBERS = 8;

/** `unit` is the length of a common fish, `speed` how far it swims in a second when nothing happens. */
export const createSchool = (o: { count: number; groups: number; unit: number; speed: number; chance: () => number; /** which colours swim together */ colours: number[][]; at: (group: number) => Place; /** whoever is far from the goal hurries this much */ chase?: number }) => {
  const { unit, speed, chance } = o;
  const fish: Fish[] = Array.from({ length: o.count }, (_, i) => {
    const group = i % o.groups;
    const big = i < o.groups * 2; /* two old ones lead each group */
    const small = i % 3 === 2;
    const kinds = o.colours[group % o.colours.length];
    const p = o.at(group);
    return { x: p.x + (chance() - 0.5) * unit * 7, y: p.y + (chance() - 0.5) * unit * 5, a: chance() * TAU, v: speed, bend: 0, phase: chance() * 60, size: unit * (big ? 1.36 + chance() * 0.32 : small ? 0.46 + chance() * 0.14 : 0.72 + chance() * 0.42), kind: kinds[Math.floor(chance() * kinds.length)], deep: big ? chance() * 0.25 : chance(), group, fright: 0, pace: 0.8 + chance() * 0.4 };
  });
  /* the deep ones are painted first */
  fish.sort((a, b) => b.deep - a.deep);
  return {
    fish,
    step(dt: number, s: Around) {
      for (const f of fish) {
        let [dx, dy] = [Math.cos(f.a) * 0.45, Math.sin(f.a) * 0.45];
        const goal = s.goals[f.group];
        let [ex, ey] = [goal.x - f.x, goal.y - f.y];
        let l = Math.hypot(ex, ey) + 1e-6;
        const pull = Math.min(1.15 + (o.chase ?? 0), l / (unit * 4.5)) / l;
        const late = (o.chase ?? 0) * Math.max(0, Math.min(8, (l / unit - 2.2) * 0.75));
        dx += ex * pull;
        dy += ey * pull;
        /* keep some room, and look where the others look */
        let [ax, ay, m] = [0, 0, 0];
        for (const h of fish) {
          if (h === f) continue;
          [ex, ey] = [f.x - h.x, f.y - h.y];
          const q = ex * ex + ey * ey;
          const room = (f.size + h.size) * 0.4;
          if (q < room * room && Math.abs(f.deep - h.deep) < 0.4) {
            l = Math.sqrt(q) + 1e-6;
            const w = ((1 - l / room) * 1.8) / l;
            dx += ex * w;
            dy += ey * w;
          }
          if (h.group === f.group && q < unit * unit * 14) {
            ax += Math.cos(h.a);
            ay += Math.sin(h.a);
            m++;
          }
        }
        if (m) {
          dx += (ax / m) * 0.75;
          dy += (ay / m) * 0.75;
        }
        dx += Math.cos(f.phase * 0.11 + f.kind) * 0.25;
        dy += Math.sin(f.phase * 0.13 + f.kind * 2) * 0.25;
        /* out from under the words, by the shortest way */
        for (const b of s.quiet ?? []) {
          if (f.x < b.l || f.x > b.r || f.y < b.t || f.y > b.b) continue;
          const [l1, r1, t1, b1] = [f.x - b.l, b.r - f.x, f.y - b.t, b.b - f.y];
          const m1 = Math.min(l1, r1, t1, b1);
          if (m1 === t1) dy -= 1.5;
          else if (m1 === b1) dy += 1.5;
          else dx += m1 === l1 ? -1.5 : 1.5;
        }
        const along = s.travel?.[f.group];
        const going = along ? Math.hypot(along.x, along.y) / speed : 0;
        if (along && going > 0.2) {
          const w = Math.min(2.4, going * 0.9) / (going * speed);
          dx += along.x * w;
          dy += along.y * w;
        }
        let hurry = 1 + late;
        let quick = 0;
        for (const c of s.fears ?? []) {
          [ex, ey] = [f.x - c.x, f.y - c.y];
          l = Math.hypot(ex, ey) + 1e-6;
          if (l > c.r) continue;
          const w = 1 - l / c.r;
          dx += (ex / l) * w * 5;
          dy += (ey / l) * w * 5;
          f.fright = Math.max(f.fright, w);
        }
        /* food is stronger than the school */
        let best = unit * 9;
        let meal: Food | undefined;
        for (const c of s.food ?? []) {
          l = Math.hypot(c.x - f.x, c.y - f.y);
          if (c.left > 0 && c.t > 0.12 && l < best) [best, meal] = [l, c];
        }
        if (meal && f.fright < 0.3) {
          const w = 2.6 / (best + 1e-6);
          dx = dx * 0.35 + (meal.x - f.x) * w;
          dy = dy * 0.35 + (meal.y - f.y) * w;
          hurry = 1 + 1.5 * Math.min(1, best / (unit * 1.6));
          quick = 2.2;
          if (best < unit * 0.42) meal.left -= dt * 1.1;
        }
        f.fright *= Math.exp(-dt * 1.5);
        hurry += f.fright * 3.4;
        const most = 1.35 + quick + f.fright * 6 + late * 0.3;
        const turn = Math.max(-most, Math.min(most, near(Math.atan2(dy, dx) - f.a) * 2.4));
        f.bend += (turn - f.bend) * Math.min(1, dt * 5);
        f.a += f.bend * dt;
        /* a stroke, then a glide */
        const want = speed * f.pace * hurry * (0.84 + 0.2 * Math.sin(f.phase * 0.09 + f.kind * 2));
        f.v += (want - f.v) * Math.min(1, dt * (f.fright > 0.2 || late > 1 ? 6 : 1.7));
        f.x += (Math.cos(f.a) * f.v + (along?.x ?? 0)) * dt;
        f.y += (Math.sin(f.a) * f.v + (along?.y ?? 0)) * dt;
        f.phase += dt * (2.1 + 4.4 * (f.v / speed + Math.min(3, going) * 0.5)) * (1.25 - 0.2 * (f.size / unit));
      }
    },
    /** x, y, direction, length, phase, bend, colour, depth */
    write(out: Float32Array) {
      fish.forEach((f, i) => out.set([f.x, f.y, f.a, f.size, f.phase, f.bend, f.kind, f.deep], i * NUMBERS));
    },
  };
};
export type School = ReturnType<typeof createSchool>;

/** How a fish bends, for vertex shaders: `u` runs from the nose to the tail, `half` is +-1 across. Gives the place in fish lengths, nose first. */
export const swim = /* glsl */ `
float sway(float u, float phase, float bend) { float k = u - .3; return (.012 + .088 * u * u) * sin(phase - u * 4.3) + bend * .17 * k * abs(k); }
vec2 swim(float u, float side, float phase, float bend) { float y = sway(u, phase, bend), d = (sway(u + .01, phase, bend) - sway(u - .01, phase, bend)) / .02; vec2 t = normalize(vec2(-1., d)); return vec2(.36 - u, y) + vec2(-t.y, t.x) * side * .25; }`;

/** Scales that catch the light: single ones flash up, and a band of light runs along the body as it bends. `u` runs from the nose to the tail, `v` is +-1 across; gives light to add. */
export const scales = /* glsl */ `
float sh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
vec3 scales(float u, float v, float seed, float phase, float t) {
  float k = clamp(1. - pow(abs((u - .3) / .41), 2.2), 0., 1.), body = smoothstep(.0, .07, .355 * pow(k, .6) - abs(v)) * smoothstep(.1, .17, u); if (body < .01) return vec3(0.);
  vec2 g = vec2(u * 30., v * 10.); g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g), f = fract(g) - .5; float h = sh(id + seed * 7.3), r = length(f * vec2(1., 1.1)), dot1 = smoothstep(.52, .12, r);
  float flash = pow(.5 + .5 * sin(t * (2.6 + 4.4 * h) + h * 57. + phase * .3), 14.), band = smoothstep(.13, .0, abs(u - .35 - .27 * sin(phase * .42 + seed) - v * .1));
  vec3 hue = .5 + .5 * cos(6.2831 * (h * .8 + u * .9 + vec3(.0, .33, .67)) + t * .7); return mix(vec3(1., .96, .82), hue + .25, .38) * dot1 * body * (flash * 1.15 + band * (.34 + .5 * h));
}`;
/** Little stars that light up on one scale after the other: where on the body, and how bright */
export const stars = /* glsl */ `
vec3 star(float seed, float t, float n) { float c = t * (.55 + .35 * sh(vec2(seed, n))) + sh(vec2(n, seed)) * 9., i = floor(c), x = fract(c); return vec3(.14 + .42 * sh(vec2(i, seed + n)), (sh(vec2(seed - n, i)) - .5) * .4, pow(sin(3.14159 * min(x * 2.4, 1.)), 3.)); }`;
