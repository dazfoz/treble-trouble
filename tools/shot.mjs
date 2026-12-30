// Screenshot the running dev server in WebKit at iPad size.
// node tools/shot.mjs <outDir> <gameId> [players=3] [turns=4] [WxH=1180x745] [opts JSON]
// Plays that many bot-aimed turns first, then captures mid-turn. Prints page errors.
import { webkit } from 'playwright';
const [,, out, id, n = '3', turns = '4', size = '1180x745', opts = '{}'] = process.argv;
const [width, height] = size.split('x').map(Number);
const b = await webkit.launch(), p = await b.newPage({ viewport: { width, height }, hasTouch: true });
await p.routeWebSocket(/.*/, () => {}); // no hot reload mid-shot
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
const url = process.env.URL ?? 'http://localhost:5199/';
await p.goto(url);
await p.waitForFunction(() => window.tt?.demo);
if (['home', 'players', 'settings', 'night'].includes(id)) await p.evaluate(s => window.tt.go({ s }), id);
else if (id.startsWith('setup:')) await p.evaluate(g => window.tt.go({ s: 'setup', id: g }), id.slice(6));
else await p.evaluate(async ([id, n, turns, opts]) => {
  await window.tt.demo(id, n, turns, opts);
}, [id, +n, +turns, JSON.parse(opts)]);
await p.waitForTimeout(1700);
const f = `${out}/${id.replace(':', '-')}-${n}p-${turns}t-${width}.png`;
await p.screenshot({ path: f }); console.log(f);
await b.close();
