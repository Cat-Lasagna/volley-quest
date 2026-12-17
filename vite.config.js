import { defineConfig } from 'vite';

// `base: './'` makes the build relocatable: it works at the domain root, in a
// GitHub Pages project sub-path (https://user.github.io/volley-quest/) and on
// any static host without rebuilding.
export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 5173, strictPort: true, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
