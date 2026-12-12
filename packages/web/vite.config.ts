import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const apiFile = fileURLToPath(new URL('../../api/pvgis.ts', import.meta.url));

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

export default defineConfig({ plugins: [react(), devApi()], base: './', build: { outDir: '../../dist', emptyOutDir: true } });
