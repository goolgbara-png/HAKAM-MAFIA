# HAKAM MAFIA

Arabic right-to-left game-host PWA.

## Technology
- HTML5 — semantic document shell.
- CSS3 — responsive design system, visual states and motion.
- Vanilla JavaScript (ES2022) — game engine, UI enhancements and browser APIs.
- Playwright — automated Chromium interaction tests.
- Service Worker — offline application-shell caching.

## Layout
- `index.html`: document shell
- `css/app.css`: visual system
- `js/app.js`: existing game engine and global actions
- `js/ui.js`: UI-only behavior, transitions and connection state
- `sw.js`: offline app shell
- `manifest.webmanifest`: installation metadata
- `tests/app.spec.js`: browser tests

The game engine remains a classic script because existing buttons call global functions through HTML event handlers. New UI behavior is isolated in `js/ui.js`.

## Local development
Requires Node.js 24+ and Python 3.

```bash
npm install
npm run check:source
npx playwright install chromium
npm run test:e2e
python3 -m http.server 4173
```

Open `http://localhost:4173`.

Game history, settings and session state remain in browser local storage. The app does not currently include accounts or cloud synchronization.
