import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer, defineConfig, normalizePath, type Plugin, type ViteDevServer } from 'vite';
import { cvFile, email, links, phone, site } from './src/contact';

/**
 * Two editions come from this source: the full portfolio, and one for clients on Upwork without any contact details.
 * Upwork forbids contact details in a portfolio and on every site that it links to. So the second edition is a site of its own: whoever
 * shortens its address still finds no way to the full one. A project called `dangtin-games` on Vercel (or Render) builds it by itself;
 * anywhere else set EDITION=upwork. Previews of the full site show it below /upwork/, the published full site does not have it.
 */
const { EDITION, VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_PRODUCTION_URL, RENDER_EXTERNAL_HOSTNAME } = process.env;
const forClients = EDITION ? EDITION === 'upwork' : (VERCEL_URL ?? RENDER_EXTERNAL_HOSTNAME ?? '').startsWith('dangtin-games');
const host = VERCEL_PROJECT_PRODUCTION_URL ?? RENDER_EXTERNAL_HOSTNAME;

/**
 * Each page is written in React (src/pages.tsx) and turned into plain HTML at build time.
 * Visitors get finished pages: nothing to wait for, and search engines can read everything.
 */
const PAGES: Record<string, [page: string, lang: string, folder?: string, origin?: string]> = forClients
  ? {
      '/index.html': ['home', 'en', '/', host && `https://${host}`],
      '/vi/index.html': ['home', 'vi', '/', host && `https://${host}`],
    }
  : {
      '/index.html': ['home', 'en'],
      '/vi/index.html': ['home', 'vi'],
      '/cv/index.html': ['cv', 'en'],
      '/vi/cv/index.html': ['cv', 'vi'],
      ...(VERCEL_ENV !== 'production' && {
        '/upwork/index.html': ['home', 'en', '/upwork/'],
        '/upwork/vi/index.html': ['home', 'vi', '/upwork/'],
      }),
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

/** The edition for clients: its preview takes the frame of the full pages, and the build stops when a contact detail is left anywhere. */
function clients(): Plugin {
  const digits = phone.call.replace(/^\+84/, '').split('').join('[\\s.()-]*');
  const never = [email.split('@')[0] + '@', 'mailto:', '["\']tel:', digits, 'linkedin\\.com', 'gitlab\\.com', new URL(links.youtube).pathname.slice(1), ...Object.values(cvFile), new URL(site).host];
  const found = new RegExp(never.join('|'), 'i');
  const all = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? all(join(folder, f.name)) : join(folder, f.name)));
  let out = '';
  return {
    name: 'clients',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    resolveId: (id) => (/upwork\/(vi\/)?index\.html$/.test(id) ? normalizePath(resolve(id)) : undefined),
    load: (id) => (/upwork\/(vi\/)?index\.html$/.test(id) ? readFileSync(id.replace('/upwork/', '/'), 'utf8') : undefined),
    closeBundle() {
      if (forClients) {
        for (const file of [...Object.values(cvFile), 'sitemap.xml', 'og.jpg']) rmSync(join(out, file), { force: true });
        writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
      }
      const places = forClients ? [out] : [join(out, 'upwork'), join(out, 'assets')];
      for (const file of places.filter(existsSync).flatMap(all)) {
        const hit = /\.(html|js|css|txt|xml|json|svg)$/.test(file) ? readFileSync(file, 'utf8').match(found) : file.endsWith('.pdf') && [file];
        if (hit) throw new Error(`The edition for clients on Upwork must not contain "${hit[0]}": ${file}`);
      }
    },
  };
}

/** A picture or film that changed gets a new address, `/media/x.webp?v=1a2b3c4d`, so that no browser shows an old one from its memory. */
function freshMedia(): Plugin {
  const known = new Map<string, string>();
  const address = (url: string) => {
    if (!known.has(url)) {
      const file = `public${url}`;
      known.set(url, existsSync(file) ? `${url}?v=${createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8)}` : url);
    }
    return known.get(url)!;
  };
  const all = (text: string) => text.replace(/\/media\/[\w.-]+\.(?:webp|jpg|png|mp4)(?![\w?])/g, address);
  return {
    name: 'fresh-media',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      for (const f of Object.values(bundle)) {
        if (f.type === 'chunk') f.code = all(f.code);
        else if (/\.(css|html)$/.test(f.fileName)) f.source = all(String(f.source));
      }
    },
  };
}

export default defineConfig({
  plugins: [clients(), staticPages(), freshMedia()],
  esbuild: jsx,
  build: {
    target: 'es2020',
    rollupOptions: { input: Object.keys(PAGES).map((path) => path.slice(1)) },
    chunkSizeWarningLimit: 700,
  },
});
