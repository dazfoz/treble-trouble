// A person's-eye run through the real app in WebKit at iPad size. URL=... node tests/e2e.mjs <shotDir>
import { webkit } from 'playwright';
import assert from 'node:assert/strict';
const dir = process.argv[2], url = process.env.URL ?? 'http://localhost:5199/';
const b = await webkit.launch(), c = await b.newContext({ viewport: { width: 1180, height: 745 }, hasTouch: true }), p = await c.newPage();
if (!process.env.URL) await p.routeWebSocket(/.*/, () => {});
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const shot = n => dir && p.screenshot({ path: `${dir}/e2e-${n}.png` });
const btn = (name, exact = true) => p.getByRole('button', { name, exact });
await p.goto(url);
// add two people from the game's own setup screen
await p.locator('.poster', { hasText: 'only quicker' }).click();
for (const n of ['Robin', 'Sam']) {
  await btn('Add player').click(); await p.getByLabel('Name').fill(n); await shot('new-player'); await btn('Save player').click();
}
await btn('Read the rules').click(); await p.waitForTimeout(500); await shot('rules'); await btn('Close').click();
await p.getByRole('radio', { name: 'Anything' }).first().click();                     // straight out
await btn('Game on!').click(); await p.waitForTimeout(1600);
// throw a dart at treble 20 by touching the drawn board
const box = await p.locator('.board').boundingBox();
const at = (x, y) => [box.x + box.width / 2 + x * Math.min(box.width, box.height) / 420, box.y + box.height / 2 + y * Math.min(box.width, box.height) / 420];
const tap = async (x, y) => { const [a, d] = at(x, y); await p.mouse.move(a, d); await p.mouse.down(); await p.mouse.up(); };
const left = async () => Number(await p.locator('.xbig').textContent());
await tap(0, -97); assert.equal(await left(), 241, 'T20 scores 60');
{ const [a, d] = at(0, -97); await p.mouse.move(a, d); await p.mouse.down(); await shot('loupe'); await p.mouse.up(); }
await tap(0, 0); assert.equal(await left(), 131, 'bull scores 50');
await p.waitForTimeout(300); await shot('turn-over');
// correct dart three from bull to a miss, then undo and redo it
await p.locator('.slot').nth(2).click(); await tap(0, -190); assert.equal(await left(), 181, 'correcting a dart rescoring');
await btn('Undo').click(); assert.equal((await p.locator('.slot.full').count()), 2, 'undo takes back one dart');
await tap(0, -97); await p.waitForTimeout(400); await shot('180');
await p.waitForTimeout(3600); assert.match(await p.locator('.xname b').textContent(), /Sam/, 'passes the oche on its own');
// keys and typed totals
await btn('Type the total').click(); await shot('total'); for (const d of ['1', '0', '0']) await btn(d).first().click(); await btn('Enter').click(); await p.waitForTimeout(200);
await p.locator('.nextup').click(); await btn('Score each dart').click(); await btn('Use keys').click(); await p.waitForTimeout(1500); await shot('keys');
// leave and come back: nothing lost
await p.reload(); await p.locator('.resume').click(); assert.equal(await left(), 121, 'resumes the same score');
// Robin finishes 121: T20, T20, 1
await btn('Treble 20').click(); await btn('Treble 20').click(); await btn('1').click();
await p.waitForTimeout(500); await shot('win'); await p.waitForTimeout(2600); await shot('results');
assert.match(await p.locator('.results h1').textContent(), /Robin wins/);
await btn('All games').click(); await btn('Players').click(); await shot('league');
await p.locator('.league button').first().click(); await p.waitForTimeout(300); await shot('profile');
await btn('Back to players').click(); await btn('Back to games').click();
await btn('Settings').click(); await shot('settings'); await btn('Back to games').click();
await btn('Party night').click(); await p.waitForTimeout(200); await shot('night');
// a bot game plays its own turns
await btn('Back to games').click(); await p.locator('.poster', { hasText: 'Hit 1 to 20' }).click();
await p.locator('.pchip', { hasText: 'The Machine' }).click(); await p.locator('.pchip', { hasText: 'Sam' }).click();
await btn('Game on!').click(); await p.waitForTimeout(1200); await btn('End turn').count();
await p.waitForTimeout(500); await p.getByRole('button', { name: /Miss/ }).first().click(); await btn('End turn').click(); await p.locator('.slot.full').first().waitFor({ timeout: 9000 }); await shot('bot');
assert.deepEqual(errs, []); console.log('e2e ok'); await b.close();
