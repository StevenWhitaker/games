# Games

Note: This README was AI-generated.

Personal, offline web games (PWAs) for iPhone. No ads, no accounts, no network features.
The top-level `index.html` is a plain page linking to each game; each game lives in its own
folder and installs as its own home-screen app.

| Folder | Game |
| --- | --- |
| `checkers/` | Checkers |
| `chess/` | Chess |
| `connect4/` | Connect 4 |
| `mancala/` | Mancala |
| `tictactoe/` | Tic-Tac-Toe |

## Checkers

Note: This game was created by AI.

- 2 players passing the phone (Black always at the bottom), or 1 player vs the computer
  (Easy / Medium / Hard); against the computer you choose your color and your side is at the bottom
- American rules: Black moves first; jumping is compulsory (any jump may be chosen, not just the longest)
  and a multi-jump must be finished; a man reaching the far row is crowned and its move ends there;
  kings move one square in any diagonal direction
- Tap a piece to see where it can go, then tap where it should go; or drag it (it floats just above your finger).
  When a jump is compulsory, "Must jump!" is shown in orange, the squares of the pieces that can jump are
  highlighted in blue, and the pieces they would take (every one in a multi-jump) in orange
- Multi-jumps: a dot marks where the jump ends (pick it and the piece makes every hop), and a ring marks the
  next square along the way (pick it and the piece stops there, with the jumped pieces faded, ready for the rest).
  If two different jumps end on the same square, that square gets no dot: go through the rings instead.
  Tapping off the board takes back a half-made jump
- You lose when you have no pieces left or no legal move. Draws: the same position three times, or 40 moves
  each without a capture or a man moving
- **Last Move** button (off by default): highlights the last move's squares and draws an arrow along its path,
  with an × on each piece it took
- Captured pieces are shown beside the board
- One-move Undo (against the computer it takes back your move and the computer's reply)
- Quit Game asks for confirmation mid-game
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `engine.js` | Rules and computer opponent (the computer runs in a background Web Worker) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/`, `pieces/` | Home-screen metadata, icons and piece drawings |
| `tools/make_art.py` | Regenerates the pieces and icons (`python3 checkers/tools/make_art.py`) |
| `tools/test_engine.js` | Rules tests (`node checkers/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node checkers/tools/test_app.js`) |
| `tools/match.js` | Plays the levels against each other (`node checkers/tools/match.js`) |

## Chess

Note: This game was created by AI.

- 2 players passing the phone (White always at the bottom), or 1 player vs the computer
  (Easy / Medium / Hard); against the computer you choose your color and your side is at the bottom
- Tap a piece to see its moves, then tap where it should go; or drag it (it floats just above your finger)
- Full rules: castling, en passant, promotion (you choose the piece), check, checkmate, stalemate,
  and automatic draws (threefold repetition, 50-move rule, not enough pieces to checkmate)
- **Last Move** button (off by default): highlights the last move's squares and draws an arrow (bent for knights;
  two arrows for castling; an × marks a pawn taken en passant)
- Captured pieces are shown beside the board; "Check!" is shown in orange and "Checkmate!" in red
- One-move Undo (against the computer it takes back your move and the computer's reply)
- Quit Game asks for confirmation mid-game
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `engine.js` | Rules and computer opponent (the computer runs in a background Web Worker) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/`, `pieces/` | Home-screen metadata, icons and piece drawings |
| `tools/make_art.py` | Regenerates the pieces and icons (`python3 chess/tools/make_art.py`) |
| `tools/test_engine.js` | Rules tests (`node chess/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node chess/tools/test_app.js`) |
| `tools/match.js` | Plays the levels against each other (`node chess/tools/match.js`) |

## Connect 4

Note: This game was created by AI with very little human prompting.

- 2 players passing the phone, or 1 player vs the computer (Easy / Medium / Hard)
- Who goes first is random each game; against the computer you choose your color
- Press and hold on the board to preview where your piece will land; drag to change column;
  release to drop. Drag outside the shaded area before releasing to cancel.
- One-move Undo (against the computer it takes back your move and the computer's reply)
- Winning fours are highlighted (several at once if one move makes more than one)
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `ai.js` | Computer opponent (runs in a background Web Worker) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 connect4/tools/make_icons.py`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node connect4/tools/test_app.js`) |

## Mancala

Note: This game was created by AI.

- 2 players passing the phone (Blue on the bottom row, Orange on the top), or 1 player vs the computer
  (Easy / Medium / Hard; you are always Blue). Who goes first is random each game
- 3, 4 or 5 stones in each pit to start (fewer make a shorter game), chosen in **Settings** on the home screen;
  a **How to Play** button explains the rules
- Kalah rules: stones are sown counterclockwise, one per pit, into your own store but never the other player's.
  Last stone in your store: go again ("Go again!" is shown in orange). Last stone in an empty pit of yours:
  you take it, plus any stones in the pit across. When either row is empty the game ends and the other row's
  stones go to its owner's store. Most stones wins; equal is a tie
- Press a pit to see where its stones would go (the places that get one are tinted, the last is ringed);
  slide to another pit to change it; let go to play it, or let go off your pits to cancel.
  The pits you can play have a faint white ring
- Each pit starts with stones of one color: red, orange, yellow, green, blue, purple from each player's own
  left (so the top row reads purple to red on screen). Stones keep their color as they move around
- Stones are dropped one at a time, so you can follow each move; captures flash orange before they go to the store
- Each pit's count is shown on its owner's edge of the board, and the store totals in colored badges
- **Last Move** button (off by default): highlights the pit played and where its last stone went, with an arrow
  from one to the other through every place a stone was dropped (so it shows the direction). When the stones go
  all the way round, the arrow spirals: it starts near the board's edge, and each time it comes back into the row it
  started on it runs further inside (the second time round, through the middle of the pits), so it never
  retraces itself
- One-move Undo (against the computer it takes back your move and all the computer's goes after it)
- Quit Game asks for confirmation mid-game
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `engine.js` | Rules and computer opponent (the computer runs in a background Web Worker) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 mancala/tools/make_icons.py`) |
| `tools/test_engine.js` | Rules tests (`node mancala/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node mancala/tools/test_app.js`) |
| `tools/match.js` | Plays the levels against each other (`node mancala/tools/match.js`) |

## Tic-Tac-Toe

Note: This game was created by AI.

- 2 players passing the phone, or 1 player vs the computer (Easy / Hard)
- Who goes first is random each game; against the computer you choose X or O
- Easy makes mistakes; Hard plays perfectly and can never be beaten (the best you can do is a draw)
- Tap a square to play there. While pressing, a faint mark shows where it will go; slide to another
  square to change it, or onto a taken square or off the board to cancel
- Winning lines are struck through (two at once if one move makes two)
- One-move Undo (against the computer it takes back your move and the computer's reply)
- Quit Game asks for confirmation mid-game
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `ai.js` | Rules and computer opponent |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 tictactoe/tools/make_icons.py`) |
| `tools/test_ai.js` | Computer-opponent tests, including that Hard never loses (`node tictactoe/tools/test_ai.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node tictactoe/tools/test_app.js`) |

## Adding another game

Each game shares the site's storage with the others, so keep them apart:

1. Put the game in its own folder (e.g. `backgammon/`) with its own `index.html`, `manifest.webmanifest`
   (`start_url` and `scope` set to `"./"`), icons and `sw.js`. Use only relative paths.
2. In its `sw.js`, use a unique cache prefix (Connect 4 uses `c4-`, Chess `ch-`, Tic-Tac-Toe `ttt-`, Checkers `ck-`, Mancala `mc-`) and delete only caches with that prefix.
3. Prefix its `localStorage` keys (Connect 4 uses `c4.`, Chess `ch.`, Tic-Tac-Toe `ttt.`, Checkers `ck.`, Mancala `mc.`).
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
