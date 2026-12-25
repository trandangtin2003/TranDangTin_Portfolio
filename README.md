# Portfolio of Trần Đăng Tín, Unity Game Developer

Live: https://tran-dang-tin-portfolio.vercel.app

| Address | What it is |
|---|---|
| `/` and `/vi/` | the portfolio, in English and Vietnamese |
| `/cv/` and `/vi/cv/` | the CV as a page, also as PDF: `Tran-Dang-Tin-CV.pdf`, `Tran-Dang-Tin-CV-Tieng-Viet.pdf` |

## Change something

- **Text, both languages, site and CV:** `src/content.ts`
- **Email, phone, links, videos:** `src/contact.ts`
- **Pictures and gameplay loops:** `public/media/`. Keep the file name to replace one.
- **Layout and page colors:** `src/styles.css`. The colors of the bay, moment by moment from dusk to sunrise, are the table `EVENING` in `src/bay/light.ts`.
- **CV PDF:** after changing the text, run `npm run dev`, open `/cv/` and `/vi/cv/`, print to PDF (A4, no headers or footers, background graphics on) and replace the two files in `public/`.

## Run it

```
npm install
npm run dev      # preview while editing
npm run check    # look for mistakes
npm run build    # the finished site, in dist/
```

Pages are written in React and turned into plain HTML at build time (`vite.config.ts`), so visitors download no framework.
Pushing to `main` publishes the site. Any other branch gets its own preview from Vercel.

## The bay

The home page is a boat trip: scrolling rows the boat, and at five whirlpools a carved stone comes up that opens one part of the portfolio. "Quick view" shows the same five parts as one ordinary page. It is also what opens without WebGL 2 or with reduced motion. No model or picture was downloaded; everything is drawn by code.

- `src/journey.ts`: scroll to boat, stones to dialogs, menu, sound button.
- `src/music.ts`: the tune, the instruments, water, wind, crickets and birds, all worked out with Web Audio.
- `src/bay/bay.ts`: puts the scene together, the camera, the pointer and the loop. It lowers the resolution when frames take too long.
- `src/bay/light.ts`: the colors of every moment, and the paint functions that all shaders share.
- `src/bay/sky.ts`, `towers.ts`, `water.ts`: painted sky, rock towers (three levels of detail), and water with a mirror that is broken into brush strokes.
- `src/bay/boat.ts`, `cel.ts`: the boy, his boat and the flat, outlined look of figures.
- `src/bay/slab.ts`: the stones. The titles are carved from a canvas, so both languages work.
- `src/bay/life.ts`: lanterns, fireflies, petals, egrets, a fish, lotus, junks and floating houses.
- `src/bay/way.ts`: the route, the five stops and where the rocks stand.

## Credits

Element Hop: art by DoubleD Studio, which owns the game. Level Demon, MAM Mouse Maze, Web3 Quiz and Trust Maze: Trần Đăng Tín.
3D with [three.js](https://threejs.org) (MIT). Fonts: Arima, Be Vietnam Pro and Big Shoulders, SIL Open Font License (in `public/fonts/`). Built with help from Claude Code.
