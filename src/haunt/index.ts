import { createPace } from '../pace';
import { BOARD } from './desk';
import { createFright } from './fright';
import { act, AGAIN, dawnAt, frozen, nightAt, SPOT, T, viewAt } from './play';
import type { Words } from './screen';
import { BLEED, createStage, FALL, type Box } from './stage';

/**
 * The old computer in "About me". It falls into the water, and his portrait lies in the editor on its screen.
 * Whoever presses Enter gets a short horror scene over the whole window; Esc leaves it at any time.
 */
export type Host = {
  /** may the scene be heard? */
  loud(): boolean;
  /** is the page making sounds right now? */
  alive(): boolean;
  mute(on: boolean): void;
  /** the music of the page steps aside */
  hush(on: boolean): void;
  /** something hits the water: where in the window, how hard */
  splash(x: number, y: number, power: number): void;
};
type Mode = 'wait' | 'fall' | 'calm' | 'show' | 'after';

export const createHaunt = async (el: HTMLElement, room: HTMLDialogElement, host: Host) => {
  const get = <T extends HTMLElement>(q: string, root: ParentNode = el) => root.querySelector<T>(q)!;
  const place = get('[data-place]');
  const button = get<HTMLButtonElement>('[data-enter]');
  const boo = get('[data-boo]');
  const words = get('span', boo);
  const dare = get('[data-dare]');
  const [night, slot] = [get('[data-night]', room), get('[data-slot]', room)];
  const quiet = get<HTMLButtonElement>('[data-quiet]', room);
  const photo = new Image();
  photo.src = el.dataset.photo!;
  const s = await createStage({ photo, words: JSON.parse(el.dataset.words!) as Words, small: innerWidth < 700 });
  await s.own(() => s.warm());
  /* a machine that paints without a graphics chip keeps the still picture */
  {
    const [gl, one] = [s.renderer.getContext(), new Uint8Array(4)];
    s.cover({ left: 0, top: 0, width: 560, height: 640 }, 1);
    s.done.add('hit').add('hit2').add('up').add('through');
    let cost = 1e3;
    for (let i = 0; i < 4 && (i < 2 || cost > 40); i++) {
      const a = performance.now();
      s.own(() => { s.arrive(6, 0); s.paint(s.rest({ left: 40, top: 60, width: 480, height: 499 })); });
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      cost = Math.min(cost, performance.now() - a);
    }
    s.done.clear();
    if (import.meta.env.DEV) console.info('one picture of the computer:', Math.round(cost), 'ms');
    if (cost > 90 && !(import.meta.env.DEV && location.search.includes('full'))) { s.free(); throw new Error(`too slow for the computer: ${Math.round(cost)} ms`); }
  }
  const sound = createFright();
  const canvas = s.canvas;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', get<HTMLImageElement>('.desk-still').alt);

  let mode: Mode = 'wait';
  let t = 0;
  let t0 = 0;
  let floats = Math.random() * 20;
  /* the scene is short, so it is judged quickly */
  const pace = createPace({ every: 16, least: 0.5 });
  const coarse = matchMedia('(pointer: coarse)').matches;
  const ratio = (w: number, h: number, most: number) => Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (w * h))) * pace.cap;

  /* ---------- in the page: the canvas is larger than the place of the computer, so that drops and petals are not cut off ---------- */
  let spot: Box = { left: 0, top: 0, width: 1, height: 1 };
  const settle = (up = 0.2) => {
    const [w, h] = [place.clientWidth, place.clientHeight];
    if (!w || !h) return;
    spot = { left: 0, top: 0, width: w, height: h };
    const box = { left: -Math.round(w * BLEED), top: -Math.round(w * up), width: Math.round(w * (1 + 2 * BLEED)), height: Math.round(h + w * (up + BLEED)) };
    canvas.style.left = `${box.left}px`;
    canvas.style.top = `${box.top}px`;
    s.cover(box, ratio(box.width, box.height, coarse ? 1.1e6 : 2.2e6));
    s.hem(spot);
    s.look(s.rest(spot));
    /* the button lies over the keyboard */
    const xs: number[] = [];
    const ys: number[] = [];
    for (const x of [-0.56, 0.59]) for (const z of [-0.21, 0.21]) { const p = s.where([x, z < 0 ? 0.10 : 0.02, BOARD.z + z]); xs.push(p.x); ys.push(p.y); }
    const [l, r, a, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    Object.assign(button.style, { left: `${l}px`, top: `${a}px`, width: `${r - l}px`, height: `${b - a + 6}px` });
  };

  /* ---------- the pointer: keys shine under it, he looks at it ---------- */
  let hover = 0;
  let over = false;
  const hand = { x: 0, y: 0, on: false };
  const eyes: [number, number] = [0, 0];
  button.addEventListener('pointerenter', () => (over = true));
  button.addEventListener('pointerleave', () => (over = false));
  button.addEventListener('focus', () => (over = button.matches(':focus-visible')));
  button.addEventListener('blur', () => (over = false));
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') Object.assign(hand, { x: e.clientX, y: e.clientY, on: true }); }, { passive: true });
  let greet = 0;
  el.addEventListener('pointerenter', () => mode === 'after' && (greet = Math.max(greet, 2.6)));
  let wave = 1;
  let lonely = 0;
  let placed = false;

  let wide = 0;
  /** his words, beside his head */
  const talk = () => {
    const up = mode === 'show' || mode === 'after' ? t > T.wave + 0.05 && t < T.wave + 7 : false;
    if (!up) { boo.classList.remove('is-up'); return; }
    const p = s.where([SPOT.at[0] + 0.02, SPOT.at[1] + 1.70 * SPOT.scale, SPOT.at[2]]);
    boo.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    /* it stays inside the window, also while the view still moves; the tail points at him */
    const right = mode === 'show' ? p.x : p.x + place.getBoundingClientRect().left;
    if (!boo.classList.contains('is-up')) wide = words.offsetWidth;
    boo.style.setProperty('--back', `${Math.max(0, Math.round(right - 34 + wide - (innerWidth - 12)))}px`);
    boo.classList.add('is-up');
  };

  /** the page gets dark from the edges, and light again in a ring that starts at Enter */
  const shade = (r: DOMRect, w: number, h: number) => {
    const { middle, edge } = nightAt(t);
    const [x, y] = [r.left + r.width / 2, r.top + r.height * 0.45];
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    night.style.background = `radial-gradient(circle at ${x.toFixed()}px ${y.toFixed()}px, rgb(1 6 10 / ${middle.toFixed(3)}) 12%, rgb(1 6 10 / ${edge.toFixed(3)}) ${(far * 0.8).toFixed()}px)`;
    if (dawnAt(t) < 0 || !middle) { night.style.maskImage = 'none'; return; }
    const { x: cx, y: cy, r: px, soft } = s.ring();
    night.style.maskImage = `radial-gradient(circle at ${cx.toFixed()}px ${cy.toFixed()}px, transparent ${Math.max(0, px - soft).toFixed()}px, #000 ${px.toFixed()}px)`;
  };

  const picture = (dt0: number) => {
    /* before he leaps the whole world stands still */
    const dt = mode === 'show' && frozen(t) ? 0 : dt0;
    floats += dt;
    s.flow(dt);
    hover += ((over ? 1 : 0) - hover) * Math.min(1, dt * 9);
    if (mode === 'show') {
      const [w, h] = [innerWidth, innerHeight];
      s.cover({ left: 0, top: 0, width: w, height: h }, ratio(w, h, coarse ? 1.5e6 : 2.9e6));
      canvas.style.left = canvas.style.top = '0';
      /* while it is dark, the page below is moved so that the whole computer is in sight when the light comes back */
      if (t > T.green && !placed) { placed = true; place.scrollIntoView({ block: 'center', behavior: 'instant' }); }
      const r = place.getBoundingClientRect();
      const home: Box = { left: r.left, top: r.top, width: r.width, height: r.height };
      s.hem(home);
      act(s, t, floats);
      s.paint(viewAt(t, s.rest(home), w, h));
      shade(r, w, h);
      room.classList.toggle('is-over', t > T.land);
      talk();
      return;
    }
    if (mode === 'fall') {
      s.arrive(t, dt, (x, y) => {
        el.classList.add('is-live');
        const r = place.getBoundingClientRect();
        host.splash(r.left + x, r.top + y, 1);
        sound.plop(host.alive());
      });
    } else if (mode === 'after') {
      const r = place.getBoundingClientRect();
      const p = s.where([SPOT.at[0], SPOT.at[1] + 1.4 * SPOT.scale, SPOT.at[2]]);
      const far = (v: number) => Math.max(-1, Math.min(1, v / 420));
      const to = hand.on ? [far(hand.x - r.left - p.x), far(r.top + p.y - hand.y)] : [0, 0];
      eyes[0] += (to[0] - eyes[0]) * Math.min(1, dt * 5);
      eyes[1] += (to[1] - eyes[1]) * Math.min(1, dt * 5);
      greet = Math.max(0, greet - dt);
      lonely += dt;
      if (lonely > 13) { lonely = 0; greet = 2.4; }
      wave += ((greet > 0 ? 1 : 0) - wave) * Math.min(1, dt * 6);
      act(s, t, floats, wave, hover, eyes);
      talk();
    } else {
      s.still(floats);
      s.board.press(0);
      const lit = s.shine(floats) + hover * 0.25;
      s.board.glow(lit);
      s.sea.glow.set(0.42, 0.96, lit * 0.8, 0);
    }
    if (mode !== 'after') { s.board.heat.value = hover * 0.55; }
    /* the key below the pointer goes down a little */
    if (over && hand.on) {
      const r = place.getBoundingClientRect();
      const q = s.ground(hand.x - r.left, hand.y - r.top, 0.085);
      if (mode !== 'after') s.board.down[3].set(q[0] - 0.015, q[1] - BOARD.z, 0.026, hover);
    } else if (mode !== 'after') s.board.down[3].w = 0;
    s.paint(s.rest(spot));
  };

  /* ---------- the loop: only while it can be seen ---------- */
  let seen = false;
  let running = false;
  let last = 0;
  let id = 0;
  const loop = (now: number) => {
    if (!running) return;
    id = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    /* 30 pictures in a second are enough while nothing happens */
    if ((mode === 'calm' || (mode === 'after' && t > T.end + 1)) && raw < 0.030) return;
    if (mode === 'show' && pace.skip(raw)) return;
    last = now;
    const dt = Math.min(0.05, raw);
    if (mode === 'show') {
      t = (now - t0) / 1000;
      pace.tell(raw); /* a new size is taken with the next picture */
    } else t += Math.min(0.12, raw);
    s.own(() => picture(dt));
    if (mode === 'fall' && t > FALL) { mode = 'calm'; settle(); if (hasty) press(); }
    if (mode === 'show' && t > T.end) leave();
  };
  const go = () => {
    const want = (seen || mode === 'show') && !document.hidden && mode !== 'wait';
    if (want === running) return;
    running = want;
    if (want) { last = performance.now(); id = requestAnimationFrame(loop); } else cancelAnimationFrame(id);
  };

  /* ---------- Enter ---------- */
  let hasty = false;
  const press = () => {
    if (mode === 'show' || mode === 'wait') return;
    /* pressed while the computer is still starting: it begins as soon as his picture is there */
    if (mode === 'fall') { hasty = true; sound.wake(); return; }
    hasty = false;
    const again = mode === 'after';
    s.done.clear();
    s.spray.clear();
    host.hush(true);
    host.splash(place.getBoundingClientRect().left + place.clientWidth / 2, place.getBoundingClientRect().top + place.clientHeight * 0.7, 0.6);
    sound.start(again ? AGAIN : 0, host.loud());
    quiet.setAttribute('aria-pressed', String(!host.loud()));
    slot.append(canvas);
    room.append(boo);
    room.showModal();
    room.focus({ preventScroll: true });
    mode = 'show';
    placed = false;
    greet = 2.2;
    wave = 1;
    lonely = 0;
    t0 = performance.now() + (again ? AGAIN * 1000 : 0);
    t = again ? -AGAIN : 0;
    go();
  };
  /** back into the page, he stays outside */
  const leave = () => {
    if (mode !== 'show') return;
    mode = 'after';
    t = Math.max(t, T.end);
    place.append(canvas, boo);
    settle();
    room.close();
    night.style.background = 'none';
    host.hush(false);
    sound.rest();
    dare.textContent = el.dataset.again!;
    s.own(() => picture(0));
    go();
  };
  const skip = () => {
    if (mode !== 'show' || t >= T.land) return;
    sound.skip();
    placed = true;
    t0 = performance.now() - T.land * 1000;
    t = T.land;
  };
  button.addEventListener('click', press);
  room.addEventListener('cancel', (e) => { e.preventDefault(); skip(); });
  room.addEventListener('close', () => mode === 'show' && (sound.stop(), leave()));
  /* keys that are pressed now are not for the page below */
  room.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.repeat && e.key === 'Enter') e.preventDefault(); });
  room.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  room.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  get('[data-skip-show]', room).addEventListener('click', skip);
  quiet.addEventListener('click', () => {
    const on = quiet.getAttribute('aria-pressed') !== 'true';
    quiet.setAttribute('aria-pressed', String(on));
    sound.mute(on);
    host.mute(on);
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || !seen || e.defaultPrevented || !['fall', 'calm', 'after'].includes(mode)) return;
    const at = document.activeElement;
    if (at && at !== document.body && !at.matches('dialog, main, [data-leaf], .leaf')) return;
    e.preventDefault();
    press();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'show') { sound.stop(); skip(); } go(); });
  /* the stone is closed while he crawls: everything ends at once */
  addEventListener('leafclose', () => { if (mode === 'show') { sound.stop(); leave(); } });
  canvas.addEventListener('webglcontextlost', () => { if (mode === 'show') { sound.stop(); leave(); } mode = 'wait'; go(); canvas.remove(); el.classList.remove('is-live', 'is-expected', 'is-awaited', 'is-slow', 'is-coming'); });

  new IntersectionObserver((list) => {
    const x = list[list.length - 1];
    seen = x.intersectionRatio > 0.12;
    if (mode === 'wait' && x.intersectionRatio > 0.5) {
      const r = place.getBoundingClientRect();
      place.prepend(canvas);
      sound.prepare();
      if (el.classList.contains('is-slow')) {
        /* its picture is there already: it only wakes up */
        settle();
        s.done.add('hit').add('hit2').add('up').add('through');
        s.own(() => s.arrive(FALL + 1, 0));
        el.classList.add('is-live');
        mode = 'calm';
      } else {
        settle(Math.max(0.2, Math.min(2.6, r.top / Math.max(1, r.width))));
        el.classList.add('is-coming');
        mode = 'fall';
        t = -0.4;
      }
    }
    go();
  }, { threshold: [0, 0.13, 0.3, 0.51, 0.8] }).observe(place);
  new ResizeObserver(() => { if (mode === 'calm' || mode === 'after') { s.own(() => { settle(); picture(0); }); } }).observe(place);
  return { stage: s, press, skip, get mode() { return mode; }, get time() { return t; }, set time(v: number) { t = v; t0 = performance.now() - v * 1000; } };
};
