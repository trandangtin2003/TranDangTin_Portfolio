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
- **Colors and layout:** `src/styles.css`. The red of the set is `uPaint` in `src/scene/stage.ts`.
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

## The live scenes

Everything in 3D is code, there are no models and no baked light. It loads after the page is readable; without WebGL 2, or with reduced motion, the pictures in `public/media/` stay.

- `src/scene/maze.ts`: the maze, line of sight, path finding (Dijkstra) and the rules of the chase. No drawing in here.
- `src/scene/scene.ts`: the first screen. The game runs in fixed steps of 1/60 s and lowers its resolution when frames take too long.
- `src/scene/shaders.ts`: the light. For every lamp, 512 rays walk through the maze on the CPU and store how far they get; a pixel that is farther away is in shadow. The rats see with the same rays.
- `src/scene/stage.ts`, `wall.ts`: the red letters and the lamp that hangs over them.
- `src/scene/strip.ts`: the penguin that walks down the work experience.

## Credits

Element Hop: art by DoubleD Studio, which owns the game. Level Demon, MAM Mouse Maze, Web3 Quiz and Trust Maze: Trần Đăng Tín.
3D with [three.js](https://threejs.org) (MIT). Fonts: Big Shoulders and Be Vietnam Pro, SIL Open Font License (in `public/fonts/`). Built with help from Claude Code.
