// Serves dist/ under a sub-folder like GitHub Pages does, loads it, cuts the network, and loads it again.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x').pathname;
  if (!u.startsWith('/some-repo/')) { r.writeHead(404).end(); return; }
  const f = u.slice(11) || 'index.html';
  try { const b = await readFile('dist/' + f); r.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'text/plain' }).end(b); } catch { r.writeHead(404).end(); console.log('404', u); }
}).listen(5301);
const url = 'http://localhost:5301/some-repo/';
for (const [name, launch] of [['webkit', () => webkit.launch()], ['chromium', () => chromium.launch({ channel: 'msedge' })]]) {
  const b = await launch(), c = await b.newContext({ viewport: { width: 1180, height: 745 } }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.locator('.poster').first().waitFor();
  if (name === 'chromium') { // Playwright's WebKit can't go offline through a service worker reliably
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(500);
    await c.setOffline(true); await p.reload(); await p.locator('.poster').first().waitFor({ timeout: 5000 });
    assert.equal(await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('20px Shrikhand'); }), true);
  }
  assert.deepEqual(errs, []); console.log(name, 'ok'); await b.close();
}
srv.close();
