/** Everything that moves. The page is complete without it: this file adds the boat trip, the hand of cards, the console, the silent loops and the videos. */

const $ = <T extends HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q);
const $$ = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 980px)');
const smooth = (): ScrollBehavior => (reduced.matches ? 'instant' : 'smooth');

/** Tells when something comes into view and when it leaves. */
const watch = (el: Element, f: (seen: boolean) => void, options?: IntersectionObserverInit) => new IntersectionObserver((list) => f(list[list.length - 1].isIntersecting), options).observe(el);
const run = (v: HTMLVideoElement, on: boolean) => {
  if (on && !reduced.matches) v.play().catch(() => undefined);
  else v.pause();
};
/** The first pictures of the silent films are fetched when their part comes near, not at the start. */
const near = (part: ParentNode) => $$<HTMLVideoElement>('video[data-poster]', part).forEach((v) => ((v.poster = v.dataset.poster!), v.removeAttribute('data-poster')));
for (const v of $$('video[data-poster]')) watch(v, (seen) => seen && v.isConnected && near(v.parentElement!), { rootMargin: '1200px' });
addEventListener('leafnear', (e) => near(document.getElementById((e as CustomEvent<string>).detail)!));
const plain = (e: MouseEvent) => !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;
const store = (where: 'localStorage' | 'sessionStorage', key: string, value?: string) => {
  try {
    if (value !== undefined) window[where].setItem(key, value);
    return window[where].getItem(key);
  } catch {
    return null; /* private window */
  }
};

/* ---------- sound: on from the start; a browser only lets it be heard after the first click, tap or key ---------- */

type Music = ReturnType<typeof import('./music')['createMusic']>;
let music: Music | undefined;
let wanted = store('localStorage', 'sound') !== 'off';
const soundButton = $<HTMLButtonElement>('[data-sound]')!;
const waiting = $('[data-sound-wait]')!;
const show = () => {
  soundButton.setAttribute('aria-pressed', String(wanted));
  root.classList.toggle('is-heard', !!music?.live);
  waiting.hidden = !(wanted && !music?.live && root.classList.contains('is-painted') && root.dataset.view === 'row');
};
const sound = async (on: boolean) => {
  if (on) music ??= (await import('./music')).createMusic({ live: () => show() });
  show();
  await music?.set(on);
  show();
};
const play = (what: Parameters<Music['touch']>[0], i = 0) => music?.touch(what, 0, i);
soundButton.addEventListener('click', () => {
  /* a click on the button while the browser still holds the sound back starts it */
  wanted = !(wanted && music?.live);
  store('localStorage', 'sound', wanted ? 'on' : 'off');
  sound(wanted);
});
const first = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
const unlock = (e: Event) => {
  if (soundButton.contains(e.target as Node)) return;
  if (music?.live) first.forEach((t) => removeEventListener(t, unlock, true));
  else if (wanted && root.dataset.view === 'row') sound(true);
};
first.forEach((t) => addEventListener(t, unlock, { capture: true, passive: true }));
let paused = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && music?.on) {
    paused = true;
    music.set(false);
  } else if (!document.hidden && paused) {
    paused = false;
    if (wanted) music?.set(true);
  }
});

/* ---------- a room for one video ---------- */

const film = (id: string, title: string, at = 0, api = false) => {
  const f = document.createElement('iframe');
  f.title = title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&start=${at}&rel=0&playsinline=1${api ? `&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : ''}`;
  return f;
};
const cinema = $<HTMLDialogElement>('[data-cinema-room]')!;
const openCinema = (id: string, title: string) => {
  $('[data-film-place]', cinema)!.replaceChildren(film(id, title));
  cinema.showModal();
  music?.aside(true);
};
cinema.addEventListener('close', () => {
  $('[data-film-place]', cinema)!.replaceChildren();
  if (!$('[data-stone]')!.hasAttribute('open')) music?.aside(false);
});
cinema.addEventListener('click', (e) => (e.target as HTMLElement).closest('iframe') || cinema.close());
for (const a of $$<HTMLAnchorElement>('[data-cinema]')) {
  a.addEventListener('click', (e) => {
    if (!plain(e)) return;
    e.preventDefault();
    openCinema(a.dataset.cinema!, a.textContent!.trim());
  });
}

/* ---------- experience: a hand of cards ---------- */

{
  const deal = $('[data-hand]')!;
  const hand = $('.hand', deal)!;
  const cards = $$<HTMLButtonElement>('[data-card]', hand);
  const loops = cards.map((c) => $<HTMLVideoElement>('video', c)!);
  const jobs = $$('[data-job]', deal);
  const count = $('[data-count]', deal)!;
  const n = cards.length;
  let on = 0;
  let seen = false;
  let busy = 0;

  /** lay the cards out around `x`, which lies between two cards while the hand is pulled */
  const lay = (x: number) =>
    cards.forEach((c, i) => {
      let o = (((i - x) % n) + n) % n;
      if (o > n / 2) o -= n;
      c.style.setProperty('--o', o.toFixed(3));
      c.style.setProperty('--z', String(8 - Math.round(Math.abs(o) * 2)));
      c.style.opacity = Math.abs(o) > 2.2 ? String(Math.max(0, (2.5 - Math.abs(o)) / 0.3)) : '';
    });
  const select = (to: number, go = true) => {
    const i = ((to % n) + n) % n;
    if (i !== on) {
      loops[on].pause();
      play('card', i);
    }
    on = i;
    [cards, jobs].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
    cards.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
    count.textContent = String(i + 1);
    lay(i);
    if (seen) run(loops[i], true);
    /* on wide screens the jobs stand beside the hand, and the page rolls to the chosen one */
    if (go && wide.matches) toJob();
  };
  const toJob = () => {
    busy = performance.now() + 1100;
    jobs[on].scrollIntoView({ block: 'start', behavior: smooth() });
  };
  $('[data-to-job]', deal)!.addEventListener('click', toJob);
  cards.forEach((c, i) => c.style.setProperty('--deal', String(i)));
  lay(0);
  watch(
    hand,
    (s) => {
      seen = s;
      if (s && !hand.classList.contains('is-dealt')) {
        hand.classList.add('is-dealt');
        cards.forEach((_, i) => setTimeout(() => play('card', i), 60 + i * 70));
        setTimeout(() => cards.forEach((c) => c.style.setProperty('--deal', '0')), 700);
      }
      run(loops[on], s);
    },
    { threshold: 0.15 },
  );
  addEventListener('leafclose', () => {
    hand.classList.remove('is-dealt');
    cards.forEach((c, i) => c.style.setProperty('--deal', String(i)));
  });
  /* while the jobs roll by, the hand shows the card of the one that is being read */
  const follow = () => {
    if (!seen || !wide.matches || performance.now() < busy) return;
    const line = innerHeight * 0.42;
    let i = 0;
    jobs.forEach((j, k) => j.getBoundingClientRect().top <= line && (i = k));
    const room = deal.closest('dialog');
    if (room && room.scrollTop > 40 && room.scrollTop + room.clientHeight > room.scrollHeight - 30) i = n - 1;
    if (i !== on) select(i, false);
  };
  addEventListener('scroll', follow, { passive: true, capture: true });

  /* pull the hand to the left or right */
  let grab: { x: number; from: number; id: number; moved: boolean } | null = null;
  let pulled = false;
  const steps = (dx: number) => dx / (hand.clientWidth * (wide.matches ? 0.23 : 0.42)); /* a thumb swings farther than a mouse */
  hand.addEventListener('pointerdown', (e) => {
    pulled = false;
    if (e.button === 0) grab = { x: e.clientX, from: on, id: e.pointerId, moved: false };
  });
  hand.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const dx = e.clientX - grab.x;
    if (!grab.moved && Math.abs(dx) < 9) return;
    if (!grab.moved) {
      grab.moved = pulled = true;
      hand.setPointerCapture(grab.id);
      hand.classList.add('is-held');
    }
    lay(grab.from - steps(dx));
  });
  const drop = (e: PointerEvent) => {
    if (!grab) return;
    const { x, from, moved } = grab;
    grab = null;
    hand.classList.remove('is-held');
    if (!moved) return;
    const d = e.type === 'pointercancel' ? 0 : steps(e.clientX - x);
    select(from - (Math.round(d) || (Math.abs(d) > 0.18 ? Math.sign(d) : 0)));
  };
  hand.addEventListener('pointerup', drop);
  hand.addEventListener('pointercancel', drop);
  hand.addEventListener('dragstart', (e) => e.preventDefault());
  cards.forEach((c, i) =>
    c.addEventListener('click', (e) => {
      if (pulled && e.detail) return;
      const video = $<HTMLElement>('[data-cinema]', jobs[i]);
      if (i === on && video) openCinema(video.dataset.cinema!, video.textContent!.trim());
      else if (i === on) toJob();
      else select(i);
    }),
  );
  hand.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    select(on + d);
    cards[on].focus({ preventScroll: true });
  });
  for (const b of $$('[data-turn]', deal)) b.addEventListener('click', () => select(on + Number(b.dataset.turn)));
}

/* ---------- games: a console with four games, their films, and one presentation with chapters ---------- */

{
  const games = $('[data-games]')!;
  const screen = $('[data-screen]', games)!;
  const loops = $$<HTMLVideoElement>('video', screen);
  const cases = $$<HTMLAnchorElement>('[data-chapter]', games);
  const facts = $$('[data-fact]', games);
  const lamps = Object.fromEntries($$<HTMLButtonElement>('[data-lamp]', games).map((b) => [b.dataset.lamp!, b]));
  const start = cases.map((c) => Number(c.dataset.start));
  /* the list shows the best game first, the presentation has its own order */
  const opening = Math.min(...start);
  const chapterAt = (t: number) => start.indexOf(Math.max(opening, ...start.filter((s) => s <= t)));
  const link = (q: string) => $<HTMLAnchorElement>(q, facts[on]);
  let on = 0;
  let seen = false;
  let player: HTMLIFrameElement | null = null;
  let talk = false; /* the presentation is running, and the list follows it */

  const select = (to: number) => {
    const i = ((to % loops.length) + loops.length) % loops.length;
    if (i !== on) {
      loops[on].pause();
      if (!player) {
        screen.classList.remove('is-new');
        void screen.offsetWidth;
        screen.classList.add('is-new');
        play('press', i);
      }
    }
    on = i;
    [loops, cases, facts].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
    cases.forEach((c, k) => (k === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')));
    lamps.play.disabled = !link('[data-play]');
    if (!player && seen) run(loops[i], true);
  };
  watch(screen, (s) => ((seen = s), run(loops[on], s && !player)), { threshold: 0.25 });
  addEventListener('leafclose', () => player && shut());

  const tell = (func: string, args: unknown[] = []) => player?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
  const shut = () => {
    player?.remove();
    player = null;
    talk = false;
    $('.shut', games)?.remove();
    screen.classList.remove('has-video');
    music?.aside(false);
    select(on);
  };
  const put = (id: string, at: number, chapters: boolean) => {
    shut();
    loops[on].pause();
    talk = chapters;
    player = film(id, $('h2', games.closest('section')!)!.textContent!, at, chapters);
    /* ask the player to report the time, so the page shows the game he is talking about */
    if (chapters) player.addEventListener('load', () => player?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), 'https://www.youtube-nocookie.com'));
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'button small shut';
    close.textContent = games.dataset.close!;
    close.addEventListener('click', shut);
    screen.append(player);
    screen.closest('.console')!.after(close);
    screen.classList.add('has-video');
    music?.aside(true);
    const box = screen.getBoundingClientRect();
    if (box.top < 60 || box.bottom > innerHeight) screen.scrollIntoView({ block: 'center', behavior: smooth() });
  };
  const present = (at: number) => {
    const i = chapterAt(at);
    if (talk && player) {
      tell('seekTo', [at, true]);
      tell('playVideo');
    } else put(games.dataset.video!, at, true);
    select(i);
  };
  addEventListener('message', (e) => {
    if (!player || !talk || e.source !== player.contentWindow || typeof e.data !== 'string') return;
    try {
      const t = JSON.parse(e.data).info?.currentTime;
      if (typeof t !== 'number') return;
      const i = chapterAt(t + 0.5);
      if (i !== on) select(i);
    } catch {
      /* not a message for this page */
    }
  });

  cases.forEach((c, i) =>
    c.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      if (talk) present(start[i]);
      else {
        if (player) shut();
        select(i);
      }
    }),
  );
  for (const a of $$<HTMLAnchorElement>('[data-film]', games)) {
    a.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      put(a.dataset.film!, 0, false);
    });
  }
  for (const b of $$<HTMLAnchorElement>('[data-watch]')) {
    b.addEventListener('click', (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      present(opening);
    });
  }
  for (const b of $$('[data-step]', games)) {
    b.addEventListener('click', () => {
      const i = on + Number(b.dataset.step);
      if (talk) present(start[((i % 4) + 4) % 4]);
      else {
        if (player) shut();
        select(i);
      }
    });
  }
  lamps.film.addEventListener('click', () => put(link('[data-film]')!.dataset.film!, 0, false));
  lamps.code?.addEventListener('click', () => (play('press'), open(link('[data-code]')!.href, '_blank', 'noopener')));
  lamps.play.addEventListener('click', () => (play('press'), open(link('[data-play]')!.href, '_blank', 'noopener')));
  lamps.talk.addEventListener('click', () => present(start[on]));
  lamps.play.disabled = !link('[data-play]');
}

/* ---------- skills: the lanterns are lit one after the other, and each has its own note ---------- */

{
  const lanterns = $$('[data-lantern]');
  const light = (l: HTMLElement) => {
    l.classList.remove('is-lit');
    void l.offsetWidth;
    l.classList.add('is-lit');
  };
  lanterns.forEach((l, i) => {
    let done = false;
    watch(l, (s) => s && !done && ((done = true), setTimeout(() => light(l), 90 * (i % 4))), { threshold: 0.3 });
    l.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (light(l), play('light', i)));
    l.addEventListener('click', () => (light(l), play('light', i)));
  });
}

/* ---------- contact: copy the address, and a paper boat takes it along ---------- */

for (const b of $$<HTMLButtonElement>('[data-copy]')) {
  const label = $('[data-label]', b)!;
  const text = label.textContent;
  const card = b.closest<HTMLElement>('[data-postcard]')!;
  let timer = 0;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy!);
    } catch {
      /* no permission: mark the address, so that it can be copied by hand */
      getSelection()?.selectAllChildren($('.mail', card)!);
      return;
    }
    label.textContent = b.dataset.done!;
    play('paper');
    card.classList.remove('is-sent');
    void card.offsetWidth;
    card.classList.add('is-sent');
    clearTimeout(timer);
    timer = window.setTimeout(() => (label.textContent = text), 2600);
  });
}

/* ---------- the water under the parts: koi swim in it, and come when they are fed ---------- */

type Pool = import('./pool').Pool;
const basin = $('[data-pool]')!;
const home = basin.nextElementSibling;
const stone = $<HTMLDialogElement>('[data-stone]')!;
const leaves = $$('[data-leaf]');
const reads = () => root.dataset.view !== 'row';
/** words that lie on the water itself: the fish dive below them */
const WORDS = '.head, .desk-foot, .story > p, .over-tags, .fact.is-on .fact-main > div, .fact.is-on .fact-list, .reel-line, .also';
let pool: Pool | null | undefined;
let filling: Promise<unknown> | undefined;
/** it only moves while it can be seen */
const flow = () => {
  if (!pool) return;
  if (!document.hidden && (stone.open || (reads() && scrollY > innerHeight * 0.06))) pool.start();
  else pool.stop();
};
const fill = () =>
  (filling ??= import('./pool')
    .then((m) =>
      m.createPool(basin, {
        offset: () => (stone.open ? stone.scrollTop : scrollY),
        parts: () => {
          const open = stone.open && $('[data-leaf]', stone);
          if (open) return [{ name: open.id, top: 0 }];
          return leaves.map((l, i) => {
            const r = l.firstElementChild!.getBoundingClientRect();
            return { name: l.id, top: i ? r.top + r.height * 0.45 : -1e6 };
          });
        },
        words: () => (stone.open ? stone : root).querySelectorAll(WORDS),
        still: reduced.matches,
      }),
    )
    .catch((e) => (console.warn(e), null))
    .then((p) => {
      pool = p;
      if (import.meta.env.DEV) Object.assign(window, { pool });
      basin.classList.toggle('is-still', !p);
      flow();
    }));
addEventListener('scroll', flow, { passive: true });
document.addEventListener('visibilitychange', flow);
/* no motion wanted: the picture still follows the page */
if (reduced.matches) addEventListener('scroll', () => pool?.once(), { passive: true, capture: true });
addEventListener('leafnear', fill);
addEventListener('leafopen', () => setTimeout(() => pool?.look(), 480));
let spread: Animation | undefined;
addEventListener('leafopening', (e) => {
  const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
  stone.prepend(basin);
  fill();
  spread?.cancel();
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const frames = [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.ceil(far)}px at ${x}px ${y}px)` }];
  if (!reduced.matches) spread = basin.animate(frames, { duration: 760, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'backwards' });
  requestAnimationFrame(() => {
    pool?.once();
    pool?.ring(x, y, 1);
    flow();
  });
});
addEventListener('leafclose', () => {
  if (!spread || reduced.matches) return;
  spread.effect!.updateTiming({ fill: 'both', duration: 300 });
  spread.reverse();
});
addEventListener('leafclosed', () => {
  spread?.cancel();
  spread = undefined;
  home!.before(basin);
  flow();
});
{
  const tip = $('[data-feed-tip]')!;
  let told = store('sessionStorage', 'fed') === '1';
  const tell = () => {
    if (told || !pool || reduced.matches || !(stone.open || (reads() && scrollY > innerHeight * 0.7))) return;
    told = true;
    (stone.open ? stone : document.body).append(tip);
    requestAnimationFrame(() => tip.classList.add('is-up'));
    setTimeout(() => tip.classList.remove('is-up'), 7000);
  };
  addEventListener('scroll', tell, { passive: true });
  addEventListener('leafopen', () => setTimeout(tell, 1300));
  const THINGS = 'a, button, video, iframe, input, .desk, .scroll, .tags, .degree, .card, .hand, .turn, .engines, .lantern, .console, .cases, .features, .postcard, .stone-bar, .bar, .river, .start-text, .cinema';
  document.addEventListener('click', (e) => {
    const at = e.target as HTMLElement;
    if (!pool || reduced.matches || !(stone.open || (reads() && scrollY + e.clientY > innerHeight)) || at.closest(THINGS) || getSelection()?.toString()) return;
    pool.feed(e.clientX, e.clientY);
    play('water');
    told = true;
    store('sessionStorage', 'fed', '1');
    tip.classList.remove('is-up');
  });
}

/* ---------- about: the old computer, and who lives in it ---------- */

/** the first picture stands and nobody waits for anything: time to build what comes later */
const idle = (f: () => void, after = 0) => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => f(), { timeout: 2500 }) : f()), after);
let build = () => {};
{
  const desk = $('[data-desk]')!;
  let made: Promise<unknown> | undefined;
  const make = () =>
    (made ??= import('./haunt')
      .then((m) =>
        m.createHaunt(desk, {
          loud: () => wanted,
          alive: () => !!music?.live,
          mute(on) {
            wanted = !on;
            store('localStorage', 'sound', on ? 'off' : 'on');
            if (on) music?.set(false);
            else if (root.dataset.view === 'row') sound(true);
            show();
          },
          hush: (on) => music?.hush(on),
          splash(x, y, power) {
            pool?.ring(x, y, power);
            pool?.scare(x, y);
          },
          scare: (x, y) => pool?.scare(x, y),
          water: () => basin,
        }),
      )
      .then((h) => import.meta.env.DEV && Object.assign(window, { haunt: h }))
      /* no 3D here: a picture of the computer takes its place */
      .catch((e) => (console.warn(e), desk.classList.remove('is-expected', 'is-awaited', 'is-slow', 'is-coming', 'is-live'))));
  if (!reduced.matches && 'WebGL2RenderingContext' in window && !!Element.prototype.animate) {
    desk.classList.add('is-expected');
    /* it is built before its part is opened, so that it falls at once */
    build = () => void make();
    let late = 0;
    watch(desk, (seen) => {
      if (!seen || late) return;
      make();
      desk.classList.add('is-awaited');
      late = window.setTimeout(() => desk.matches('.is-expected:not(.is-coming, .is-live)') && desk.classList.add('is-slow'), 7000);
    }, { threshold: 0.2 });
    watch(desk, (seen) => seen && make(), { rootMargin: '260px' });
  }
}

/* ---------- quick view: mark the part that is being read ---------- */

const links = $$<HTMLAnchorElement>('[data-stop]');
const aboard = $<HTMLButtonElement>('[data-aboard]')!;
let reading = '';
const mark = () => {
  if (root.dataset.view === 'row') return;
  let now = '';
  for (const a of links) if (document.getElementById(a.dataset.stop!)!.getBoundingClientRect().top <= innerHeight * 0.45) now = a.dataset.stop!;
  if (scrollY + innerHeight > root.scrollHeight - 4) now = links[links.length - 1].dataset.stop!;
  reading = now;
  for (const a of links) {
    if (a.dataset.stop === now) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
  aboard.classList.toggle('is-up', scrollY > innerHeight * 0.55);
  const name = links.find((a) => a.dataset.stop === now)?.textContent;
  $('[data-label]', aboard)!.textContent = name ? `${aboard.dataset.from} ${name}` : '';
};
addEventListener('scroll', mark, { passive: true });

/* ---------- two views of one page; the boat trip comes last: the first picture and the words are already there ---------- */

type View = 'row' | 'read';
type Journey = Awaited<ReturnType<typeof import('./journey')['createJourney']>>;
let trip: Promise<Journey | null> | undefined;
let ready: Journey | null = null;
let eager = false;
const veil = $('[data-veil]')!;
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** a veil of mist lies over the change from one view to the other */
const mist = async (change: () => unknown) => {
  if (reduced.matches) return void (await change());
  veil.classList.add('is-down');
  await pause(300);
  await change();
  await pause(60);
  veil.classList.remove('is-down');
};
const dress = (view: View) => {
  root.dataset.view = view;
  $$<HTMLButtonElement>('.views [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  show();
};
/** quick view opens at the part where the visitor is */
const read = async (part = '') => {
  dress('read');
  fill();
  idle(build, 600);
  music?.set(false);
  const place = () => (part ? document.getElementById(part)?.scrollIntoView({ behavior: 'instant' }) : scrollTo({ top: 0, behavior: 'instant' }));
  place();
  /* an open stone is put back into the page, then the place is right again */
  if (ready) await ready.stop();
  place();
  mark();
};
const give = () => {
  aim = 'read';
  /* no 3D after all: the quick view shows everything */
  read(location.hash.slice(1));
  root.classList.add('no-trip');
  return null;
};
/** `at`: the stop where the boat should wait; `open`: and its stone is read at once */
const row = async (at = '', open = false, place = 0) => {
  dress('row');
  if (!ready) scrollTo(0, 0);
  trip ??= import('./journey').then((m) => m.createJourney({ music: () => music, fail: give })).catch((e) => (console.warn(e), give()));
  flow();
  ready = await trip;
  if (!ready || root.dataset.view !== 'row') return;
  ready.start(at, open, place);
  idle(build, 1200);
  if (wanted) sound(true);
  show();
  if (eager) ready.row();
  eager = false;
};
const where = () => (root.dataset.view === 'row' ? (root.classList.contains('is-painted') ? (ready?.here() ?? '') : '') : reading);
let aim = root.dataset.view as View;
let turning: Promise<unknown> = Promise.resolve();
const change = (view: View, at = where(), push = true) => {
  if (view === aim) return;
  aim = view;
  /* kept while this tab is open: every new visit begins on the boat */
  store('sessionStorage', 'view', view);
  /* the browser's back button leads back to the other view */
  if (push) history.pushState({ view }, '', location.pathname + location.search);
  turning = turning.then(() => aim === view && view !== root.dataset.view && mist(() => (view === 'row' ? row(at) : read(at))));
};
for (const b of $$<HTMLButtonElement>('button[data-view]')) b.addEventListener('click', () => change(b.dataset.view as View, b.dataset.at));
const begun: View = root.dataset.view === 'row' ? 'row' : 'read';
history.replaceState({ ...history.state, view: begun }, '');
addEventListener('popstate', (e) => {
  const view: View = e.state?.view ?? (e.state?.stone !== undefined ? 'row' : begun);
  if (view === aim || root.classList.contains('no-trip')) return;
  e.stopImmediatePropagation();
  change(view, where(), false);
});
/* the start button works at once; if the bay is not painted yet, the boat leaves as soon as it is */
$('[data-go]')!.addEventListener('click', () => {
  if (root.classList.contains('is-painted')) ready?.row();
  else {
    eager = true;
    $('[data-hint]')!.classList.add('is-eager');
  }
});
for (const a of links) {
  a.addEventListener('click', (e) => {
    if (!plain(e)) return;
    if (root.dataset.view === 'row') {
      /* a menu click before the bay is ready opens that part in quick view */
      if (root.classList.contains('is-painted')) return;
      e.preventDefault();
      change('read', a.dataset.stop);
    } else {
      e.preventDefault();
      history.replaceState(history.state, '', `#${a.dataset.stop}`);
      document.getElementById(a.dataset.stop!)!.scrollIntoView({ behavior: smooth() });
    }
  });
}
/* the other language opens at the same place */
for (const a of $$<HTMLAnchorElement>('[data-lang]')) {
  a.addEventListener('click', () => {
    store('sessionStorage', 'place', String(scrollY / Math.max(1, root.scrollHeight - innerHeight)));
    a.hash = location.hash;
  });
}
const place = Number(store('sessionStorage', 'place') ?? 0);
store('sessionStorage', 'place', '0');
aim = begun;
dress(begun);
if (begun === 'read') {
  fill();
  idle(build, 300);
}
if (begun === 'row') {
  const slow = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const begin = () => row(location.hash.slice(1), true, place);
  if (slow) (aim = 'read'), read(location.hash.slice(1));
  else if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });
} else if (place) scrollTo(0, place * (root.scrollHeight - innerHeight));
mark();
