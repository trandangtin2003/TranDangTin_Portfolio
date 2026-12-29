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
  const door = $('[data-open]');
  const button = $<HTMLButtonElement>('button', door);
  const bubble = $('[data-bubble]');
  const beacon = $('[data-beacon]');
  const hint = $('[data-hint]');
  const words = $('.start-text');
  const again = $<HTMLButtonElement>('[data-again]', door);
  const rest = $('[data-rest]', door);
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
  let ended = false; /* the last stone was read: the boy says goodbye */
  const bay: Bay = await createBay(host, {
    carvings,
    onStop(i) {
      stop = i;
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      if (i < 0) door.classList.remove('is-up');
      else {
        links[i].classList.add('is-seen');
        dispatchEvent(new CustomEvent('leafnear', { detail: ids[i] }));
        $('[data-label]', button).textContent = `: ${carvings[i].title}`;
        rest.hidden = i === ids.length - 1;
        again.hidden = i < ids.length - 1 || !ended;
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
  const step = () => {
    if (root.clientWidth !== widthThen) return; /* the screen was turned: the place is put right in a moment */
    let goal = clamp(goalAt(scrollY), 0, REACH);
    const wait = STOPS.findIndex((p, i) => !seen[i] && goal > p.s);
    if (wait >= 0) goal = STOPS[wait].s;
    bay.state.goal = goal;
    root.classList.toggle('is-off', scrollY > innerHeight * 0.5);
    /* the words of the start are gone before they reach the bar */
    words.style.opacity = scrollY > 8 ? Math.max(0, 1 - scrollY / Math.max(60, words.offsetTop - words.offsetHeight / 2 - 56)).toFixed(3) : '';
  };
  bay.state.goal = clamp(goalAt(scrollY), 0, REACH);
  bay.put(bay.state.goal);
  await bay.warm();
  if (import.meta.env.DEV) Object.assign(window, { bay });

  /* ---------- what follows the boat on the page ---------- */
  const touch = matchMedia('(hover: none) and (pointer: coarse)');
  const upright = () => innerHeight > innerWidth;
  let idle = 0; /* how long nobody has scrolled */
  let asked = ''; /* what the boy is saying */
  /* on upright screens he sits between the words and the bar, and speaks above his head if there is room, below it if not */
  const row = $('.go.on-trip');
  const bar = $('.river');
  let below = false;
  const seat = () => {
    if (!upright()) return;
    const from = row.getBoundingClientRect().bottom + scrollY;
    const to = bar.getBoundingClientRect().top;
    const talk = bubble.offsetHeight || 66;
    below = to - from < 262;
    bay.face((from + (below ? 12 : talk + 40)) / innerHeight, to / innerHeight);
  };
  /** the boy says how to go on, whenever nobody rows and no stone is there to be read */
  const guide = (dt: number) => {
    idle = Math.abs(bay.boat.speed) > 0.5 ? 0 : idle + dt;
    const start = bay.boat.s < 1.5;
    const done = bay.boat.s > STOPS[STOPS.length - 1].s - 2;
    const says = done && ended && idle > 0.5 ? 'end' : stop >= 0 || done ? '' : start ? (idle > 5.5 || upright() ? 'call' : idle > 0.7 ? 'hello' : '') : idle > 1.5 ? 'more' : '';
    if (says !== asked) {
      asked = says;
      if (says) $('[data-label]', bubble).textContent = (touch.matches && bubble.dataset[`${says}Touch`]) || bubble.dataset[says]!;
      if (says) bubble.classList.toggle('is-plain', says === 'hello' || says === 'end');
      bubble.classList.toggle('is-up', !!says);
    }
    if (says) {
      const h = bay.seat();
      const [w, t] = [bubble.offsetWidth, bubble.offsetHeight];
      const x = clamp(h.x - w * (innerWidth > innerHeight ? 0.8 : 0.4), 10, innerWidth - w - 10);
      /* at the end of the way, on a phone, it stands over the stone and the button for another round */
      const over = says === 'end' && stop >= 0 && upright();
      const under = start && below && upright();
      const y = over ? bay.where(stop).top - again.offsetHeight - t - 22 : under ? bar.getBoundingClientRect().top - t - 2 : h.y - t - 16;
      bubble.classList.toggle('is-over', over);
      bubble.classList.toggle('is-under', under);
      bubble.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(64, y).toFixed(1)}px)`;
      bubble.style.setProperty('--tail', `${clamp(h.x - x, 26, w - 26).toFixed(1)}px`);
    }
    /* the sign over the next whirlpool: which part comes, and how far it still is */
    const next = STOPS.findIndex((p) => p.s > bay.boat.s + 2.4);
    const far = next < 0 ? 0 : STOPS[next].s - bay.boat.s;
    const shows = next >= 0 && scrollY > innerHeight * 0.35 && (stop < 0 || stop === next) && !(stop === next && bay.where(next).up > 0.05);
    beacon.classList.toggle('is-up', shows);
    if (!shows) return;
    const at = bay.spot(next);
    const [name, metres] = [$('[data-label]', beacon), $('[data-far]', beacon)];
    if (name.textContent !== carvings[next].title) name.textContent = carvings[next].title;
    metres.textContent = `${Math.max(1, Math.round(far))} m`;
    const [w, t] = [beacon.offsetWidth, beacon.offsetHeight];
    const [x, low] = [clamp(at.x - w / 2, 10, innerWidth - w - 10), clamp(at.y - t, 70, innerHeight - t - 130)];
    /* the sign makes room for what the boy says */
    const talk = says ? bubble.getBoundingClientRect() : null;
    const y = talk && x < talk.right + 8 && x + w > talk.left - 8 && low + t + 30 > talk.top && low < talk.bottom ? talk.top - t - 30 : low;
    beacon.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(62, y).toFixed(1)}px)`;
  };
  let running = false;
  let wanted = -1; /* a stone that should open by itself when it stands */
  let then = 0;
  const follow = (now = 0) => {
    if (!running) return;
    requestAnimationFrame(follow);
    const dt = Math.min(0.1, Math.max(0, now - then) / 1000);
    then = now;
    if (shown >= 0) return;
    guide(dt);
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
      const [bw, bh] = [door.offsetWidth || 220, door.offsetHeight || 78];
      const x = clamp((w.left + w.right) / 2 - bw / 2, 12, innerWidth - bw - 12);
      const y = innerHeight < 500 ? clamp(w.bottom - 16, 60, innerHeight - bh - 8) : clamp(w.bottom - (innerWidth > innerHeight ? 17 : 52), 80, innerHeight - bh - 88);
      door.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      /* on a phone the second line stands over the stone, not on the boy's hat */
      for (const line of [rest, again]) line.style.transform = upright() ? `translateY(${(Math.max(66, w.top - line.offsetHeight - 12) - y - line.offsetTop).toFixed(1)}px)` : '';
    }
    if (door.hidden === on) door.hidden = !on;
    if (on && !door.classList.contains('is-up')) requestAnimationFrame(() => door.classList.add('is-up'));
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
    $('[data-title]', dialog).textContent = carvings[i].title;
    /* the water spreads from the whirlpool in front of the stone */
    const w = bay.where(i);
    dispatchEvent(new CustomEvent('leafopening', { detail: { x: (w.left + w.right) / 2, y: w.up > 0.5 ? w.bottom : innerHeight / 2 } }));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    leaf.focus({ preventScroll: true });
    o.music()?.aside(true);
    /* the bay rests while he is read; his video gets the graphics chip for itself */
    grow(leaf, i).then(() => shown === i && bay.stop());
    if (entry) history.replaceState({ stone: i, view: 'row' }, '', `#${ids[i]}`);
    else if (push && location.hash !== `#${ids[i]}`) { history.pushState({ stone: i, view: 'row' }, '', `#${ids[i]}`); entry = true; }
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
    idle = 0;
    if (i === ids.length - 1) {
      ended = true;
      again.hidden = false;
    }
    dispatchEvent(new Event('leafclose'));
    o.music()?.aside(false);
    if (running) bay.start();
    asked = '-';
    if (dialog.open) { await grow(document.getElementById(ids[i])!, i, true); dialog.close(); }
    put(i);
    dispatchEvent(new Event('leafclosed'));
    if (!tidy) return;
    if (entry) { entry = false; history.back(); } else history.replaceState({ view: 'row' }, '', location.pathname + location.search);
  };
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  $('[data-shut]', dialog).addEventListener('click', () => close());
  nextButton.addEventListener('click', async () => {
    const i = shown;
    await close(false);
    history.replaceState({ view: 'row' }, '', location.pathname + location.search);
    go(i + 1);
    wanted = i + 1;
  });
  /* whoever takes the oar again decides for himself */
  for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, () => (wanted = -1), { passive: true });
  addEventListener('popstate', () => {
    if (!running || root.dataset.view !== 'row') return;
    const i = ids.indexOf(location.hash.slice(1));
    if (i < 0) { entry = false; close(false); } else if (shown !== i) { go(i, true); open(i, false); }
  });
  button.addEventListener('click', () => { o.music()?.touch('slab'); open(stop); });
  again.addEventListener('click', () => { ended = false; go(-1); });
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

  addEventListener('keydown', (e) => {
    if (!running || shown >= 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const free = e.target === document.body || e.target === root;
    if (e.key === 'Enter' && stop >= 0 && free) open(stop);
    else if (e.key === 'Home') go(-1);
    else if (e.key === 'End') go(ids.length - 1);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (!running) return; if (document.hidden) bay.stop(); else if (shown < 0) bay.start(); });

  /* ---------- start and stop ---------- */
  let timer = 0;
  addEventListener('scroll', () => running && step(), { passive: true });
  addEventListener('resize', () => { if (!running) return; clearTimeout(timer); timer = window.setTimeout(() => {
    const goal = bay.state.goal;
    measure();
    scrollTo({ top: yAt(goal), behavior: 'instant' });
    seat();
    bay.resize();
    bay.paint();
  }, 120); });
  return {
    /** `at`: the stop to begin at; `read`: its stone is opened at once */
    start(at = '', read = false, place = 0) {
      if (running) return;
      running = true;
      history.scrollRestoration = 'manual';
      widthThen = 0;
      measure();
      seat();
      bay.resize();
      const i = ids.indexOf(at);
      if (i >= 0) {
        go(i, true);
        seen[i] = true;
        bay.settle(1.6);
        bay.paint();
        if (read) open(i, false);
      } else {
        scrollTo({ top: place * (root.scrollHeight - innerHeight), behavior: 'instant' });
        const goal = clamp(goalAt(scrollY), 0, REACH);
        STOPS.forEach((p, k) => (seen[k] = p.s <= goal + 1));
        bay.put(goal);
      }
      root.classList.toggle('is-off', scrollY > innerHeight * 0.5);
      if (shown < 0) bay.start();
      asked = '-';
      idle = 0;
      follow();
      root.classList.add('is-painted');
      const label = $('[data-label]', hint);
      label.textContent = label.dataset[touch.matches ? 'swipe' : 'scroll']!;
    },
    async stop() {
      if (!running) return;
      await close(false);
      running = false;
      history.scrollRestoration = 'auto';
      bay.stop();
      bubble.classList.remove('is-up');
      beacon.classList.remove('is-up');
      door.hidden = true;
      root.classList.remove('is-painted', 'is-off');
    },
    /** row to the first stone */
    row: () => go(0),
    /** the part where the boat is, or the last one that it passed */
    here: () => (stop >= 0 ? ids[stop] : (ids[STOPS.filter((p) => p.s < bay.boat.s).length - 1] ?? '')),
  };
}
