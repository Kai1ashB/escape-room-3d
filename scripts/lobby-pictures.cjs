// Takes the lobby's backdrop pictures: each map's opening view (its lobbyView), saved as
// client/public/lobby/<map>.webp. Run it again after changing what a map looks like.
//
//   npm run build && npx vite preview --port 4173      (in one terminal)
//   node scripts/lobby-pictures.cjs [http://localhost:4173/] [map ...]
//
// Needs Playwright with Chromium (npm i -g playwright && npx playwright install chromium).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const base = /^https?:/.test(args[0] ?? '') ? args.shift() : 'http://localhost:4173/';
const OUT = path.join(__dirname, '..', 'client', 'public', 'lobby');
// maps that look better a little way into the game: the stage, and how many seconds ago it began
// (these need the dev server, npm run dev, because the rules are loaded by their path)
const MOMENT = { 'sign-here': ['lit', 60], 'olive-has-the-keys': ['code', 60], 'next-stop-sunrise': ['lounge', 9] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  // full quality, whatever the frame rate
  await page.addInitScript(() => localStorage.setItem('graphics.mode', 'high'));
  await page.goto(`${base}?debug=1`, { waitUntil: 'networkidle' });
  const ids = args.length ? args : await page.evaluate(() => [...document.querySelectorAll('.map-row')].map((r) => r.dataset.id));
  await page.addStyleTag({ content: '#lobby, #lobby-backdrop, #fps, .toast, #toasts { display: none !important; }' });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of ids) {
    await page.evaluate((id) => window.__game.showMap(id), id);
    await page.waitForFunction((id) => window.__game.map?.id === id, id, { timeout: 120000 });
    // (a game that has begun also has things to say: only the picture itself is wanted)
    if (MOMENT[id]) await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
    if (MOMENT[id]) await page.evaluate(async ([id, [stage, ago]]) => {
      const R = await import(`/maps/${id}/rules.js`), me = { id: 'x', name: '', position: [0, -50, 0], slot: 0 };
      const room = { players: new Map([['x', me]]), puzzle: R.createPuzzle(), startedAt: Date.now() - ago * 1000 };
      room.puzzle.started = true; R.skipTo(room, stage, Date.now());
      const state = { ...room, players: [me] }, { map } = window.__game;
      map.apply(state); setInterval(() => window.__game.map === map && map.update(0.05, state), 50);
    }, [id, MOMENT[id]]);
    await sleep(6000); // shaders compiled, shadows and anything that settles in drawn
    const png = await page.screenshot({ type: 'png' });
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = new OffscreenCanvas(img.width, img.height);
      c.getContext('2d').drawImage(img, 0, 0);
      const blob = await c.convertToBlob({ type: 'image/webp', quality: 0.8 });
      return [...new Uint8Array(await blob.arrayBuffer())];
    }, png.toString('base64'));
    fs.writeFileSync(path.join(OUT, `${id}.webp`), Buffer.from(webp));
    console.log(`${id}.webp  ${Math.round(webp.length / 1024)} KB`);
  }
  await browser.close();
})();
