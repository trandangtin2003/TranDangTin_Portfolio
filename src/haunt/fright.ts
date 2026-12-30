import { AGAIN, T } from './play';

/**
 * The sound of the scene, made by code. One idea: he whistles two friendly notes when he waves. The broken machine plays them four times
 * too slow, and that is the voice of the whole nightmare; only in the end one hears the whistle as it was meant.
 * Nothing in it is loud. What frightens is close and small: joints, nails on glass, a breath. Before he hops, nothing is heard but the hum
 * of the monitor.
 */
const RATE = 32000;
const db = (v: number) => 10 ** (v / 20);
type Made = Record<'whistle' | 'nails' | 'joint' | 'joint2' | 'joint3' | 'relay' | 'enter' | 'tick' | 'static' | 'noise' | 'pop' | 'splash' | 'thud' | 'C4' | 'E4' | 'G4' | 'C5', AudioBuffer> & { room: AudioBuffer };

let seed = 4711;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hiss = () => chance() * 2 - 1;
/** a band-pass with a memory */
const band = (f: number, q: number) => { const w = (2 * Math.PI * f) / RATE, a = Math.sin(w) / (2 * q), k = [a / (1 + a), (-2 * Math.cos(w)) / (1 + a), (1 - a) / (1 + a)]; let [x1, x2, y1, y2] = [0, 0, 0, 0]; return (x: number) => { const y = k[0] * (x - x2) - k[1] * y1 - k[2] * y2; [x2, x1, y2, y1] = [x1, x, y1, y]; return y; }; };
const low = (f: number) => { const k = 1 - Math.exp((-2 * Math.PI * f) / RATE); let y = 0; return (x: number) => (y += (x - y) * k); };
const shape = (n: number, f: (t: number, i: number) => number) => { const d = new Float32Array(Math.ceil(n * RATE)); for (let i = 0; i < d.length; i++) d[i] = f(i / RATE, i); return d; };
/** the loudest point becomes 1 */
const full = (d: Float32Array) => { let m = 1e-9; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return d; };

const whistle = () => {
  let phase = 0;
  const breath = band(2600, 1.2);
  return shape(0.62, (t) => {
    const second = t >= 0.2;
    const s = second ? t - 0.2 : t;
    const long = second ? 0.34 : 0.17;
    if (s > long) return 0;
    const f = (second ? 659.3 : 784) * (1 + 0.010 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, s * 9)) * (1 - 0.05 * Math.exp(-s * 55));
    phase += (2 * Math.PI * f) / RATE;
    const e = Math.min(1, s / 0.018) * Math.min(1, (long - s) / 0.05);
    return e * (Math.sin(phase) + 0.25 * Math.sin(2 * phase) + 0.07 * Math.sin(3 * phase) + 0.16 * breath(hiss()));
  });
};
const joint = (from: number, to: number, long: number) => {
  const [a, b, c] = [band(420, 12), band(980, 12), band(2100, 12)];
  let next = 0;
  let kick = 0;
  return full(shape(long + 0.05, (t) => {
    let x = 0;
    if (t >= next && t < long) { const f = from + ((to - from) * t) / long; next += (1 / f) * (1 + (chance() - 0.5) * 0.3); kick = 0.5 + chance() * 0.5; x = kick; }
    return a(x) + b(x) * 1.2 + c(x) * 0.9;
  }));
};
const nails = () => { const at = [0, 0.07, 0.16, 0.3]; const f = band(2600, 2.4); return full(shape(0.42, (t) => { let e = 0; at.forEach((a, i) => { if (t >= a) e = Math.max(e, Math.exp(-(t - a) / 0.012) * (0.75 + 0.08 * i)); }); return f(hiss()) * e; })); };
const click = (f: number, long: number, thump = 0) => { const b = band(f, 1.6); return full(shape(long * 6 + 0.06, (t) => b(hiss()) * Math.exp(-t / long) + thump * Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t / 0.022))); };
const pluck = (f: number) => {
  const n = Math.round(RATE / f);
  const s = new Float32Array(n).map(() => hiss());
  const soft = low(2600);
  for (let i = 0; i < n; i++) s[i] = soft(s[i]);
  let i = 0;
  let was = 0;
  return full(shape(1.5, (t) => { const v = s[i % n]; s[i % n] = 0.5 * (v + was) * 0.9965; was = v; i++; return v * Math.min(1, (1.5 - t) * 4); }));
};
const makers: Record<Exclude<keyof Made, 'room'>, () => Float32Array> = {
  whistle, nails, joint: () => joint(18, 45, 0.11), joint2: () => joint(26, 60, 0.15), joint3: () => joint(16, 34, 0.09),
  relay: () => click(1800, 0.003, 0.25), enter: () => click(2900, 0.008, 0.9), tick: () => click(3400, 0.004, 0.2),
  /* a picture that tears: the hum of the mains, broken up ten times in a second */
  static: () => { const [a, b] = [band(1500, 0.7), low(5200)]; let gate = 0; let left = 0; return full(shape(2, (t) => { if (left <= 0) { left = 0.03 + chance() * 0.09; gate = chance() < 0.55 ? 0.25 + chance() * 0.75 : 0.06; } left -= 1 / RATE; const hum = Math.sign(Math.sin(2 * Math.PI * 100 * t)) * 0.5 + Math.sin(2 * Math.PI * 50 * t); return b(hum * 0.5 * (0.35 + gate) + a(hiss()) * 2.2 * gate); })); },
  noise: () => shape(2, () => hiss() * 0.9),
  pop: () => { let p = 0; return shape(0.06, (t) => { p += (2 * Math.PI * (300 + 600 * Math.min(1, t / 0.035))) / RATE; return Math.sin(p) * Math.min(1, t / 0.002) * Math.exp(-Math.max(0, t - 0.025) / 0.008); }); },
  splash: () => { const [a, b] = [band(900, 0.6), low(3000)]; return full(shape(1.1, (t) => b(a(hiss()) * (Math.exp(-t / 0.10) + 0.35 * Math.exp(-(((t - 0.22) / 0.10) ** 2)))) + 0.5 * Math.sin(2 * Math.PI * (70 - 26 * t) * t) * Math.exp(-t / 0.09))); },
  thud: () => full(shape(0.4, (t) => Math.sin(2 * Math.PI * (95 * t - 60 * t * t)) * Math.exp(-t / 0.07) + 0.3 * hiss() * Math.exp(-t / 0.012))),
  C4: () => pluck(261.6), E4: () => pluck(329.6), G4: () => pluck(392), C5: () => pluck(523.3),
};
const buffer = (...d: Float32Array[]) => { const b = new AudioBuffer({ numberOfChannels: d.length, length: d[0].length, sampleRate: RATE }); d.forEach((x, i) => b.copyToChannel(x as Float32Array<ArrayBuffer>, i)); return b; };
/** a wet, dark hall */
const room = (ctx: BaseAudioContext) => {
  /* a convolver wants the rate of its context */
  const [rate, n] = [ctx.sampleRate, Math.ceil(ctx.sampleRate * 2.2)];
  const b = ctx.createBuffer(2, n, rate);
  for (const ear of [0, 1]) { const d = b.getChannelData(ear); let y = 0; for (let i = 0; i < n; i++) { const t = i / rate; y += (hiss() - y) * (0.42 * Math.exp(-t * 2.2) + 0.022); d[i] = y * Math.exp(-t * 3.1) * Math.min(1, t / 0.012) * 0.5; } }
  return b;
};

/** everything that is heard, `from` which second on; `base` is the moment of Enter on the clock of the sound */
export const score = (ctx: BaseAudioContext, out: AudioNode, made: Made, base: number, from: number) => {
  const nodes: AudioScheduledSourceNode[] = [];
  const wet = ctx.createConvolver();
  wet.buffer = made.room;
  wet.connect(out);
  const early = ctx.createGain(); /* the nightmare; it ends when he hops */
  early.connect(out);
  const when = (t: number) => Math.max(ctx.currentTime, base + t);
  const skip = (t: number) => t < from - 0.05;
  const one = (name: Exclude<keyof Made, 'room' | 'noise'>, t: number, level: number, o: { rate?: number; until?: number; hall?: number; pan?: number; lowpass?: number; to?: AudioNode; loop?: boolean; fade?: number } = {}) => {
    if (skip(t)) return;
    const s = ctx.createBufferSource();
    s.buffer = made[name];
    s.playbackRate.value = o.rate ?? 1;
    s.loop = !!o.loop;
    const g = ctx.createGain();
    g.gain.value = db(level);
    let tail: AudioNode = s;
    if (o.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass; tail.connect(f); tail = f; }
    tail.connect(g);
    let end: AudioNode = g;
    if (o.pan) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); end = p; }
    end.connect(o.to ?? early);
    if (o.hall) { const h = ctx.createGain(); h.gain.value = o.hall; end.connect(h); h.connect(wet); }
    s.start(when(t));
    if (o.until !== undefined) { const e = when(o.until); g.gain.setValueAtTime(db(level), Math.max(ctx.currentTime, e - (o.fade ?? 0.012))); g.gain.linearRampToValueAtTime(0, e); s.stop(e + 0.02); }
    nodes.push(s);
  };
  const tone = (type: OscillatorType, f: number, t: number, until: number, level: number, o: { rise?: number; to?: AudioNode } = {}) => {
    if (until < from) return null;
    const s = ctx.createOscillator();
    s.type = type;
    s.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, when(t));
    g.gain.linearRampToValueAtTime(db(level), when(t) + (o.rise ?? 0.01));
    g.gain.setValueAtTime(db(level), Math.max(when(t) + (o.rise ?? 0.01), when(until) - 0.01));
    g.gain.linearRampToValueAtTime(0, when(until));
    s.connect(g).connect(o.to ?? early);
    s.start(when(t));
    s.stop(when(until) + 0.02);
    nodes.push(s);
    return s;
  };

  /* Enter */
  one('enter', 0, -15);
  /* the dark: two low tones that rub against each other, and air */
  if (from < T.line) {
    const push = ctx.createWaveShaper();
    push.curve = new Float32Array(257).map((_, i) => Math.tanh(((i - 128) / 128) * 5)) as Float32Array<ArrayBuffer>;
    const bed = ctx.createGain();
    bed.gain.value = 0;
    bed.gain.setValueAtTime(0, when(0.02));
    bed.gain.linearRampToValueAtTime(db(-23), when(1.2));
    bed.gain.linearRampToValueAtTime(db(-20), when(T.line - 0.02));
    bed.gain.linearRampToValueAtTime(0, when(T.line));
    push.connect(bed).connect(early);
    for (const f of [41, 43]) { const s = ctx.createOscillator(); s.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.5; s.connect(g).connect(push); s.start(when(0)); s.stop(when(T.line) + 0.05); nodes.push(s); }
    const air = ctx.createBufferSource();
    air.buffer = made.noise; air.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 350; f.Q.value = 5;
    const g = ctx.createGain(); g.gain.value = 2.4;
    air.connect(f).connect(g).connect(bed);
    air.start(when(0)); air.stop(when(T.line) + 0.05);
    nodes.push(air);
  }
  /* the picture tears; at every change of light a relay falls */
  one('static', T.on1, -27, { until: T.off2, loop: true });
  one('static', T.on2, -23, { until: T.line, loop: true });
  for (const t of [T.off1, T.on1, T.off2, T.on2, T.line, T.green, T.off3, T.far, T.off4, T.near, T.off5, T.nobody]) one('relay', t, -20, { hall: 0.25 });
  /* the room: the mains, and the whine of the tube until he is gone */
  tone('sine', 50, T.green, T.hop, -30, { rise: 0.15 });
  tone('sine', 100, T.green, T.hop, -37, { rise: 0.15 });
  tone('sine', 150, T.green, T.hop, -43, { rise: 0.15 });
  tone('sine', 7800, T.green, T.nobody, -45, { rise: 0.15 });
  /* his voice */
  const voice = (t: number, until: number, level: number) => one('whistle', t, level, { rate: 0.25, until, hall: 0.55, lowpass: 900, fade: 0.05 });
  voice(T.far, T.off4, -23);
  voice(T.near, T.off5, -18);
  voice(T.crown, T.crown + 0.78, -19);
  /* he comes out */
  one('nails', T.fingers, -21, { pan: 0.35, hall: 0.3 });
  one('joint', T.arm, -15, { pan: -0.35, hall: 0.12 });
  one('joint3', T.crown, -19);
  one('joint2', T.third - 0.1, -15, { pan: 0.3, hall: 0.12 });
  one('thud', T.slap, -15, { pan: -0.4, hall: 0.3 }); one('joint', T.slap - 0.06, -14, { pan: -0.35 });
  one('thud', T.turn, -16, { pan: 0.4, hall: 0.3 }); one('joint2', T.turn - 0.08, -13, { pan: 0.2, rate: 0.86 });
  one('joint', T.hold - 0.1, -14, { rate: 1.1 }); one('joint3', T.tip, -14); one('joint2', T.side - 0.05, -12, { hall: 0.15 });
  /* an eye opens: two high tones that rub against each other, very soft; then a breath, while he begins to smile */
  tone('sine', 1244.5, T.eye, T.freeze, -41, { rise: 1.1 });
  tone('sine', 1318.5, T.eye + 0.1, T.freeze, -42, { rise: 1.1 });
  one('joint3', T.grin, -21, { pan: -0.35, rate: 0.6 });
  if (from < T.grin) {
    const s = ctx.createBufferSource(); s.buffer = made.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(900, when(T.grin - 0.15)); f.frequency.linearRampToValueAtTime(2300, when(T.freeze - 0.05));
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, when(T.grin - 0.15)); g.gain.linearRampToValueAtTime(db(-27), when(T.freeze - 0.12)); g.gain.linearRampToValueAtTime(0, when(T.freeze));
    s.connect(f).connect(g).connect(early); s.start(when(T.grin - 0.15)); s.stop(when(T.freeze) + 0.05); nodes.push(s);
  }
  /* he hops: everything before it ends */
  early.gain.setValueAtTime(1, Math.max(ctx.currentTime, when(T.hop) - 0.004));
  early.gain.linearRampToValueAtTime(0, when(T.hop) + 0.012);
  const late = (name: Exclude<keyof Made, 'room' | 'noise'>, t: number, level: number, o: Parameters<typeof one>[3] = {}) => one(name, t, level, { to: out, ...o });
  late('pop', T.hop, -15);
  if (from < T.hop) {
    /* up he goes, like a cork */
    const s = ctx.createOscillator(); s.frequency.setValueAtTime(420, when(T.hop + 0.02)); s.frequency.exponentialRampToValueAtTime(1180, when(T.hop + 0.36));
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, when(T.hop + 0.02)); g.gain.linearRampToValueAtTime(db(-25), when(T.hop + 0.07)); g.gain.linearRampToValueAtTime(0, when(T.hop + 0.40));
    s.connect(g).connect(out); s.start(when(T.hop + 0.02)); s.stop(when(T.hop + 0.42)); nodes.push(s);
  }
  late('enter', T.land, -13); late('splash', T.land + 0.02, -22);
  late('tick', T.colon, -23); late('tick', T.paren, -23, { rate: 1.12 });
  late('pop', T.spring, -14);
  (['C4', 'E4', 'G4'] as const).forEach((n, i) => late(n, T.spring + 0.05 + i * 0.085, -17, { hall: 0.12 }));
  /* the whistle as it was meant */
  late('whistle', T.wave, -18, { hall: 0.10 });
  late('C5', T.wave + 0.62, -20, { hall: 0.2 }); late('G4', T.wave + 0.62, -22, { hall: 0.2 });
  return () => { for (const s of nodes) try { s.stop(); } catch { /* it has not begun */ } };
};

export const makeAll = (ctx: BaseAudioContext): Made => ({ ...(Object.fromEntries(Object.entries(makers).map(([k, f]) => [k, buffer(f())])) as Omit<Made, 'room'>), room: room(ctx) });

export const createFright = () => {
  let audio: AudioContext | undefined;
  let master: GainNode;
  let made: Partial<Made> = {};
  let end: (() => void) | undefined;
  let pressed = 0;
  let quiet = false;
  let run = 0;
  const open = () => {
    if (audio) return audio;
    audio = new AudioContext({ latencyHint: 'interactive' });
    master = audio.createGain();
    const limit = audio.createDynamicsCompressor();
    Object.assign(limit.threshold, { value: -8 }); limit.knee.value = 6; limit.ratio.value = 10; limit.attack.value = 0.002; limit.release.value = 0.12;
    const level = audio.createGain();
    level.gain.value = db(-4);
    master.connect(limit).connect(level).connect(audio.destination);
    return audio;
  };
  /** the sounds are made one after the other, so that nothing stutters; the first ones are heard when the computer falls */
  const left = Object.keys(makers).sort((a, b) => Number(['splash', 'thud'].includes(b)) - Number(['splash', 'thud'].includes(a))) as (keyof typeof makers)[];
  const bite = () => { const k = left.shift(); if (k) made[k] = buffer(makers[k]()); return left.length; };
  const begin = (from: number) => {
    const ctx = audio!;
    while (left.length) bite();
    made.room ??= room(ctx);
    end?.();
    const bus = ctx.createGain();
    bus.connect(master);
    const stop = score(ctx, bus, made as Made, ctx.currentTime - (performance.now() - pressed) / 1000 - Math.min(0.25, ctx.outputLatency || ctx.baseLatency || 0), from);
    end = () => { bus.gain.setTargetAtTime(0, ctx.currentTime, 0.015); setTimeout(() => { stop(); bus.disconnect(); }, 120); };
  };
  return {
    /** calculates the sounds; no browser needs to be asked for that */
    make() { const step = () => { try { if (bite() > 0) setTimeout(step, 70); } catch { /* no sound here */ } }; setTimeout(step, 200); },
    /** the hall depends on the machine's own rate */
    prepare() { setTimeout(() => { try { made.room ??= room(open()); } catch { /* no sound here */ } }, 400); },
    /** the computer falls into the water; only if sound is allowed already */
    plop(on: boolean) {
      if (!on || !navigator.userActivation?.hasBeenActive) return;
      const ctx = open();
      ctx.resume().then(() => { while (!made.splash) if (!bite()) break; const s = ctx.createBufferSource(); s.buffer = made.splash!; const g = ctx.createGain(); g.gain.value = db(-17); s.connect(g).connect(master); s.start(); }).catch(() => undefined);
    },
    /** a finger on the key: from now on sound is allowed */
    wake() { try { void open().resume(); } catch { /* no sound here */ } },
    /** `lead`: seconds before Enter counts, while he is pulled back in */
    async start(lead: number, loud: boolean) {
      const me = ++run;
      pressed = performance.now() + lead * 1000;
      quiet = !loud;
      try {
        const ctx = open();
        await ctx.resume();
        if (me !== run) return;
        master.gain.value = quiet ? 0 : 1;
        begin(lead ? -AGAIN : 0);
      } catch { /* the scene works without sound */ }
    },
    mute(on: boolean) { quiet = on; if (audio) master.gain.setTargetAtTime(on ? 0 : 1, audio.currentTime, 0.02); },
    skip() { run++; if (!audio || audio.state !== 'running') return; pressed = performance.now() - T.land * 1000; begin(T.land); },
    stop() { run++; end?.(); end = undefined; },
    rest() { setTimeout(() => audio?.state === 'running' && audio.suspend(), 4000); },
  };
};
