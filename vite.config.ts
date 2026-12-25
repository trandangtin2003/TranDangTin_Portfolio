import { createServer, defineConfig, type Plugin, type ViteDevServer } from 'vite';

/**
 * Each page is written in React (src/pages.tsx) and turned into plain HTML at build time.
 * Visitors get finished pages: nothing to wait for, and search engines can read everything.
 */
const PAGES: Record<string, [page: string, lang: string]> = {
  '/index.html': ['home', 'en'],
  '/vi/index.html': ['home', 'vi'],
  '/cv/index.html': ['cv', 'en'],
  '/vi/cv/index.html': ['cv', 'vi'],
};

const jsx = { jsx: 'automatic' } as const;

function staticPages(): Plugin {
  let dev: ViteDevServer | undefined;
  let renderer: Promise<ViteDevServer> | undefined;

  return {
    name: 'static-pages',
    configureServer(server) {
      dev = server;
    },
    handleHotUpdate({ server, file }) {
      if (/\/src\/.*\.tsx?$/.test(file)) server.ws.send({ type: 'full-reload' });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { path }) {
        const page = PAGES[path];
        if (!page) return html;
        const server =
          dev ??
          (await (renderer ??= createServer({
            configFile: false,
            logLevel: 'error',
            appType: 'custom',
            esbuild: jsx,
            optimizeDeps: { noDiscovery: true },
            server: { middlewareMode: true, hmr: false, ws: false },
          })));
        const { render } = await server.ssrLoadModule('/src/pages.tsx');
        const { head, body } = render(...page);
        return html.replace('<!--head-->', () => head).replace('<!--body-->', () => body);
      },
    },
    async closeBundle() {
      await (await renderer)?.close();
      renderer = undefined;
    },
  };
}

export default defineConfig({
  plugins: [staticPages()],
  esbuild: jsx,
  build: {
    target: 'es2020',
    rollupOptions: { input: Object.keys(PAGES).map((path) => path.slice(1)) },
    chunkSizeWarningLimit: 700,
  },
});
