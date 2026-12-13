import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  root: 'client',
  // Relative asset paths, so the build works at any address (e.g. username.github.io/repo/)
  base: './',
  define: {
    // `vite --mode lan` talks to a matchmaking broker on this machine instead of the public one
    __PEER_LOCAL__: JSON.stringify(mode === 'lan'),
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: { port: 5173 },
}));
