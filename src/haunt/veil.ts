import type { Box } from './stage';

/**
 * The night that falls on the page while he comes out of the screen. The water below the page turns nearly black; over the page itself
 * lies only a thin veil, so that every word can still be read. Clicks and the wheel go through it.
 */
export const createVeil = () => {
  const make = (name: string, parts: number) => {
    const el = document.createElement('div');
    el.className = name;
    el.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < parts; i++) el.append(document.createElement('i'));
    return el;
  };
  const [over, under] = [make('haunt-night', 2), make('haunt-water', 1)];
  const [dim, green, deep] = [...over.children, ...under.children] as HTMLElement[];
  let was = '';
  return {
    /** `page`: what is open now, the page or a stone; `water`: the element with the koi */
    show(page: Element, water: Element) { page.append(over); water.append(under); },
    hide() { over.remove(); under.remove(); },
    /** `place`: where the computer is in the window; `ring`: daylight comes back from there */
    set(place: Box, n: { dark: number; green: number }, ring?: { x: number; y: number; r: number; soft: number }) {
      const at = [place.left + place.width * 0.475, place.top + place.height * 0.5, place.width].map(Math.round);
      if (at.join() !== was) { was = at.join(); for (const el of [over, under]) ['--x', '--y', '--w'].forEach((k, i) => el.style.setProperty(k, `${at[i]}px`)); }
      dim.style.opacity = deep.style.opacity = n.dark.toFixed(3);
      green.style.opacity = n.green.toFixed(3);
      const mask = ring ? `radial-gradient(circle at ${ring.x.toFixed()}px ${ring.y.toFixed()}px, transparent ${Math.max(0, ring.r - ring.soft).toFixed()}px, #000 ${ring.r.toFixed()}px)` : '';
      over.style.maskImage = under.style.maskImage = mask;
    },
  };
};
