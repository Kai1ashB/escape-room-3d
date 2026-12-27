import { defineConfig } from 'vite';

// ONLINE_LOCAL=1 keeps best times and accounts in Firebase's emulator on this machine
// (online/README.md) instead of the real project
const ONLINE_LOCAL = process.env.ONLINE_LOCAL
  ? {
    projectId: 'demo-escape',
    apiKey: 'demo-key',
    authUrl: 'http://localhost:9099/identitytoolkit.googleapis.com/v1',
    tokenUrl: 'http://localhost:9099/securetoken.googleapis.com/v1/token',
    dbUrl: 'http://localhost:8080/v1',
  }
  : null;

// The published page may only run its own scripts and only talk to the services it uses, so even
// if one of them were broken into, nothing it sends could run here or carry anything away.
function contentPolicy(lan) {
  const reach = ['https://0.peerjs.com', 'wss://0.peerjs.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://firestore.googleapis.com'];
  if (lan || ONLINE_LOCAL) reach.push('http://localhost:*', 'ws://localhost:*'); // test builds
  const policy = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"], // (the panels set colors and sizes on their elements)
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    'media-src': ["'self'", 'data:', 'blob:', 'mediastream:'],
    'connect-src': ["'self'", 'data:', 'blob:', ...reach],
    'worker-src': ["'self'", 'blob:'],
    'frame-src': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
  };
  return {
    name: 'content-policy',
    apply: 'build', // (the dev server's own scripts wouldn't pass)
    transformIndexHtml: () => [{
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: Object.entries(policy).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ') },
      injectTo: 'head-prepend',
    }],
  };
}

export default defineConfig(({ mode }) => ({
  root: 'client',
  // Relative asset paths, so the build works at any address (e.g. username.github.io/repo/)
  base: './',
  plugins: [contentPolicy(mode === 'lan')],
  define: {
    // `vite --mode lan` talks to a matchmaking broker on this machine instead of the public one
    __PEER_LOCAL__: JSON.stringify(mode === 'lan'),
    // Port of that local broker; set PEER_PORT to run several test setups side by side
    __PEER_PORT__: JSON.stringify(Number(process.env.PEER_PORT) || 9000),
    __ONLINE_LOCAL__: JSON.stringify(ONLINE_LOCAL),
  },
  worker: { format: 'es' }, // (sound-worker.js loads each map's sounds by itself)
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: { port: 5173 },
}));
