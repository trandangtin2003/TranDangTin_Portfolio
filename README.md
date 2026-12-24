# Portfolio of Tran Dang Tin (Dang), Unity game developer

Live: https://tran-dang-tin-portfolio.vercel.app

- `/` is the portfolio.
- `/cv/` is the one-page CV, also as `/Tran-Dang-Tin-CV.pdf`.

## Change something

- **Text:** `src/content.ts`, for the site and the CV. Captions, buttons and picture descriptions are in `src/pages.tsx`.
- **Email and profile links:** `src/contact.ts`.
- **Pictures and gameplay loops:** `public/media/`. Keep the file name to replace one.
- **Colors and layout:** `src/styles.css`.
- **CV PDF:** after changing the CV text, run `npm run dev`, open `/cv/`, print to PDF (A4, no headers or footers) and replace `public/Tran-Dang-Tin-CV.pdf`.

## Run it

```
npm install
npm run dev      # preview while editing
npm run check    # look for mistakes
npm run build    # the finished site, in dist/
```

Pages are written in React and turned into plain HTML at build time (`vite.config.ts`), so visitors download no framework.
Pushing to `main` publishes the site. Any other branch gets its own preview link from Vercel.

## Credits

Element Hop art by DoubleD Studio. Fonts: Anybody and Archivo, SIL Open Font License (in `public/fonts/`).
