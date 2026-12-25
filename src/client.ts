/** Everything that moves. The page is complete without it: this file adds the boat trip, the silent loops and the video. */

const $ = <T extends HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q);
const $$ = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Tells when something comes into view and when it leaves. */
const watch = (el: Element, f: (seen: boolean) => void, options?: IntersectionObserverInit) => new IntersectionObserver((list) => f(list[list.length - 1].isIntersecting), options).observe(el);
const run = (v: HTMLVideoElement, on: boolean) => {
  if (on && !reduced.matches) v.play().catch(() => undefined);
  else v.pause();
};

/* ---------- silent loops ---------- */

const hop = $<HTMLVideoElement>('.hop video')!;
watch(hop, (seen) => run(hop, seen), { threshold: 0.2 });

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
    if (!player && seen) {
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
  const go = () => run(loops[on], seen && !player);
  watch(screen, (s) => ((seen = s), go()), { threshold: 0.25 });
  addEventListener('leafclose', () => player && shut());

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
    player.title = $('h2', games.closest('section')!)!.textContent!;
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
      if (box.top < 0 || box.bottom > innerHeight) screen.scrollIntoView({ block: 'center' });
    });
  }
}

/* ---------- quick view: mark the part that is being read ---------- */

const links = $$<HTMLAnchorElement>('[data-stop]');
const mark = () => {
  if (root.dataset.view === 'row') return;
  let now = '';
  for (const a of links) if (document.getElementById(a.dataset.stop!)!.getBoundingClientRect().top <= innerHeight * 0.45) now = a.dataset.stop!;
  if (scrollY + innerHeight > root.scrollHeight - 4) now = links[links.length - 1].dataset.stop!;
  for (const a of links) {
    if (a.dataset.stop === now) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
};
addEventListener('scroll', mark, { passive: true });
mark();

/* ---------- the boat trip comes last: the first picture and the words are already there ---------- */

type Journey = Awaited<ReturnType<typeof import('./journey')['createJourney']>>;
let trip: Promise<Journey | null> | undefined;
const viewButton = $<HTMLButtonElement>('[data-view].tool');
const label = () => viewButton && ($('[data-label]', viewButton)!.textContent = (root.dataset.view === 'row' ? viewButton.dataset.read : viewButton.dataset.row)!);
const give = () => {
  /* no 3D after all: the quick view shows everything */
  root.classList.add('no-trip');
  root.dataset.view = 'read';
  mark();
  return null;
};
const row = async (at?: string) => {
  root.dataset.view = 'row';
  label();
  trip ??= import('./journey').then((m) => m.createJourney()).catch((e) => (console.error(e), give()));
  const t = await trip;
  if (t && root.dataset.view === 'row') t.start(at);
};
const read = async () => {
  await (await trip)?.stop();
  root.dataset.view = 'read';
  label();
  scrollTo(0, 0);
  mark();
};
viewButton?.addEventListener('click', () => {
  const to = root.dataset.view === 'row' ? 'read' : 'row';
  try {
    localStorage.setItem('view', to);
  } catch {
    /* private window */
  }
  if (to === 'row') {
    scrollTo(0, 0);
    row();
  } else read();
});
/* the other language opens at the same place */
for (const a of $$<HTMLAnchorElement>('[data-lang]')) {
  a.addEventListener('click', () => {
    try {
      sessionStorage.setItem('place', String(scrollY / Math.max(1, root.scrollHeight - innerHeight)));
    } catch {
      /* private window */
    }
    a.hash = location.hash;
  });
}
label();
let place = 0;
try {
  place = Number(sessionStorage.getItem('place') ?? 0);
  sessionStorage.removeItem('place');
} catch {
  /* private window */
}
if (root.dataset.view === 'row') {
  const begin = () =>
    row(location.hash.slice(1)).then(() => {
      if (place && !location.hash) scrollTo(0, place * (root.scrollHeight - innerHeight));
    });
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });
} else if (place) scrollTo(0, place * (root.scrollHeight - innerHeight));
