/**
 * How sharp a moving picture can be on this machine. It counts the pictures that come late and tries fewer pixels.
 * Where that does not help (a slow chip, a browser that saves power, a screen with 30 pictures a second) it leaves out
 * every second picture instead: sharp and even looks better than quick and blurred. After a quiet while it tries more again.
 */
export type Pace = ReturnType<typeof createPace>;

const STEP = 0.86;
let until = 0;
/** something else is being built: for so many milliseconds late pictures say nothing about the machine */
export const pardon = (ms: number) => { until = Math.max(until, performance.now() + ms); };
export const createPace = (o: { /** so many pictures are judged at a time */ every: number; /** the least and the most part of the usual size */ least: number; most?: () => number; /** always every second picture, for example on phones */ even?: boolean }) => {
  const most = () => Math.max(1, o.most?.() ?? 1);
  const times: number[] = [];
  let sum = 0;
  let cap = 1;
  let even = !!o.even;
  /** the share of late pictures before the last step down; -1 when nothing is being tried */
  let before = -1;
  let calm = 0;
  /** so many quiet rounds before more is tried; longer after a try that failed */
  let patience = 5;
  let climbed = false;
  const judge = () => {
    const late = times.filter((t) => t > (even ? 0.045 : 0.025)).length / times.length;
    const mid = times.sort((a, b) => a - b)[times.length >> 1];
    times.length = sum = 0;
    const was = cap;
    const [wasEven, tried] = [even, before];
    before = -1;
    calm = late < 0.05 ? calm + 1 : 0;
    const failed = climbed && late > 0.16;
    climbed = false;
    if (failed) patience = Math.min(400, patience * 3);
    if (late > 0.16) {
      const helps = tried < 0 || late < tried * 0.7;
      /* far too slow: many pixels less at once */
      if (mid > 0.055) { even = true; cap = Math.max(o.least, cap * Math.max(0.5, Math.min(STEP, Math.sqrt(0.036 / mid)))); }
      else if (even) cap = Math.max(o.least, cap * STEP);
      else if (helps && cap * STEP > 0.7) { before = late; cap *= STEP; }
      else { even = true; cap = Math.max(1, cap); }
    } else if (calm >= patience) {
      calm = 0;
      climbed = true;
      if (cap < most() * 0.99) cap = Math.min(most(), cap / STEP);
      else if (even && !o.even) even = false;
      else climbed = false;
    }
    return cap !== was || even !== wasEven;
  };
  return {
    get cap() { return cap; },
    get even() { return even; },
    /** a machine that is known to be slow starts with less */
    start(part: number, slow = false) { cap = Math.max(o.least, Math.min(1, part)); even = slow || !!o.even; before = -1; times.length = sum = 0; },
    /** true when this picture is left out; `raw` is the time since the last one, in seconds */
    skip: (raw: number) => raw < (even ? 0.026 : 0.01),
    /** true when the size has changed */
    tell(raw: number) {
      if (performance.now() < until) { times.length = sum = 0; return false; }
      /* after more than a second the page was asleep */
      if (raw > 0 && raw < 1.2) { times.push(raw); sum += raw; }
      return (times.length >= o.every || (times.length > 4 && sum > 1.5)) && judge();
    },
  };
};
