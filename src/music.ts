/**
 * The sound of the bay. Nothing is recorded: instruments, water, wind, crickets and birds are worked out here.
 * One slow tune in 3/4 on D. At night it uses D F G A C; at sunrise F, C and Bb turn into E, B and C.
 */
const RATE = 24000;
const TAU = Math.PI * 2;
const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };
const hz = (n: string) => 440 * 2 ** ((PITCH[n.slice(0, -1)] + 12 * (Number(n.slice(-1)) + 1) - 69) / 12);
const db = (x: number) => 10 ** (x / 20);
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = () => random() * 2 - 1;
const level = (a: Float32Array<ArrayBuffer>) => {
  let m = 0;
  for (const v of a) m = Math.max(m, Math.abs(v));
  for (let i = 0; i < a.length; i++) a[i] /= m || 1;
  return a;
};
const make = (seconds: number, f: (t: number, n: number) => number) => {
  const a = new Float32Array(Math.round(seconds * RATE));
  for (let n = 0; n < a.length; n++) a[n] = f(n / RATE, n);
  return level(a);
};

/* ---------- instruments ---------- */

/** dan tranh: a plucked string */
const pluck = (f: number) => {
  const N = Math.round(RATE / f + 0.5);
  const e = new Float32Array(N);
  const d = new Float32Array(N);
  const raw = new Float32Array(Math.round(3.2 * RATE));
  let low = 0;
  for (let i = 0; i < N; i++) e[i] = low += 0.6 * (noise() - low);
  const P = Math.max(1, Math.round(N / 6));
  for (let i = 0; i < N; i++) d[i] = e[i] - e[(i + N - P) % N];
  const g = 10 ** (-3 / (f * 3));
  let p = 0;
  for (let n = 0; n < raw.length; n++) {
    const q = p + 1 === N ? 0 : p + 1;
    raw[n] = d[p];
    d[p] = g * 0.5 * (d[p] + d[q]);
    p = q;
  }
  const r = (f * (N - 0.5)) / RATE;
  const out = new Float32Array(Math.floor(raw.length / r) - 2);
  for (let i = 0; i < out.length; i++) {
    const x = i * r;
    const j = x | 0;
    out[i] = raw[j] * (1 - (x - j)) + raw[j + 1] * (x - j);
  }
  return level(out);
};
/** a piano with felt between hammer and string */
const felt = (f: number) => {
  const out = new Float32Array(Math.round(3.8 * RATE));
  for (let k = 1; k <= 8; k++) {
    const fk = f * k * Math.sqrt(1 + 4e-4 * k * k);
    if (fk > 6000) break;
    const a = 0.55 ** (k - 1) * Math.exp(-fk / 2500);
    const r = Math.exp(-1 / RATE / ((1.6 * (220 / f) ** 0.4) / (1 + 0.45 * (k - 1))));
    for (const s of [1, 1.0006]) {
      const w = (TAU * fk * s) / RATE;
      const c = 2 * r * Math.cos(w);
      let y1 = 0;
      let y2 = (-a * Math.sin(w)) / r;
      for (let n = 1; n < out.length; n++) {
        const y = c * y1 - r * r * y2;
        out[n] += y;
        y2 = y1;
        y1 = y;
      }
    }
  }
  let low = 0;
  for (let n = 0; n < 0.08 * RATE; n++) {
    const t = n / RATE;
    if (t < 0.01) out[n] *= 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.01);
    out[n] += (low += 0.08 * (noise() - low)) * 2 * Math.exp(-t / 0.012);
  }
  return level(out);
};
/** dan bau: one string, bent into each note */
const bau = (f: number, from: number) => {
  let ph = 0;
  return make(3, (t) => {
    const glide = Math.log2(from / f) * Math.exp(-t / 0.055);
    const shake = (18 / 1200) * Math.min(1, Math.max(0, (t - 0.35) / 0.5)) * Math.sin(TAU * 5.2 * t);
    ph += (TAU * f * 2 ** (glide + shake)) / RATE;
    return Math.sin(ph + (0.15 + 1.25 * Math.exp(-t / 0.2)) * Math.sin(ph)) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 1.5);
  });
};
const wood = () => make(0.2, (t) => (Math.sin(TAU * 820 * t) + 0.6 * Math.sin(TAU * 1310 * t)) * Math.exp(-t / 0.028) + (t < 0.003 ? noise() * 0.5 : 0));
const boom = () => {
  let ph = 0;
  let l = 0;
  return make(3, (t) => {
    ph += (TAU * 73.4 * (1 + 0.12 * Math.exp(-t / 0.09))) / RATE;
    l += 0.03 * (noise() - l);
    return (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph)) * Math.exp(-t / 0.8) * Math.min(1, t / 0.02) + l * 1.2 * Math.exp(-t / 0.5);
  });
};
const drop = () => {
  let ph = 0;
  return make(0.16, (t) => {
    ph += (TAU * 1000 * (1 + Math.min(1, t / 0.07))) / RATE;
    return Math.sin(ph) * Math.exp(-t / 0.035) * Math.min(1, t / 0.003);
  });
};
/** a card slides off the pile */
const flick = () => {
  let l = 0;
  return make(0.16, (t) => { const n = noise(); l += 0.35 * (n - l); return (n - l) * Math.exp(-t / 0.022) * Math.min(1, t / 0.004) + 0.5 * Math.sin(TAU * 170 * t) * Math.exp(-t / 0.026) + (n - l) * 0.35 * Math.exp(-(((t - 0.07) / 0.02) ** 2)); });
};
const press = () => make(0.12, (t) => Math.sin(TAU * 260 * t) * Math.exp(-t / 0.024) + 0.35 * Math.sin(TAU * 1500 * t) * Math.exp(-t / 0.006));
const splash = () => make(0.7, (t) => noise() * Math.exp(-t / 0.11) * Math.min(1, t / 0.01));
const pink = () => {
  const b = [0, 0, 0];
  const a = make(9, () => {
    const w = noise();
    b[0] = 0.99765 * b[0] + w * 0.099046;
    b[1] = 0.963 * b[1] + w * 0.2965164;
    b[2] = 0.57 * b[2] + w * 1.0526913;
    return b[0] + b[1] + b[2] + w * 0.1848;
  });
  /* the end runs into the beginning */
  const n = RATE;
  for (let i = 0; i < n; i++) a[i] = a[i] * Math.sqrt(i / n) + a[a.length - n + i] * Math.sqrt(1 - i / n);
  return a.slice(0, a.length - n);
};
const cricket = () => make(0.62, (t) => Math.sin(TAU * 4300 * t) * Math.max(0, Math.sin(TAU * 14 * t)) ** 2 * Math.min(1, t / 0.05) * Math.min(1, (0.62 - t) / 0.1));
const chirp = (k: number) => {
  let ph = 0;
  return make(0.5, (t) => {
    const u = (t * (5 + k)) % 1;
    ph += (TAU * (2500 + 1100 * Math.sin(u * 3.1 + k) + 420 * k)) / RATE;
    return Math.sin(ph) * Math.sin(Math.PI * u) ** 2 * (t < 0.42 ? 1 : 0);
  });
};
const egret = () => {
  let ph = 0;
  return make(0.34, (t) => {
    ph += (TAU * (430 - 320 * t)) / RATE;
    return Math.tanh(3 * Math.sin(ph + 2.2 * Math.sin(ph * 0.5))) * Math.sin(Math.PI * Math.min(1, t / 0.34)) * (0.7 + 0.3 * noise());
  });
};

/* ---------- the tune ---------- */

const BEAT = 60 / 72;
const BAR = 3 * BEAT;
type Note = [name: string, beats: number];
const NIGHT: Note[][] = 'A4:2,C5:1|D5:3|C5:1,A4:1,G4:1|A4:1,r:2|G4:2,A4:1|C5:2,G4:1|F4:1,G4:2|A4:1,r:2|F5:2,D5:1|G5:3|F5:1,D5:1,C5:1|D5:1,r:2|C5:2,A4:1|G4:2,F4:1|A4:1,G4:1,F4:1|D4:3'
  .split('|')
  .map((b) => b.split(',').map((n) => { const [a, c] = n.split(':'); return [a, Number(c)]; }));
const D = ['D2', 'A3', 'F4'];
const G = ['G2', 'C4', 'D4'];
const Bb = ['Bb2', 'C4', 'F4'];
const A = ['A2', 'G3', 'C4'];
const F = ['F3', 'C4', 'D4'];
const CHORDS = [D, D, G, G, Bb, Bb, A, A, F, F, Bb, Bb, G, A, D, D];
const dawn = (n: string) => n.replace(/^F/, 'E').replace(/^C/, 'B').replace(/^Bb2/, 'C3').replace(/^B(\d)$/, (_, o) => (o === '5' ? 'B4' : o === '4' ? 'B3' : `B${o}`));
/* C5 becomes B4, C4 becomes B3: the note below, not the one a seventh above */

export type Voice = 'lantern' | 'water' | 'firefly' | 'boy' | 'hat' | 'boat' | 'bird' | 'fish' | 'junk' | 'cliff' | 'moon' | 'sky' | 'slab' | 'card' | 'press' | 'light' | 'paper';

/** `live` is called when the browser lets the sound out, or takes it back */
export const createMusic = (o: { live?: () => void } = {}) => {
  const audio = new AudioContext({ latencyHint: 'interactive' });
  const out = audio.createDynamicsCompressor();
  out.threshold.value = -9;
  out.ratio.value = 8;
  out.attack.value = 0.004;
  out.release.value = 0.2;
  const master = audio.createGain();
  master.gain.value = 0;
  const veil = audio.createBiquadFilter();
  veil.type = 'lowpass';
  veil.frequency.value = 16000;
  veil.Q.value = -3;
  veil.connect(master).connect(out).connect(audio.destination);
  /* cards, buttons and lanterns lie close to the ear, in front of the veil */
  const close = audio.createGain();
  close.gain.value = 1.3;
  close.connect(out);
  audio.onstatechange = () => o.live?.();
  /* a wide room out of four echoes that feed each other: lighter for phones than a recorded one */
  const room = audio.createGain();
  const wet = audio.createGain();
  wet.gain.value = 0.34;
  wet.connect(veil);
  const lines = [0.0797, 0.1031, 0.1279, 0.1523].map((s) => {
    const d = audio.createDelay(0.3);
    d.delayTime.value = s;
    const f = audio.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 3200;
    f.Q.value = -3; /* no peak at the edge, or the echoes would whistle */
    const g = audio.createGain();
    g.gain.value = 0.8;
    room.connect(d);
    d.connect(f).connect(g);
    d.connect(wet);
    return { d, g };
  });
  lines.forEach((l, i) => l.g.connect(lines[(i + 1) % 4].d));

  const store = new Map<string, AudioBuffer>();
  const recipe: Record<string, (arg: string) => Float32Array<ArrayBuffer>> = {
    pluck: (n) => pluck(hz(n)), felt: (n) => felt(hz(n)), bau: (n) => { const [a, b] = n.split('<'); return bau(hz(a), hz(b ?? a)); },
    wood, boom, drop, splash, flick, press, pink, cricket, egret, chirp: (n) => chirp(Number(n)),
  };
  const sound = (kind: string, arg = '') => {
    const key = `${kind}:${arg}`;
    let b = store.get(key);
    if (!b) {
      const a = recipe[kind](arg);
      b = audio.createBuffer(1, a.length, RATE);
      b.copyToChannel(a, 0);
      store.set(key, b);
    }
    return b;
  };
  const play = (kind: string, arg: string, volume: number, when = 0, o: { pan?: number; room?: number; rate?: number; near?: boolean } = {}) => {
    const s = audio.createBufferSource();
    s.buffer = sound(kind, arg);
    s.playbackRate.value = o.rate ?? 1;
    const g = audio.createGain();
    g.gain.value = db(volume);
    const p = audio.createStereoPanner();
    p.pan.value = o.pan ?? 0;
    s.connect(g).connect(p).connect(o.near ? close : veil);
    if (o.room !== 0) {
      const r = audio.createGain();
      r.gain.value = o.room ?? 0.5;
      p.connect(r).connect(room);
    }
    s.start(Math.max(audio.currentTime, when));
  };

  /* water and wind never stop */
  const bed = (freq: number, q: number, volume: number, swing: number, seconds: number) => {
    const s = audio.createBufferSource();
    s.buffer = sound('pink');
    s.loop = true;
    const f = audio.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = audio.createGain();
    g.gain.value = db(volume);
    const slow = audio.createOscillator();
    slow.frequency.value = 1 / seconds;
    const depth = audio.createGain();
    depth.gain.value = db(volume) * swing;
    slow.connect(depth).connect(g.gain);
    slow.start();
    s.connect(f).connect(g).connect(veil);
    s.start(0, Math.random() * 7);
    return { f, g };
  };
  let wind: ReturnType<typeof bed> | undefined;

  /* the pad under the chords */
  const pads = audio.createGain();
  pads.gain.value = db(-31);
  const soft = audio.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 600;
  soft.Q.value = -3;
  pads.connect(soft).connect(veil);
  soft.connect(room);
  const hold = (names: string[], when: number, seconds: number) => {
    for (const n of names)
      for (const c of [-5, 5]) {
        const s = audio.createOscillator();
        s.type = 'triangle';
        s.frequency.value = hz(n);
        s.detune.value = c;
        const g = audio.createGain();
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(0.5, when + 1.6);
        g.gain.setValueAtTime(0.5, when + seconds);
        g.gain.linearRampToValueAtTime(0, when + seconds + 2.4);
        s.connect(g).connect(pads);
        s.start(when);
        s.stop(when + seconds + 2.5);
      }
  };

  const now = { k: 0, moved: false, chord: D, day: false };
  let bar = 0;
  let next = 0;
  let began = 0;
  let last = 'A4';
  let timer = 0;
  let silent = 0;
  const say = (n: string) => (now.day ? dawn(n) : n);
  const oneBar = (t: number) => {
    const day = now.k > 0.88;
    if (day !== now.day) {
      now.day = day;
      /* one silent bar, then the sun and the brighter notes */
      if (day) { silent = 1; bar = 0; }
    }
    if (silent) { silent--; return; }
    const i = bar++ % 16;
    const chord = CHORDS[i].map(say);
    now.chord = chord;
    soft.frequency.setTargetAtTime(day ? 1800 : now.k > 0.66 ? 1400 : 640, t, 2);
    pads.gain.setTargetAtTime(db(day ? -35 : -31), t, 1.5);
    if (i % 2 === 0 || CHORDS[i] !== CHORDS[i - 1]) hold([chord[0].replace('2', '3'), chord[1], chord[2]], t, CHORDS[i + 1] === CHORDS[i] ? 2 * BAR : BAR);
    if (!now.moved) return; /* before the first stroke there is only the pad, and the visitor */
    const night = now.k > 0.2 && now.k < 0.66;
    const melody = !night || i < 2 || i === 8 || i === 9;
    if (!night || i % 2 === 0) {
      play('felt', chord[0], day ? -22 : -23, t, { pan: -0.15 });
      play('felt', chord[1], -27, t + BEAT, { pan: 0.1 });
      play('felt', chord[2], -27, t + BEAT + 0.02, { pan: 0.2 });
    }
    if (melody) {
      let at = t;
      for (const [raw, beats] of NIGHT[i]) {
        if (raw !== 'r') {
          const n = say(raw);
          if (now.k < 0.66) { play('bau', `${n}<${last}`, -19, at + 0.07, { pan: 0.05, room: 0.8 }); last = n; }
          else { play('felt', n, -16, at, { room: 0.6 }); if (day) play('pluck', n.replace(/\d/, (o) => String(Number(o) + 1)), -20, at + 0.03, { pan: 0.35, room: 0.8 }); }
        }
        at += beats * BEAT;
      }
    }
    if ([5, 7, 13, 15].includes(i)) play('wood', '', -25, t + 2 * BEAT, { pan: -0.25 });
    if (now.k < 0.72) for (let c = 0; c < 3; c++) if (Math.random() < 0.5) play('cricket', '', -37, t + Math.random() * BAR, { pan: Math.random() * 1.6 - 0.8, room: 0.2, rate: 0.94 + Math.random() * 0.1 });
    if (now.k > 0.7) for (let c = 0; c < (day ? 4 : 1); c++) if (Math.random() < 0.6) play('chirp', String(Math.floor(Math.random() * 3)), (day ? -25 : -31) - Math.random() * 5, t + Math.random() * BAR, { pan: Math.random() * 1.8 - 0.9, room: 0.9 });
  };
  const tick = () => {
    if (next < audio.currentTime) next = audio.currentTime + 0.12;
    while (next < audio.currentTime + 0.35) { oneBar(next); began = next; next += BAR; }
  };

  /* the notes that the visitor plays are taken from the scale of the moment */
  let turn = 0;
  const pick = (list: string[]) => say(list[turn++ % list.length]);
  let on = false;
  let ready = false;
  let back = false;
  return {
    get on() { return on; },
    /** it can be heard */
    get live() { return on && audio.state === 'running'; },
    /** how far the bar has gone, 0 to 1; -1 when it is quiet */
    beat: () => (on && began ? ((((audio.currentTime - began) / BAR) % 1) + 1) % 1 : -1),
    async set(want: boolean) {
      on = want;
      if (want) {
        /* this waits until the visitor has clicked, if the browser wants it so */
        if (audio.state !== 'running') await audio.resume();
        if (!on) return;
        if (!ready) {
          ready = true;
          bed(480, 0.6, -27, 0.35, 7.7);
          wind = bed(420, 1.2, -32, 0.5, 14);
          /* get the rest ready in small bites, so that nothing stutters */
          const list = [...['D4', 'A4', 'C5', 'D5', 'F5', 'G5', 'A5', 'E5', 'B4'].map((n) => ['pluck', n]), ...['D2', 'A3', 'F4', 'G2', 'C4', 'D4', 'Bb2', 'A2', 'G3', 'F3', 'E4', 'B3', 'C3', 'E3'].map((n) => ['felt', n]), ['wood', ''], ['boom', ''], ['drop', ''], ['splash', ''], ['cricket', ''], ['egret', '']];
          const bite = () => { const x = list.shift(); if (!x) return; sound(x[0], x[1]); setTimeout(bite, 40); };
          setTimeout(bite, 400);
        }
        clearInterval(timer);
        timer = window.setInterval(tick, 90);
        tick();
      } else clearInterval(timer);
      master.gain.setTargetAtTime(want ? 1.3 : 0, audio.currentTime, want ? 0.5 : 0.12);
      if (!want) setTimeout(() => !on && audio.suspend(), 700);
    },
    /** `k` runs from 0 at dusk to 1 at sunrise */
    where(k: number, speed: number) {
      now.k = k;
      if (speed > 0.4) now.moved = true;
      if (wind && on) wind.g.gain.setTargetAtTime(db(-32) * (1 + speed * 0.55), audio.currentTime, 0.5);
    },
    /** while a stone is being read, the music steps back */
    aside(yes: boolean) {
      back = yes;
      veil.frequency.setTargetAtTime(yes ? 700 : 16000, audio.currentTime, 0.25);
      if (on) master.gain.setTargetAtTime(yes ? 0.5 : 1.3, audio.currentTime, 0.3);
    },
    /** nothing of it is heard for a while */
    hush(yes: boolean) {
      if (on) master.gain.setTargetAtTime(yes ? 0 : back ? 0.5 : 1.3, audio.currentTime, yes ? 0.12 : 0.9);
    },
    stroke(kind: 'catch' | 'exit', power: number) {
      if (!on || audio.state !== 'running') return;
      if (kind === 'catch') play('splash', '', -24 + power * 3, 0, { pan: -0.1, rate: 0.55 + Math.random() * 0.12 });
      else for (let i = 0; i < 4; i++) play('drop', '', -29 - i * 1.8, audio.currentTime + 0.05 + i * (0.11 + Math.random() * 0.08), { rate: 0.8 + Math.random() * 0.7 });
    },
    /** a stone comes up: a climbing row of plucks, a deep tone, then three notes for the letters */
    rise() {
      if (!on || audio.state !== 'running') return;
      const t = audio.currentTime;
      ['D4', 'F4', 'G4', 'A4', 'C5', 'D5'].forEach((n, i) => play('pluck', say(n), -27 + i, t + i * 0.075, { pan: 0.3 }));
      play('boom', '', -13, t + 0.42, { pan: 0.15 });
      play('splash', '', -21, t + 0.45, { pan: 0.25, rate: 0.36 });
      ['A3', 'D4', 'A4'].forEach((n, i) => play('felt', n, -19, t + 1.5 + i * 0.28, { pan: 0.2 }));
    },
    touch(v: Voice, far = 0, i = 0) {
      if (!on || audio.state !== 'running') return;
      const t = audio.currentTime;
      const pan = 0.25;
      if (v === 'card') play('flick', '', -13, t, { near: true, room: 0.12, pan: i ? -0.15 : -0.3, rate: 0.88 + (i % 5) * 0.06 });
      else if (v === 'press') play('press', '', -15, t, { near: true, room: 0.1 });
      else if (v === 'paper') { play('flick', '', -15, t, { near: true, room: 0.2, rate: 0.55 }); play('flick', '', -18, t + 0.12, { near: true, room: 0.2, rate: 0.7 }); ['D5', 'A4', 'D5'].forEach((n, k) => play('pluck', say(n), -20, t + 0.25 + k * 0.12, { near: true, room: 0.9 })); }
      else if (v === 'light') play('pluck', say(['D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'F5', 'G5', 'A5', 'G5', 'F5', 'D5'][i % 12]), -17, t, { near: true, room: 0.8 });
      else if (v === 'lantern') { play('pluck', say(['A4', 'D5', 'F5', 'G5', 'C5'][i % 5]), -15, 0, { pan, room: 0.9 }); play('pluck', say('D5'), -26, t + 0.22, { room: 1 }); }
      else if (v === 'water') { play('pluck', say(far > 0.4 ? 'D5' : ['D4', 'G4', 'A4', 'F4'][turn++ % 4]), -18, 0, { room: 0.8 }); play('drop', '', -24, 0, { rate: 0.8 + Math.random() * 0.4 }); }
      else if (v === 'firefly') ['G5', 'A5', 'D5'].forEach((n, k) => play('pluck', say(n), -24, t + k * 0.09, { pan: k * 0.4 - 0.4, room: 1 }));
      else if (v === 'boy') ['D4', 'G4', 'A4'].forEach((n, k) => play('felt', say(n), -17, t + k * 0.16));
      else if (v === 'hat') ['G5', 'F5', 'D5', 'A4'].forEach((n, k) => play('pluck', say(n), -20, t + k * 0.1));
      else if (v === 'boat') { play('wood', '', -17, t); play('wood', '', -20, t + 0.17, { rate: 1.12 }); }
      else if (v === 'bird') { play('egret', '', -27, t, { pan: 0.4 }); play('egret', '', -30, t + 0.3, { pan: -0.2, rate: 1.12 }); ['A4', 'C5', 'D5'].forEach((n, k) => play('pluck', say(n), -24, t + 0.1 + k * 0.12, { room: 1 })); }
      else if (v === 'fish') { ['D5', 'F5', 'A5'].forEach((n, k) => play('pluck', say(n), -21, t + k * 0.08)); play('splash', '', -22, t + 0.95, { rate: 0.8 }); }
      else if (v === 'junk') { play('boom', '', -22, t, { rate: 2.02, pan: -0.4 }); play('felt', say('D4'), -24, t + 0.2, { pan: -0.4, room: 1 }); }
      else if (v === 'cliff') { play('wood', '', -25, t, { rate: 0.6, room: 1 }); play('felt', 'D3', -22, t + 0.05, { room: 1 }); play('felt', 'A3', -28, t + 0.5, { room: 1, pan: -0.5 }); }
      else if (v === 'moon') now.chord.forEach((n, k) => play('felt', n.replace('2', '3'), -19, t + k * 0.07, { room: 1 }));
      else if (v === 'slab') { play('felt', 'D3', -18, t); play('felt', 'A3', -20, t + 0.03); }
      else play('pluck', pick(['A4', 'C5', 'D5', 'F5', 'G5']), -22, 0, { room: 1 });
    },
  };
};
