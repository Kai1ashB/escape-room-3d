import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  root: 'client',
  // Relative asset paths, so the build works at any address (e.g. username.github.io/repo/)
  base: './',
  define: {
    // `vite --mode lan` talks to a matchmaking broker on this machine instead of the public one
    __PEER_LOCAL__: JSON.stringify(mode === 'lan'),
    // Port of that local broker; set PEER_PORT to run several test setups side by side
    __PEER_PORT__: JSON.stringify(Number(process.env.PEER_PORT) || 9000),
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: { port: 5173 },
}));
