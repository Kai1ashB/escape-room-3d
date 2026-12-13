const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  for (const style of (process.argv[2] || 'blueprint,paper,clay').split(',')) for (const view of ['title', 'game', 'pause']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => errors.push(`${style}/${view}: ${e.message}`));
    await p.goto(`http://localhost:4300/?style=${style}&view=${view}`);
    await p.waitForSelector('body.ready');
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `shot-${style}-${view}.png` });
    await p.close();
  }
  console.log('errors:', errors.length ? errors : 'none');
  await b.close();
})();
