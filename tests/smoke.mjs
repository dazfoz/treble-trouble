// Every game in WebKit: mid-game layout, results screen and rules page. node tests/smoke.mjs [shotDir]
import { webkit } from 'playwright';
const dir = process.argv[2], b = await webkit.launch(), bad = [];
for (const [w, h] of [[1180, 745], [1024, 690], [820, 1106]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.routeWebSocket(/.*/, () => {});
  let at = ''; p.on('pageerror', e => bad.push(`${at}: ${e.message}`)); p.on('console', m => m.type() === 'error' && bad.push(`${at}: ${m.text()}`));
  await p.goto(process.env.URL ?? 'http://localhost:5199/'); await p.waitForFunction(() => window.tt?.demo);
  const ids = await p.evaluate(() => window.tt.ids);
  for (const [id, min, max] of ids) for (const n of new Set([min, Math.min(2, max), max])) {
    at = `${id} ${n}p ${w}`;
    await p.evaluate(([id, n]) => window.tt.demo(id, n, n * 4 + 1, {}), [id, n]); await p.waitForTimeout(1300);
    // text in the stage that is cut off by the screen or sits outside the stage
    const out = await p.evaluate(() => {
      const st = document.querySelector('.stage')?.getBoundingClientRect(); if (!st) return [];
      return [...document.querySelectorAll('.stage *')].filter(e => [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())).filter(e => getComputedStyle(e).opacity !== '0')
        .map(e => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.right > st.right + 12 || r.left < st.left - 12 || r.bottom > st.bottom + 12 || r.top < st.top - 14)).map(([t]) => t);
    });
    if (out.length) bad.push(`${at}: outside stage: ${[...new Set(out)].slice(0, 4).join(' / ')}`);
    if (w === 1180) {
      await p.evaluate(([id, n]) => window.tt.demo(id, n, 9999, {}), [id, n]); await p.waitForTimeout(60);
      if (!await p.locator('.results h1').count()) bad.push(`${at}: no results screen`);
    }
  }
  if (w === 1180) for (const [id, min] of ids) {
    at = `${id} rules`; await p.evaluate(([id, n]) => window.tt.demo(id, n, 0, {}), [id, min]);
    await p.getByRole('button', { name: 'Rules', exact: true }).click(); const len = (await p.locator('.rules').textContent()).length;
    if (len < 350) bad.push(`${at}: only ${len} characters`); await p.getByRole('button', { name: 'Close', exact: true }).click();
  }
  console.log(w, ids.length, 'games'); await p.close();
}
console.log(bad.length ? bad.join('\n') : 'smoke ok'); await b.close(); process.exit(bad.length ? 1 : 0);
