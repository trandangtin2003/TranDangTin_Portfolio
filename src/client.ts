/** Everything that moves. The page is complete without it: this file adds the live scenes, the silent loops and the video. */

const $ = <T extends HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q);
const $$ = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const root = document.documentElement;

/* ---------- motion: one switch for the whole page ---------- */

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const followers: ((on: boolean) => void)[] = [];
export const motion = {
  on: !reduced.matches,
  follow(f: (on: boolean) => void) {
    followers.push(f);
    f(this.on);
  },
  set(on: boolean) {
    this.on = on;
    root.classList.toggle('is-still', !on);
    for (const b of $$('[data-motion]')) $('[data-label]', b)!.textContent = (on ? b.dataset.pause : b.dataset.resume)!;
    followers.forEach((f) => f(on));
  },
};
for (const b of $$('[data-motion]')) b.addEventListener('click', () => motion.set(!motion.on));
reduced.addEventListener('change', () => motion.set(!reduced.matches));

/** Tells when something comes into view and when it leaves. */
const watch = (el: Element, f: (seen: boolean) => void, options?: IntersectionObserverInit) => {
  const o = new IntersectionObserver((list) => f(list[list.length - 1].isIntersecting), options);
  o.observe(el);
  return o;
};

/* ---------- menu ---------- */

const sections = ['experience', 'games', 'skills', 'about', 'contact'].map((id) => document.getElementById(id)!);
const menu = $$<HTMLAnchorElement>('.menu a');
let here = '';
const mark = () => {
  root.classList.toggle('is-down', scrollY > 40);
  const line = innerHeight * 0.42;
  let now = '';
  for (const s of sections) if (s.getBoundingClientRect().top <= line) now = s.id;
  if (scrollY + innerHeight > root.scrollHeight - 4) now = 'contact';
  if (now === here) return;
  here = now;
  for (const a of menu) {
    if (a.hash === `#${now === 'about' ? 'skills' : now}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
};
addEventListener('scroll', mark, { passive: true });
mark();
/* the other language opens at the same place */
for (const a of $$<HTMLAnchorElement>('[data-lang]')) a.addEventListener('click', () => (a.hash = here));

/* ---------- silent loops, and the light that falls out of them ---------- */

const hop = $<HTMLVideoElement>('.hop video')!;
let hopSeen = false;
const run = (v: HTMLVideoElement, on: boolean) => {
  if (on) v.play().catch(() => undefined);
  else v.pause();
};
watch(hop, (seen) => run(hop, (hopSeen = seen) && motion.on), { threshold: 0.2 });
motion.follow((on) => run(hop, on && hopSeen));

const spill = (canvas: HTMLCanvasElement, area: Element, source: () => HTMLVideoElement | null) => {
  const pen = canvas.getContext('2d', { alpha: false })!;
  let timer = 0;
  const poster = new Image();
  const pour = () => {
    const v = source();
    if (!v) return;
    if (v.readyState >= 2) pen.drawImage(v, 0, 0, canvas.width, canvas.height);
    else if (poster.src !== v.poster) {
      poster.onload = () => pen.drawImage(poster, 0, 0, canvas.width, canvas.height);
      poster.src = v.poster;
    }
    canvas.classList.add('is-lit');
  };
  watch(area, (seen) => {
    clearInterval(timer);
    if (!seen) return;
    pour();
    timer = window.setInterval(pour, 120);
  });
};
spill($<HTMLCanvasElement>('.hop .spill')!, hop, () => hop);

/* ---------- personal games: four loops, one video with chapters ---------- */

{
  const games = $('[data-games]')!;
  const screen = $('[data-screen]', games)!;
  const loops = $$<HTMLVideoElement>('video', screen);
  const chapters = $$<HTMLAnchorElement>('[data-chapter]', games);
  const facts = $$('[data-fact]', games);
  const start = chapters.map((c) => Number(c.dataset.start));
  /* the list shows the best game first, the video has its own order */
  const opening = Math.min(...start);
  const chapterAt = (t: number) => start.indexOf(Math.max(opening, ...start.filter((s) => s <= t)));
  let on = loops.findIndex((v) => v.classList.contains('is-on'));
  let seen = false;
  let held = false;
  let player: HTMLIFrameElement | null = null;

  const select = (i: number) => {
    if (i !== on) {
      chapters[on].style.removeProperty('--done');
      loops[on].pause();
    }
    on = i;
    [loops, chapters, facts].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
    chapters.forEach((c, k) => (player && k === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')));
    if (!player && seen && motion.on) {
      loops[i].currentTime = 0;
      run(loops[i], true);
    }
  };
  loops.forEach((v, i) => {
    v.loop = false;
    v.addEventListener('timeupdate', () => i === on && !player && chapters[i].style.setProperty('--done', String(v.currentTime / (v.duration || 1))));
    v.addEventListener('ended', () => {
      if (i !== on || player) return;
      if (held) run(v, true);
      else select((i + 1) % loops.length);
    });
  });
  const go = () => run(loops[on], seen && motion.on && !player);
  watch(screen, (s) => ((seen = s), go()), { threshold: 0.25 });
  motion.follow(go);
  spill($<HTMLCanvasElement>(':scope > .spill', games)!, games, () => loops[on]);

  const tell = (func: string, args: unknown[] = []) => player?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
  const shut = () => {
    player?.remove();
    player = null;
    $('.shut', games)?.remove();
    screen.classList.remove('has-video');
    select(on);
  };
  const play = (at: number) => {
    const i = chapterAt(at);
    if (player) {
      tell('seekTo', [at, true]);
      tell('playVideo');
      select(i);
      return;
    }
    loops[on].pause();
    player = document.createElement('iframe');
    player.title = chapters[0].closest('section')!.querySelector('h2')!.textContent!;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.src = `https://www.youtube-nocookie.com/embed/${games.dataset.video}?autoplay=1&start=${at}&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    /* ask the player to report the time, so the list shows which game he is talking about */
    player.addEventListener('load', () => player?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), 'https://www.youtube-nocookie.com'));
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'quiet shut';
    close.textContent = games.dataset.close!;
    close.addEventListener('click', shut);
    screen.append(player);
    screen.after(close);
    screen.classList.add('has-video');
    select(i);
  };
  addEventListener('message', (e) => {
    if (!player || e.source !== player.contentWindow || typeof e.data !== 'string') return;
    try {
      const t = JSON.parse(e.data).info?.currentTime;
      if (typeof t !== 'number') return;
      const i = chapterAt(t + 0.5);
      if (i !== on) select(i);
    } catch {
      /* not a message for this page */
    }
  });

  const plain = (e: MouseEvent) => !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;
  chapters.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || player) return;
      held = true;
      if (i !== on) select(i);
    });
    c.addEventListener('pointerleave', () => (held = false));
    c.addEventListener('focus', () => !player && i !== on && c.matches(':focus-visible') && select(i));
    c.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      play(start[i]);
      const box = screen.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) screen.scrollIntoView({ block: 'center' });
    });
  });
  for (const b of $$<HTMLAnchorElement>('[data-watch]')) {
    b.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      play(opening);
      const box = screen.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) (innerWidth > 760 ? games : screen).scrollIntoView({ block: innerWidth > 760 ? 'start' : 'center' });
    });
  }
}

/* ---------- the live scenes come last: the page is already there and readable ---------- */

const can3d = () => {
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};
let asked = false;
motion.follow((on) => {
  if (asked) return;
  root.classList.toggle('no-3d', !on || !can3d());
  if (root.classList.contains('no-3d')) return;
  asked = true;
  const load = () => import('./live').then((m) => m.start(motion, watch)).catch((e) => console.error(e));
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300));
  if (document.readyState === 'complete') soon();
  else addEventListener('load', soon, { once: true });
});
if (!motion.on) motion.set(false);
