# Treble Trouble

Darts scoring and party games for the iPad beside your dartboard. You throw real darts, tap in where they landed, and the app does the sums, the drama and the arguments.

Everything runs in the browser. There are no accounts and no server: players, stats and trophies stay on the device. It works offline once it has loaded.

## Put it on your iPad with GitHub Pages

1. Create an empty GitHub repository. On a free GitHub plan it has to be public for Pages to work.
2. In the repository, open Settings, then Pages, and set Source to "GitHub Actions".
3. From this folder, push to it:
   ```
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
4. The "Put it live on GitHub Pages" action tests, builds and publishes. A couple of minutes later the app is at `https://<you>.github.io/<repo>/`. Every later push updates it.
5. On the iPad, open that address in Safari, tap Share, then Add to Home Screen. Opened from the icon it runs full screen, and Safari won't clear your stats after a week of not using it.

## Work on it

```
npm install
npm run dev       # http://localhost:5173
npm test          # rules tests, and bots play every game at every player count
npm run build     # type-check and build into dist/
```

With the dev server on port 5199 (`npx vite --port 5199`), `node tests/e2e.mjs` plays through the real app in WebKit, and `node tools/shot.mjs <folder> <gameId> <players> <turns>` takes a screenshot of any game part-way through.

`docs/SPEC.md` has the rules decisions, the look, and how to add a game: one folder in `src/games/` and it appears on the menu.
