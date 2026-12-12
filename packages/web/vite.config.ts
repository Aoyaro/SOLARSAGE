import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const apiFile = fileURLToPath(new URL('./api/pvgis.ts', import.meta.url));

/** In development, serve /api/pvgis with the same function Vercel runs in production. */
function devApi(): Plugin {
  return {
    name: 'solarsage-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/pvgis', async (req, res) => {
        const mod = await server.ssrLoadModule(apiFile);
        const r: Response = await mod.GET(new Request('http://localhost' + req.originalUrl));
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await r.text());
      });
    }
  };
}

/** Emits sw.js listing every built file, so the app opens and runs without internet after the first visit. */
function offlineSw(): Plugin {
  return {
    name: 'solarsage-offline-sw',
    apply: 'build',
    generateBundle(_o, bundle) {
      const files = ['./', ...Object.keys(bundle).map(f => './' + f)];
      const version = Date.now().toString(36);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `// SolarSage PV Studio offline cache (generated at build)
const CACHE = 'solarsage-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('./', { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
` });
    }
  };
}

export default defineConfig({ plugins: [react(), devApi(), offlineSw()], base: './' });
