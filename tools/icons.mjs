// Draws the app icons: node tools/icons.mjs
import { webkit } from 'playwright';
import { readFileSync } from 'node:fs';
const font = readFileSync('node_modules/@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2').toString('base64');
const w = (i, r0, r1) => { const a = (i * 18 - 9) * Math.PI / 180, b = (i * 18 + 9) * Math.PI / 180, p = (r, t) => `${Math.sin(t) * r} ${-Math.cos(t) * r}`; return `M${p(r0, a)}L${p(r1, a)}L${p(r1, b)}L${p(r0, b)}Z`; };
const rays = Array.from({ length: 20 }, (_, i) => `<path d="${w(i, 0, 400)}" fill="${i % 2 ? '#ffc23d' : '#ff9e45'}"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512" width="100%" height="100%">${rays}
<circle r="216" fill="#2b1038"/><circle r="192" fill="#ff6f59"/><circle r="146" fill="#fff4dc"/><circle r="100" fill="#35c9a5"/><circle r="52" fill="#2b1038"/>
<g transform="rotate(-6)" font-family="Shrikhand" font-size="196" text-anchor="middle" stroke="#2b1038" stroke-linejoin="round"><text x="-2" y="78" stroke-width="44" fill="#2b1038">TT</text><text x="-10" y="68" stroke-width="24" paint-order="stroke" fill="#fff4dc">TT</text></g></svg>`;
const b = await webkit.launch();
for (const s of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.setContent(`<style>@font-face{font-family:Shrikhand;src:url(data:font/woff2;base64,${font})}*{margin:0}svg{display:block}</style>${svg}`);
  await p.evaluate(() => document.fonts.load('20px Shrikhand')); await p.waitForTimeout(200);
  await p.screenshot({ path: `public/icon-${s}.png` });
}
await b.close();
