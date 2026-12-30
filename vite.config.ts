import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/** Fills the service worker's file list and version from the finished bundle, so each build gets its own cache. */
function serviceWorker(): Plugin {
  return {
    name: 'treble-trouble-sw', apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter(f => !f.endsWith('.map'));
      const extra = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
      const src = readFileSync('src/sw.js', 'utf8');
      const v = createHash('sha256').update(files.join() + src + readFileSync('index.html')).digest('hex').slice(0, 10);
      const list = ['./', ...new Set([...files.filter(f => f !== 'index.html'), ...extra])];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src.replace('__VERSION__', v).replace('"__FILES__"', JSON.stringify(list)) });
    },
  };
}

export default defineConfig({
  base: './', // relative, so it works at github.io/<any-repo-name>/
  plugins: [serviceWorker()],
  build: { target: 'safari16', assetsInlineLimit: 0 },
});
