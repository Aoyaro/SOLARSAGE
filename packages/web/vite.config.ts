import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /pvgis/* is proxied to PVGIS (which blocks browser calls).
// In production, VITE_PVGIS_BASE points at the Supabase function in supabase/functions/pvgis.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { proxy: { '/pvgis': { target: 'https://re.jrc.ec.europa.eu', changeOrigin: true, rewrite: p => p.replace(/^\/pvgis/, '/api') } } }
});
