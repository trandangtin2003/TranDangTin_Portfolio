/** The boat trip: scrolling rows the boat, a stone comes up at each stop and opens one part of the portfolio. */
import { createBay, REACH, STOPS, type Bay, type Touched } from './bay/bay';
import type { createMusic } from './music';

type Music = ReturnType<typeof createMusic>;
const $ = <T extends HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q)!;
const $$ = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const root = document.documentElement;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export type JourneyOptions = { music: () => Music | undefined; /** the bay cannot be shown any more */ fail: () => void };

export async function createJourney(o: JourneyOptions) {
  const host = $('[data-bay]');
  const way = $('[data-way]');
  const raft = $('[data-raft]');
  const veil = $('[data-veil]');
  const button = $<HTMLButtonElement>('[data-open]');
  const hint = $('[data-hint]');
  const links = $$<HTMLAnchorElement>('[data-stop]');
  const ids = links.map((a) => a.dataset.stop!);

  /* ---------- how far the page is scrolled, and what that means on the water ---------- */
  let high = 0;
  let leg = 0;
  let dwell = 0;
  let lead = 0;
  let widthThen = 0;
  const REST = 0.5; /* while a stone stands, scrolling still moves the boat a little */
  const measure = () => {
    /* phones change the height while scrolling; only a new width is a new screen */
    if (root.clientWidth === widthThen && Math.abs(innerHeight - high) < 140) return;
    widthThen = root.clientWidth;
    high = innerHeight;
    leg = clamp(high * 1.18, 640, 1100);
    dwell = clamp(high * 0.62, 340, 600);
    lead = 0;
    way.style.height = `${Math.round(STOPS.length * (leg + dwell) - dwell * 0.35)}px`;
  };
  const goalAt = (y: number) => {
    let from = lead;
    let s = 0;
    for (const stop of STOPS) {
      const a = stop.s - REST;
      if (y < from + leg) return s + (a - s) * clamp((y - from) / leg, 0, 1);
      from += leg;
      if (y < from + dwell) return a + 2 * REST * ((y - from) / dwell);
      from += dwell;
      s = stop.s + REST;
    }
    return s;
  };
  /** the other way round, so that a turned phone stays where it was */
  const yAt = (goal: number) => {
    let from = lead;
    let s = 0;
    for (const stop of STOPS) {
      const a = stop.s - REST;
      if (goal <= a) return from + (leg * (goal - s)) / (a - s);
      from += leg;
      if (goal <= stop.s + REST) return from + (dwell * (goal - a)) / (2 * REST);
      from += dwell;
      s = stop.s + REST;
    }
    return from;
  };
  const yOf = (i: number) => Math.min(lead + (i + 1) * leg + i * dwell + dwell * 0.5, root.scrollHeight - innerHeight);
  measure();

  /* ---------- the bay ---------- */
  await Promise.all(['700 100px Arima', '600 40px Arima'].map((f) => document.fonts.load(f, 'Trần Đăng Tín Kinh nghiệm Giới thiệu ở')));
  const icons: Record<string, string> = { about: 'about', experience: 'work', games: 'games', skills: 'skills', contact: 'contact' };
  const carvings = links.map((a) => ({ icon: icons[a.dataset.stop!], title: a.textContent!, line: a.dataset.carved!, font: 'Arima' }));
  let stop = -1;
  let lost = 0;
  const say = (text: string) => ($('[data-label]', hint).textContent = text);
  const bay: Bay = await createBay(host, {
    carvings,
    onStop(i) {
      stop = i;
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      if (i < 0) button.classList.remove('is-up');
      else {
        links[i].classList.add('is-seen');
        $('[data-label]', button).textContent = `: ${carvings[i].title}`;
      }
    },
    onRise: () => o.music()?.rise(),
    onStroke: (kind, power) => o.music()?.stroke(kind, power),
    beat: () => o.music()?.beat() ?? -1,
    onLost() {
      root.classList.remove('is-painted');
      lost = window.setTimeout(o.fail, 3000);
    },
    onBack() {
      clearTimeout(lost);
      root.classList.add('is-painted');
    },
    onTouch(what: Touched, far, i) {
      if (what === 'slab') { o.music()?.touch('slab'); open(i); }
      else o.music()?.touch(what, far, i);
    },
  });
  /* nobody should sail past a stone: the first time, the boat waits until it has stood for a moment */
  const seen = STOPS.map(() => false);
  let stood = 0;
  let push = -9999; /* the last turn of the wheel or move of a finger */
  for (const type of ['wheel', 'touchmove']) addEventListener(type, () => (push = performance.now()), { passive: true });
  const step = () => {
    if (root.clientWidth !== widthThen) return; /* the screen was turned: the place is put right in a moment */
    let goal = clamp(goalAt(scrollY), 0, REACH);
    if (goal - bay.boat.s > 45 && performance.now() - push > 1500) {
      /* the scrollbar or the End key: that is a jump, not a row */
      const i = STOPS.reduce((near, p, k) => (Math.abs(p.s - goal) < Math.abs(STOPS[near].s - goal) ? k : near), 0);
      go(i);
      return;
    }
    const wait = STOPS.findIndex((p, i) => !seen[i] && goal > p.s);
    if (wait >= 0) goal = STOPS[wait].s;
    bay.state.goal = goal;
    root.classList.toggle('is-off', scrollY > innerHeight * 0.5);
  };
  bay.state.goal = clamp(goalAt(scrollY), 0, REACH);
  bay.put(bay.state.goal);
  await bay.warm();
  if (import.meta.env.DEV) Object.assign(window, { bay });

  /* ---------- what follows the boat on the page ---------- */
  let running = false;
  let wanted = -1; /* a stone that should open by itself when it stands */
  let then = 0;
  const follow = (now = 0) => {
    if (!running) return;
    requestAnimationFrame(follow);
    const dt = Math.min(0.1, Math.max(0, now - then) / 1000);
    then = now;
    if (shown >= 0) return;
    if (stop >= 0 && !seen[stop] && bay.where(stop).up > 0.9) {
      stood += dt;
      if (stood > 1.2) {
        seen[stop] = true;
        stood = 0;
        if (scrollY > yOf(stop) + dwell * 0.5) scrollTo({ top: yOf(stop), behavior: 'instant' });
        step();
      }
    }
    if (wanted >= 0 && wanted === stop && bay.where(stop).up > 0.94) {
      const i = wanted;
      wanted = -1;
      open(i);
      return;
    }
    const s = bay.boat.s;
    /* the stops stand at 10, 30, 50, 70 and 90 per cent of the river */
    let along = 0;
    let from = 0;
    STOPS.forEach((p, i) => { if (s > from) along = 0.02 + ((i ? 0.08 + (i - 1) * 0.2 : 0) + clamp((s - from) / (p.s - from), 0, 1) * (i ? 0.2 : 0.08)); from = p.s; });
    raft.style.setProperty('--along', along.toFixed(4));
    o.music()?.where(s / REACH, Math.min(1, Math.abs(bay.boat.speed) / 6));
    const on = stop >= 0 && bay.where(stop).up > 0.86;
    if (on) {
      const w = bay.where(stop);
      const [bw, bh] = [button.offsetWidth || 190, 48];
      const x = clamp((w.left + w.right) / 2 - bw / 2, 12, innerWidth - bw - 12);
      const y = innerHeight < 500 ? clamp(w.bottom - 16, 60, innerHeight - bh - 46) : clamp(w.bottom - bh * (innerWidth > innerHeight ? 0.35 : 0.85), 80, innerHeight - bh - 92);
      button.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    if (button.hidden === on) button.hidden = !on;
    if (on && !button.classList.contains('is-up')) requestAnimationFrame(() => button.classList.add('is-up'));
  };

  /* ---------- the stone as a page ---------- */
  const dialog = $<HTMLDialogElement>('[data-stone]');
  const body = $('[data-body]', dialog);
  const leaves = $('[data-leaves]');
  const nextButton = $<HTMLButtonElement>('[data-next]', dialog);
  let shown = -1;
  let entry = false; /* this page added one step to the browser's history */
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const grow = (leaf: HTMLElement, i: number, back = false) => {
    const w = bay.where(i);
    if (still.matches || w.up < 0.5) return Promise.resolve();
    const r = leaf.getBoundingClientRect();
    const tall = Math.min(r.height, innerHeight);
    const from = { transform: `translate(${(w.left + w.right) / 2 - (r.left + r.width / 2)}px, ${w.top - r.top}px) scale(${(w.right - w.left) / r.width}, ${(w.bottom - w.top) / tall})`, opacity: 0.2 };
    const frames = [from, { transform: 'none', opacity: 1 }];
    return leaf.animate(back ? frames.reverse() : frames, { duration: back ? 260 : 460, easing: back ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.18,.9,.25,1.02)' }).finished.catch(() => undefined);
  };
  const open = (i: number, push = true) => {
    if (shown === i || i < 0) return;
    if (shown >= 0) put(shown);
    shown = i;
    const leaf = document.getElementById(ids[i])!;
    body.append(leaf);
    nextButton.parentElement!.hidden = i === ids.length - 1;
    if (i < ids.length - 1) $('[data-label]', nextButton).textContent = carvings[i + 1].title;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    leaf.focus({ preventScroll: true });
    o.music()?.aside(true);
    /* the bay rests while he is read; his video gets the graphics chip for itself */
    grow(leaf, i).then(() => shown === i && bay.stop());
    if (entry) history.replaceState({ stone: i }, '', `#${ids[i]}`);
    else if (push && location.hash !== `#${ids[i]}`) { history.pushState({ stone: i }, '', `#${ids[i]}`); entry = true; }
    dialog.setAttribute('aria-labelledby', `${ids[i]}-title`);
    dispatchEvent(new Event('leafopen'));
  };
  const put = (i: number) => {
    /* back to its place among the five */
    const leaf = document.getElementById(ids[i])!;
    const after = ids.slice(i + 1).map((id) => document.getElementById(id)!).find((el) => el.parentElement === leaves);
    leaves.insertBefore(leaf, after ?? null);
  };
  const close = async (tidy = true) => {
    if (shown < 0) return;
    const i = shown;
    shown = -1;
    dispatchEvent(new Event('leafclose'));
    o.music()?.aside(false);
    if (running) bay.start();
    if (dialog.open) { await grow(document.getElementById(ids[i])!, i, true); dialog.close(); }
    put(i);
    if (!tidy) return;
    if (entry) { entry = false; history.back(); } else history.replaceState(null, '', location.pathname + location.search);
  };
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target === body) close(); });
  $('[data-shut]', dialog).addEventListener('click', () => close());
  nextButton.addEventListener('click', async () => {
    const i = shown;
    await close(false);
    history.replaceState(null, '', location.pathname + location.search);
    go(i + 1);
    wanted = i + 1;
  });
  /* whoever takes the oar again decides for himself */
  for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, () => (wanted = -1), { passive: true });
  addEventListener('popstate', () => {
    if (!running) return;
    const i = ids.indexOf(location.hash.slice(1));
    if (i < 0) { entry = false; close(false); } else if (shown !== i) { go(i, true); open(i, false); }
  });
  button.addEventListener('click', () => { o.music()?.touch('slab'); open(stop); });
  button.addEventListener('focus', () => bay.focus(stop));
  button.addEventListener('blur', () => bay.focus(-1));
  button.addEventListener('pointerenter', () => bay.focus(stop));
  button.addEventListener('pointerleave', () => bay.focus(-1));

  /* ---------- going to a stop: near ones are rowed to, far ones appear out of the mist ---------- */
  const go = (i: number, now = false) => {
    const y = i < 0 ? 0 : yOf(i);
    const goal = goalAt(y);
    STOPS.forEach((_, k) => k < i && (seen[k] = true));
    if (!now && Math.abs(goal - bay.boat.s) < 48) { scrollTo({ top: y, behavior: still.matches ? 'instant' : 'smooth' }); return; }
    const jump = () => { scrollTo({ top: y, behavior: 'instant' }); bay.put(clamp(now ? goal : goal - (i < 0 ? 0 : 13), 0, REACH)); bay.state.goal = goal; };
    if (now) { jump(); return; }
    veil.classList.add('is-down');
    setTimeout(() => { jump(); setTimeout(() => veil.classList.remove('is-down'), 60); }, 340);
  };
  const plain = (e: MouseEvent) => !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;
  links.forEach((a, i) => a.addEventListener('click', (e) => { if (!running || !plain(e)) return; e.preventDefault(); if (stop === i && bay.where(i).up > 0.5) open(i); else { go(i); wanted = i; } }));
  $('[data-home]').addEventListener('click', (e) => { if (!running) return; e.preventDefault(); go(-1); });
  $('[data-skip]').addEventListener('click', (e) => { if (!running) return; e.preventDefault(); go(0, true); open(0); });

  /* ---------- pointer ---------- */
  let down: { x: number; y: number; t: number } | null = null;
  host.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const h = bay.point(e.clientX, e.clientY); host.style.cursor = ['water', 'sky', 'cliff'].includes(h.what) ? '' : 'pointer'; });
  host.addEventListener('pointerleave', () => bay.leave());
  host.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  host.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12 || performance.now() - down.t > 700) return;
    bay.touch(e.clientX, e.clientY);
  });

  addEventListener('keydown', (e) => { if (running && shown < 0 && e.key === 'Enter' && stop >= 0 && (e.target === document.body || e.target === root)) { e.preventDefault(); open(stop); } });
  document.addEventListener('visibilitychange', () => { if (!running) return; if (document.hidden) bay.stop(); else if (shown < 0) bay.start(); });

  /* ---------- start and stop ---------- */
  let timer = 0;
  addEventListener('scroll', () => running && step(), { passive: true });
  addEventListener('resize', () => { if (!running) return; clearTimeout(timer); timer = window.setTimeout(() => {
    const goal = bay.state.goal;
    measure();
    scrollTo({ top: yAt(goal), behavior: 'instant' });
    bay.resize();
    bay.paint();
  }, 120); });
  return {
    start(at?: string, place = 0) {
      if (running) return;
      running = true;
      history.scrollRestoration = 'manual';
      widthThen = 0;
      measure();
      bay.resize();
      const i = ids.indexOf(at ?? '');
      if (i >= 0) { go(i, true); open(i, false); } else {
        scrollTo({ top: place * (root.scrollHeight - innerHeight), behavior: 'instant' });
        const goal = clamp(goalAt(scrollY), 0, REACH);
        STOPS.forEach((p, k) => (seen[k] = p.s <= goal + 1));
        bay.put(goal);
        root.classList.toggle('is-off', scrollY > innerHeight * 0.5);
      }
      bay.start();
      follow();
      root.classList.add('is-painted');
      say(matchMedia('(pointer: coarse)').matches || innerWidth < 760 ? hint.dataset.scroll! : `${hint.dataset.scroll}. ${hint.dataset.touch}`);
    },
    async stop() {
      if (!running) return;
      await close(false);
      running = false;
      history.scrollRestoration = 'auto';
      bay.stop();
      root.classList.remove('is-painted', 'is-off');
    },
    /** row to the first stone */
    row: () => go(0),
  };
}
