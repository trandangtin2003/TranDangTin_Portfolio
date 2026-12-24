export {};

/* Everything here is an extra: without JavaScript the page still reads well and every link works. */

const $$ = <T extends Element>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];

/* The header turns white once the page has moved. */
const header = document.querySelector<HTMLElement>('[data-top]');
if (header) {
  const update = () => header.toggleAttribute('data-stuck', scrollY > 24);
  addEventListener('scroll', update, { passive: true });
  update();
}

/* Gameplay loops play while they are on screen, unless the visitor paused them or prefers less motion. */
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const calm = saveData || matchMedia('(prefers-reduced-motion: reduce)').matches;

type Span = [from: number, to: number];
const spans = (text?: string): Span[] | undefined => text?.split(' ').map((s) => s.split('-').map(Number) as Span);
const inside = (time: number, list: Span[]) => list.some(([from, to]) => time >= from && time <= to);

for (const video of $$<HTMLVideoElement>('video[data-loop]')) {
  const loop = video.closest<HTMLElement>('.loop')!;
  const button = loop.querySelector<HTMLButtonElement>('.loop-toggle')!;
  const title = video.getAttribute('aria-label')!.split(':')[0];

  /* Labels follow the footage: they appear, or light up, when their moment comes. */
  const lines = $$<SVGLineElement>('.label-lines line', loop);
  const labels = $$<HTMLElement>('.labels li', loop).map((item, i) => ({
    parts: [item, lines[i]],
    lit: spans(item.dataset.lit),
    during: spans(item.dataset.during),
  }));
  let frameRequest = 0;
  const follow = () => {
    cancelAnimationFrame(frameRequest);
    for (const { parts, lit, during } of labels) {
      for (const part of parts) {
        if (lit) part.toggleAttribute('data-on', inside(video.currentTime, lit));
        if (during) part.toggleAttribute('data-off', !inside(video.currentTime, during));
      }
    }
    if (!video.paused) frameRequest = requestAnimationFrame(follow);
  };
  if (labels.some(({ lit, during }) => lit || during)) video.addEventListener('playing', follow);

  const show = (paused: boolean) => {
    loop.toggleAttribute('data-paused', paused);
    button.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} ${title}`);
  };
  /* Some phones refuse to play by themselves, for example to save power. Then the button offers it. */
  const start = () => void video.play().catch((error: DOMException) => error.name === 'NotAllowedError' && show(true));
  show(calm);
  button.hidden = false;
  button.addEventListener('click', () => {
    show(!loop.hasAttribute('data-paused'));
    if (loop.hasAttribute('data-paused')) video.pause();
    else start();
  });
  new IntersectionObserver(
    (entries) => {
      /* After a quick flick there can be several, and only the last one is true now. */
      if (!entries[entries.length - 1].isIntersecting) video.pause();
      else if (!loop.hasAttribute('data-paused')) start();
    },
    { rootMargin: '80px', threshold: 0.12 },
  ).observe(video);
}

/* Videos open on this page instead of sending people to YouTube. */
const lightbox = document.querySelector<HTMLDialogElement>('.lightbox');
const frame = lightbox?.querySelector<HTMLElement>('.lightbox-frame');
if (lightbox && frame) {
  for (const link of $$<HTMLAnchorElement>('[data-video]')) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const player = document.createElement('iframe');
      player.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&rel=0&start=${link.dataset.start ?? 0}`;
      player.title = link.dataset.title ?? 'Gameplay video';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      lightbox.toggleAttribute('data-tall', 'tall' in link.dataset);
      frame.replaceChildren(player);
      lightbox.showModal();
    });
  }
  lightbox.addEventListener('close', () => frame.replaceChildren());
  lightbox.querySelector('.lightbox-close')!.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close();
  });
}

/* Level Demon runs inside the page on a computer. Its frame has a fixed size, so it is scaled to fit. */
const play = document.querySelector<HTMLElement>('[data-play]');
const stop = document.querySelector<HTMLButtonElement>('[data-stop]');
if (play && stop && matchMedia('(pointer: fine)').matches) {
  const [width, height] = [980, 664];
  const cover = [...play.children];
  const game = document.createElement('iframe');
  game.title = 'Level Demon';
  game.allow = 'autoplay; fullscreen; gamepad';
  game.style.width = `${width}px`;
  game.style.height = `${height}px`;
  game.addEventListener('load', () => game.focus());
  new ResizeObserver(() => (game.style.transform = `scale(${play.clientWidth / width})`)).observe(play);

  const show = (playing: boolean) => {
    play.style.aspectRatio = playing ? `${width} / ${height}` : '';
    play.replaceChildren(...(playing ? [game] : cover));
    stop.hidden = !playing;
  };
  const start = play.querySelector<HTMLAnchorElement>('a.for-keys')!;
  start.addEventListener('click', (event) => {
    event.preventDefault();
    game.src = play.dataset.play!;
    show(true);
  });
  stop.addEventListener('click', () => {
    show(false);
    start.focus();
  });
}

/* Copy the email address. If the browser refuses, the address is selected instead. */
for (const button of $$<HTMLButtonElement>('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      button.textContent = 'Copied';
    } catch {
      getSelection()?.selectAllChildren(button.previousElementSibling!);
      button.textContent = 'Selected';
    }
    setTimeout(() => (button.textContent = 'Copy'), 2500);
  });
}
