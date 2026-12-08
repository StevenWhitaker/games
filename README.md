# Games

Note: This README was AI-generated.

Personal, offline web games (PWAs) for iPhone. No ads, no accounts, no network features.
The top-level `index.html` is a plain page linking to each game; each game lives in its own
folder and installs as its own home-screen app.

| Folder | Game |
| --- | --- |
| `connect4/` | Connect 4 |

## Connect 4

Note: This game was created by AI with very little human prompting.

- 2 players passing the phone, or 1 player vs the computer (Easy / Medium / Hard)
- Who goes first is random each game; against the computer you choose your color
- Press and hold on the board to preview where your piece will land; drag to change column;
  release to drop. Drag outside the shaded area before releasing to cancel.
- One-move Undo (against the computer it takes back your move and the computer's reply)
- Winning fours are highlighted (several at once if one move makes more than one)
- A game in progress is saved automatically and resumes when you reopen the app

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `ai.js` | Computer opponent (runs in a background Web Worker) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 connect4/tools/make_icons.py`) |

## Adding another game

Each game shares the site's storage with the others, so keep them apart:

1. Put the game in its own folder (e.g. `checkers/`) with its own `index.html`, `manifest.webmanifest`
   (`start_url` and `scope` set to `"./"`), icons and `sw.js`. Use only relative paths.
2. In its `sw.js`, use a unique cache prefix (Connect 4 uses `c4-`) and delete only caches with that prefix.
3. Prefix its `localStorage` keys (Connect 4 uses `c4.`).
4. Add a link to it in the top-level `index.html`. Never give the top-level page a service worker:
   it would take over every game's folder.

## Try it on a computer

From this folder run `python3 -m http.server 8000`, then open <http://localhost:8000> in a browser.
Use the browser's device toolbar (F12, then the phone icon) to see the iPhone-sized layout.
On `localhost` the games skip offline caching, so a normal reload always shows your latest edits.

## Install on the iPhone

1. Open the game's page in **Safari** (it must be Safari); the links page gets you there.
2. On the game's page, tap **Share → Add to Home Screen → Add**. (Do this on the game page, not the links page.)
3. Open it from the home screen once while online. After that it works offline.

## Updating a game

1. Edit its files, then bump the version in its `sw.js` (and `APP_VERSION` in its `app.js`, shown on its home screen).
2. Commit and push.
3. On the phone, open the app while online, close it fully (swipe it away), and open it again.
   The version number confirms the update.
