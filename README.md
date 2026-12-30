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
- **The film on a job card:** `public/media/job-<name>-loop.mp4` (upright, 480 × 800, no sound, a few seconds), the same as `.av1.mp4`, and its first picture `job-<name>.webp`. Put your own recording there to replace the painted film. `<name>` is freelance, hifiveplus, tnt or startup; DoubleD Studio uses `element-hop`.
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

## The edition for clients on Upwork

Upwork allows no contact details in a portfolio, nor on a site that the portfolio links to. So there is a second edition without any: no email, phone, LinkedIn, GitLab, YouTube channel or CV, and no way to the full site. Its buttons lead to his profile on Upwork, and a few lines speak to clients instead of studios. Everything else comes from the same source, so a change reaches both.

- It is a site of its own: a second Vercel project from this repository, named `dangtin-games`. The name tells the build what to make. Anywhere else set `EDITION=upwork`.
- Previews of the full site also show it, at `/upwork/` and `/upwork/vi/`. The published full site does not have it.
- Its own words are `clients` at the end of `src/content.ts`. Its share picture is `public/og-clients.jpg`, made from `lab/og.html?clients`.
- The build stops when a contact detail is left anywhere in it (`clients()` in `vite.config.ts`).

## The bay

The home page is a boat trip: scrolling rows the boat, and at five whirlpools a carved stone comes up that opens one part of the portfolio. "Quick view" shows the same five parts as one ordinary page, and the boat button there leads back to the stop of the part that is being read. In both views the parts float on water with koi in it. It is also what opens without WebGL 2 or with reduced motion. No model or picture was downloaded; everything is drawn by code.

- `src/client.ts`: the hand of cards, the console, the lanterns, the postcard, the videos, sound and the change between the two views.
- `src/journey.ts`: scroll to boat, stones to dialogs, what the boy says, the sign over the next whirlpool.
- `src/music.ts`: the tune, the instruments, water, wind, crickets and birds, all worked out with Web Audio.
- `src/bay/bay.ts`: puts the scene together, the camera, the pointer and the loop.
- `src/pace.ts`: how sharp every moving picture can be on this machine. When frames come late it tries fewer pixels; where that does not help it shows 30 sharp frames a second instead of 60 blurred ones.
- `src/bay/light.ts`: the colors of every moment, and the paint functions that all shaders share.
- `src/bay/sky.ts`, `towers.ts`, `water.ts`: painted sky, rock towers (three levels of detail), and water with a mirror that is broken into brush strokes.
- `src/bay/boat.ts`, `cel.ts`: the boy, his boat and the flat, outlined look of figures.
- `src/bay/slab.ts`: the stones. The titles are carved from a canvas, so both languages work.
- `src/bay/life.ts`: lanterns, fireflies, petals, egrets, a fish, lotus, junks and floating houses.
- `src/school.ts`: how a school of koi swims, bends, flees and comes to be fed, and the light on its scales. `src/pool.ts` draws the koi and the water under the parts (plain WebGL 2, no library), `src/bay/koi.ts` the ones that keep the boat company. Below words the water is deep: the shader limits how bright anything may be there, so the text always stays readable.
- `src/bay/way.ts`: the route, the five stops and where the rocks stand. `beam.ts`: the light over the next whirlpool.
- `lab/`: pages for the workshop, only with `npm run dev`. `lab/film.html?film=tnt&n=60` shows one picture of a card film, `lab/props.html?prop=console` the painted console, lanterns and scrolls, `lab/hand.html?layer=back` the hand that holds the cards, `lab/koi.html` and `lab/pads.html` the koi and the lotus as they are painted, `lab/pool.html?part=games&t=6` the water alone.

## The old computer in "About me"

`src/haunt/` holds the computer that falls into the water with his portrait on its screen, and the short horror scene that Enter starts. It is built in small steps soon after the page has opened, so that the computer falls the moment "About me" is opened. The scene plays at the place of the computer: the water of the page turns nearly black, over the words lies only a thin veil, and the page can be read and scrolled all the time. Without WebGL 2, on machines without a graphics chip and for visitors who want no motion, a picture of the same computer (`public/media/desk.webp`) takes its place.

- `play.ts`: everything that happens after Enter, told as a function of time. The table `T` holds every moment in seconds; the poses and the light follow below it.
- `fright.ts`: the sound, made by code. It follows the same table.
- `index.ts`: the arrival, Enter, skip, mute, replay, and when the scene ends by itself (scrolled away, stone closed, tab left).
- `veil.ts`: the night over the page. Every word keeps a contrast of at least 4.5 to 1 below it.
- `figure.ts` (he himself, free to stand and crawl), `desk.ts` (monitor and keyboard), `screen.ts` (the editor and the glass), `water.ts` (rings, drops, the black mirror), `paint.ts` (night, screen light, daylight), `stage.ts` (puts it together).
- The texts are `about.desk` in `src/content.ts`.
- `lab/haunt.html`: type `play(10.7)` in the console to see one moment. `lab/fright.html` plays the sound alone.
- Rules worth keeping: never more than two flashes in one second, nothing loud, nobody jumps at the visitor, every word stays readable, and Esc always works.

## Browsers that darken websites

Some browsers and extensions repaint light pages. The page says that it is dark by design (`color-scheme: only dark`, `darkreader-lock`), and its papers say that they are light (`color-scheme: only light`), so letters and paper keep their colors. For browsers that do it all the same, a paper is a plain color with a gray grain over it (`public/media/grain.webp`), never a picture of paper: then letters and paper change together. Letters on the lanterns, which are pictures, get their ink from a picture too.

## Credits

Element Hop: art by DoubleD Studio, which owns the game. Level Demon, MAM Mouse Maze, Fusion Quiz Blockchain and Trust Maze: Trần Đăng Tín. Engine logos belong to their owners.
3D with [three.js](https://threejs.org) (MIT). Fonts: Arima, Be Vietnam Pro and Big Shoulders, SIL Open Font License (in `public/fonts/`). Built with help from Claude Code.
