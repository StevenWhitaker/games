# Games

Note: This README was AI-generated.

Personal, offline web games (PWAs) for iPhone. No ads, no accounts, no network features.
The top-level `index.html` is a plain page linking to each game; each game lives in its own
folder and installs as its own home-screen app.

| Folder | Game |
| --- | --- |
| `blockfall/` | Blockfall |
| `checkers/` | Checkers |
| `chess/` | Chess |
| `codebreaker/` | Codebreaker |
| `colorbynumber/` | Color by Number |
| `colorland/` | Color Land |
| `fourfall/` | Four Fall |
| `mancala/` | Mancala |
| `meltingsnowman/` | Melting Snowman |
| `seabattle/` | Sea Battle |
| `snake/` | Snake |
| `sugarshift/` | Sugar Shift |
| `tictactoe/` | Tic-Tac-Toe |

## Blockfall

Note: This game was created by AI.

- 1 player falling-block puzzle: steer the falling pieces (seven shapes of four blocks) into a 10-wide,
  20-tall well and fill whole rows to clear them. The game ends when the stack reaches the top
- Controls (anywhere below the score bar, not only on the well): drag sideways to move the piece; how
  far depends on how fast the finger moves: a slow drag moves 0.75 columns per cell width (precise), a
  quick swipe up to 1.25 columns per cell width, blending in between; drag down to move the piece down
  1.5 rows per cell height (it moves only while your finger moves, so it never runs on by itself). Each
  drag goes one way only, set by where the finger first heads: mostly down moves the piece down only,
  otherwise sideways only. Tap anywhere to turn the piece clockwise (a second finger can tap while the
  first drags). There is deliberately no drop-all-the-way gesture, and a finger still down when a piece
  lands can't drag the next piece down until it's lifted
- A ghost shows where the piece will land; turning next to a wall or the stack nudges the piece into
  room if there is any; a landed piece can still slide or turn for half a second (up to 15 times)
- Each piece is drawn as one joined shape (a cleared row splits a piece where it crossed it)
- Shows the next piece. No hold
- Pieces are random but fair: the longer a piece hasn't come, the likelier it is (weight = (pieces since
  it last came + 1)²). Repeats happen now and then; a piece practically never stays away more than ~20 pieces
- A new level every 10 rows. Pieces fall 1 row a second at level 1, then 2 more each level (3, 5, 7, …)
  up to the top speed, 40 rows a second, from level 21 (200 rows).
  Scoring: 100 / 300 / 500 / 800 for 1–4 rows at once, times the level, plus 1 point per row you drag a
  piece down
- Top-10 high scores on the home screen (a quit game doesn't count)
- Pause button: hides the well while paused. Leaving the app pauses too
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows a
  "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (drawing, gestures, pause, high scores) |
| `engine.js` | Rules: pieces, turning, gravity, landing, clearing rows, scoring, randomizer |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 blockfall/tools/make_icons.py`) |
| `tools/test_engine.js` | Rules tests (`node blockfall/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node blockfall/tools/test_app.js`) |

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

## Codebreaker

Note: This game was created by AI.

- Crack a secret code of colored pegs. Six colors (red, orange, yellow, green, blue, purple), each with its own
  symbol (dot, triangle, square, diamond, star, plus) so they can be told apart without seeing color.
  Colors can repeat in the code; there are no blank slots
- Options on the home screen (kept for next time): 4, 5 or 6 slots, and Easy or Hard, with a description of each:
  - Easy: 10 guesses. Each peg of a guess gets its own mark on its corner: black for the right color in the
    right spot, white for the right color in the wrong spot, none for no match
  - Hard: 12 guesses. The marks (black, then white) sit together in a box beside the guess, so you know how
    many are right but not which ones
  - Repeated colors: each peg of the code earns one mark at most. Right spots are marked first, then right
    colors in the wrong spot from left to right until that color runs out
- 1 player: the computer picks the code. 2 players: one player drags in a secret code (hidden as it's placed,
  with a Show button), then hands the phone over
- Drag a color from the palette into a slot of the current row (a near miss lands in the nearest slot; dropping
  on a filled slot replaces it). Drag a placed peg to another slot to move it (swapping with any peg there), or
  off the row (or tap it) to take it out. Tapping a color fills the first empty slot. Clear empties the row; Check scores it
  once every slot is filled. A computer keyboard works too: 1-6 add a color, Backspace, Enter
- The board shows every guess with its marks, the first guess at the bottom. The code sits behind a shield at
  the top and is revealed when the game ends, won or lost
- The pegs are sized to the screen's width (up to 52 px, and small enough that the six colors to pick from, the
  same size, fit across); when the rows are taller than the screen, the guesses
  scroll (the code stays put) and the row being filled in is scrolled into view after each guess
- No scores or stats
- Quit Game asks for confirmation once a guess has been checked
- A game in progress is saved automatically (including a half-filled row). If the app is closed mid-game,
  reopening it shows the game with a "Resume game?" prompt (Resume or New Game); a finished game, or one with no
  guesses yet, is not kept, so the app opens on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (board, dragging pegs, 2-player code entry) |
| `engine.js` | Rules: codes, scoring guesses, winning and losing |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.js` | Regenerates the icons (`node codebreaker/tools/make_icons.js`) |
| `tools/test_engine.js` | Rules tests (`node codebreaker/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node codebreaker/tools/test_app.js`) |

## Color by Number

Note: This game was created by AI.

- The home screen has a row of pictures for each kind, scrolled sideways: **Pixel Art** (215 hand-made pictures,
  in rows: Animals, Food & Treats, Plants & Nature, Things & Toys, Holidays & Seasons, Places & Scenes), then
  generated ones: **Pixel Creatures**, **Stained Glass**, **Mandalas**, **Flowers** (geometric patterns of
  overlapping circles, petals and stars), **Quilts** and **Landscapes** (low-poly mountains)
- Each generated row starts with **Generate New**: it shows a random new picture, with Simple / Medium / Detailed
  (each showing how many spaces it has) and a ↻ button for another; **Color It!** adds it to the front
  of that row. Each generated row also has 8 built-in pictures. A generated picture is stored as its seed, so it takes almost no space
- In Generate New you can also pick the colors: a color set (Pastel, Sunset, Ocean, …, matched dark to dark and
  light to light). **Remix** picks a different mix from the set, **Shuffle** moves the chosen colors around, and
  tapping any one of the picture's colors changes just that one (with a way back to the color it had). Tap the
  title to give it a name (up to 24 letters), shown on its tile and at the top while coloring; **Rename Picture** is
  in the ••• menu and the long-press menu
- Pick a color at the bottom (each has a ring showing how much of it is done, how many spaces are left, and a green
  check when finished), then tap a space with that number to color it, or drag across several (spaces of other
  numbers are skipped). Tapping a space with a different number points out its color. The spaces still to do in
  the chosen color are tinted blue and striped. The top shows the percentage done, with a bar under it. Tapping "12 left" under a color zooms to one of its spaces
- Pinch with two fingers to zoom and move; the numbers appear once there's room for them. The magnifier zooms to
  the nearest space of the chosen color; the corners button shows the whole picture. On a computer: scroll to
  zoom, right-drag or Shift-drag to move
- When a color is finished the next one is picked; when everything is colored, "Finished!" is shown
- Every picture keeps its own progress (saved as you go), so several can be part-done at once. Tiles show a
  progress bar, or a check mark when finished, and a small picture of how far you've got (drawn from the saved
  progress, so a started picture takes under 400 bytes of storage)
- In a generated row, a thin line separates your own pictures from the built-in ones. Press and hold a tile for
  **Restart Picture**, and **Delete Picture** for your own
- The ••• menu has **Restart Picture** and, for pictures you generated, **Delete Picture**. Tapping outside any
  dialog cancels it
- Spaces too small to tap start already colored in

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (home screen rows, coloring screen, Generate New) |
| `engine.js` | Turns a picture into numbered spaces: draws the shapes onto a grid, finds the separate pieces, places the numbers |
| `generators.js` | The picture generators, one per generated row (the same seed always makes the same picture) |
| `pixelart/*.js` | The hand-made pixel art, one file per home-screen row, drawn as rows of letters |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 colorbynumber/tools/make_icons.py`) |
| `tools/test_engine.js` | Engine and generator tests over many seeds (`node colorbynumber/tools/test_engine.js`) |
| `tools/test_app.js` | App-flow test with a simulated page (`node colorbynumber/tools/test_app.js`) |
| `tools/preview_pixelart.js` | Checks the pixel art and renders it to PNG files to check by eye (`node colorbynumber/tools/preview_pixelart.js OUTDIR [set]`) |
| `tools/pixel_sets.js` | Loads the pixel art files for the Node tools, in the order index.html lists them |
| `tools/preview_gen.js` | Renders generated pictures to PNG files (`node colorbynumber/tools/preview_gen.js OUTDIR mandala 1 1-8`) |

## Color Land

Note: This game was created by AI.

- A color race: 2–4 players passing the phone, or 1 player vs the computer.
  Each player picks one of 10 animals (in turn order); against the computer it gets another animal. Players
  take turns in the order picked. With only people, a random player starts each game (including Play Again);
  against the computer you always go first
- The board is a tall winding path through six areas (strawberries, pumpkins, sunflowers, pine forest,
  seaside, grape hill) up to the star under the rainbow. It scrolls, and follows whoever's turn it is.
  The colors cycle red, orange, yellow, green, blue, purple along the path, and each color also has its
  own white shape (heart, circle, star, leaf, drop, diamond) on the squares and the cards, so it can be
  played by someone color-blind
- Tap the deck to draw. One color: the next square of that color. Two: the second one. A picture card
  (one per area): straight to that picture, forward or back. If no square of that color is left, the
  card goes to the star. 60 cards: 7 singles and 2 doubles per color, plus 6 pictures, reshuffled when they run out
- You move your animal yourself: drag it, or tap the square it should go to. A wrong square wiggles; after
  2 misses the rest of the board dims and the right square gets a pulsing gold ring and a bouncing 👇. Tapping your own pawn is never a miss
- Land on the bottom of a rainbow bridge (there are 2) to climb up to the row above. Land on a snail
  (there are 3) and you're stuck until you draw one of that snail's two colors, shown on a sign under its
  square (each snail has a different pair; between them they use every color once). A stuck player still
  draws each turn: another color or a picture card gets a ✕ and the turn passes (except that with
  **No going back** on, a picture behind you is thrown away and you draw again, as usual); one of the two colors frees
  you and you move as that card says. While you're stuck, your turn shows the two colors you need, and so
  does the empty card space
- **No going back** (home screen, on by default): a picture card that points behind you is thrown away and you draw again
- The computer draws and moves by itself, with short pauses so it can be followed
- Each turn starts with a big picture of whose animal it is; the strip at the top shows everyone (tap one to
  scroll to it), with 🤖 for the computer and 🐌 for anyone stuck on a snail
- The winner gets a celebration screen (confetti, crown, dancing animal, "Winner!"), with Play Again (same players) and Home
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the board
  with a "Resume game?" prompt (Resume or New Game); a finished game is not kept, so the app opens
  on the home screen
- The animals, pictures and decorations are the phone's emoji

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (board drawing, turns, tapping and dragging, celebration) |
| `engine.js` | Rules and board layout: the path, bridges, snails, cards, turns, checking saved games |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.py` | Regenerates the icons (`python3 colorland/tools/make_icons.py`) |
| `tools/test_engine.js` | Rules tests, plus 2000 simulated games (`node colorland/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node colorland/tools/test_app.js`) |

## Four Fall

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
| `tools/make_icons.py` | Regenerates the icons (`python3 fourfall/tools/make_icons.py`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node fourfall/tools/test_app.js`) |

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

## Melting Snowman

Note: This game was created by AI.

- A word-guessing game: guess the hidden word one letter at a time before the snowman melts.
  7 wrong guesses and it's gone
- 1 player: the computer picks a word. Choose which difficulties (Easy / Medium / Hard; Easy to start) and which
  categories (all to start) to use: tap each one on or off, or use Select All / Deselect All for the categories.
  At least one of each is needed to play:
  Animals, Food & Drink, Around the House, Nature, Sports & Games, Jobs, School, Things That Go, Clothing,
  Spring, Summer, Fall, Winter, Music (664 words and short phrases). Easy words are everyday words with
  common letters; Hard ones are short or use rare letters (J, Q, X, Z...). The word's category and difficulty are
  shown while you play. A word isn't repeated until every word for those difficulties and categories has been played
- 2 players: one player types a secret word or short phrase and an optional hint, then hands the phone over.
  The word needs at least 2 letters, up to 30 characters in all and 16 letters in any one word, using only
  letters, spaces, hyphens and apostrophes (these limits are shown on the screen). It's hidden as it's typed,
  with a Show button
- Tap the letters on the on-screen keyboard (a computer keyboard works too): right letters turn green and
  fill in every place they appear, wrong ones are greyed and crossed out. Spaces, hyphens and apostrophes
  are shown from the start
- Each wrong guess melts the snowman more: the sun comes up, the sky warms, it shrinks, sags and drips into a
  growing puddle, the snow on the trees melts and grass shows through. Its things fall off one by one: an arm
  (2nd wrong guess), the hat (3rd), the other arm (4th), the carrot nose (5th), the scarf (6th), and on the 7th
  it's only a puddle with its coal eyes, mouth and buttons. Its smile turns to a frown as it melts.
  The row of 7 snowflakes under the word counts the wrong guesses left: each wrong guess melts one into a
  flat little puddle, from the left
- Win: the sun goes down, it snows, and the snowman hops and waves whatever arms it still has.
  Lose: the missing letters are shown in red
- 1-player stats on the home screen: today's wins out of games played (starts over each day), and the current
  and best winning streaks. Quitting a game after at least one guess counts as a loss (also choosing New Game
  when asked to resume one); quitting before any guess doesn't count
- Quit Game asks for confirmation mid-game
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows the game
  with a "Resume game?" prompt (Resume or New Game); a finished game, or one with no guesses yet, is not
  kept, so the app opens on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (screens, keyboard, animation, stats) |
| `engine.js` | Rules: checking typed-in words, guesses, winning and losing, picking words |
| `words.js` | The built-in words, by category and level |
| `snowman.js` | Draws the snowman scene for any amount of melting, as shapes the app turns into SVG |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.js` | Regenerates the icons from the game's own drawing (`node meltingsnowman/tools/make_icons.js`) |
| `tools/preview.js` | Renders every melting stage (and a win) to PNG files to check by eye (`node meltingsnowman/tools/preview.js OUTDIR`) |
| `tools/raster.js` | The small rasterizer the two tools above use (no browser needed) |
| `tools/test_engine.js` | Rules, word-list and drawing tests (`node meltingsnowman/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node meltingsnowman/tools/test_app.js`) |

## Sea Battle

Note: This game was created by AI.

- Find and sink the other fleet on a 10 x 10 sea. 2 players passing the game, or 1 player vs the computer
  (Easy / Medium / Hard, kept for next time). Who goes first is picked at random every game
- The look: a sea at night, the big boards labeled A-J down the side and 1-10 along the top, and ships
  drawn from above, each kind with its own deck (the fleet icons use the same shapes)
- Each fleet is a Carrier (5 squares), Cruiser (4), Destroyer (3), Submarine (3) and Patrol Boat (2). Ships
  may touch, but not overlap
- Placing ships: they start in random spots. Drag a ship to move it (it can't be dropped on another ship;
  it goes back), tap it to turn it about the tapped square (or about its end if there's no room; it wiggles
  if it can't turn at all). Shuffle places them all at random again; Ready starts
- One shot per turn. Press a square on the big board and lift to fire; while the finger is down its row and
  column light up and it can slide to another square (off the board cancels). A miss throws up a white splash
  and ripples, leaving foam; a hit flashes and keeps burning; the last shot in each sea has a yellow ring. A
  hit doesn't say which ship; sinking one names it ("You sank its Cruiser!") and shows it. A row of ship icons above the board and under your map shows which
  ships each side still has
- Below the big board: a small map of your own fleet with the other side's shots, and what happened last
  ("The computer hit your Cruiser.")
- vs the computer: it fires about a second after you. Easy fires at random and half the time follows up
  a hit; Medium searches in a checkerboard pattern and chases down every ship it hits; Hard fires at the
  square most likely to hold a ship, given every hit, miss and sunk ship. None of them peek. Sinking a whole
  random fleet takes them about 66, 52 and 45 shots on average (random firing: about 96)
- 2 players: after firing, the result shows and the turn ends only when you tap Done. A handoff screen
  ("Player 2's turn", Ready) then hides both boards while the game changes hands; placing ships uses it too
- At the end, a second after the last shot (so the sinking can be seen), a dialog shows both fleets side by
  side at the same size (you or Player 1 on the left), every ship revealed, each labeled with its player and
  their shots, hits (with accuracy) and ships left. The winner's column has a gold frame and a medal
  with a star, and confetti falls when a person wins. Play Again (place ships again) or Home. The game screen
  behind it shows only who won. No undo, no scores or stats
- Quit Game asks for confirmation once a shot has been fired
- A game in progress is saved automatically (not while placing ships). If the app is closed mid-game,
  reopening it shows a "Resume game?" prompt (Resume or New Game); with 2 players the boards stay behind the
  handoff screen for whoever's turn it is. A finished game, or one with no shots yet, is not kept

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (screens, placing ships, aiming, handing over) |
| `engine.js` | Rules and computer opponent: fleets, placing, shots, sinking, the three levels |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.js` | Regenerates the icons (`node seabattle/tools/make_icons.js`) |
| `tools/match.js` | Shots each level needs, and the levels against each other (`node seabattle/tools/match.js`) |
| `tools/test_engine.js` | Rules and computer tests (`node seabattle/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node seabattle/tools/test_app.js`) |

## Snake

Note: This game was created by AI.

- 1 player: steer a snake around a 15-wide, 16-tall board, eating apples to grow one square longer each. The
  game ends when the snake runs into a wall or itself; filling the whole board (length 240) wins
- The board sits at the top, just under the score bar, leaving at least 170 px below it free for the
  thumb, so a finger swiping there doesn't cover the board
- Controls: swipe anywhere below the score bar to turn the snake that way (18 px of finger movement makes a
  swipe). A swipe starts over from where the finger is, so one drag can make several turns (up, then left)
  without lifting. Up to 2 turns wait for the next moves, so a quick double swipe makes a U-turn. Turning
  straight back is ignored. A computer keyboard works too: arrow keys or WASD, P or Escape to pause
- A new game waits for the first swipe ("Swipe to start"). After a pause, Resume carries straight on the
  way the snake was going
- Options on the home screen (kept for next time):
  - Speed: Slow (a move every 300 ms), Normal (125 ms) or Fast (50 ms). The speed doesn't change during a game
  - Snake color: red, orange, yellow, green (the default), teal, blue, purple or pink. Each choice shows a
    little snake drawn just like the one in the game. A red snake gets golden apples instead of red ones
- Score is the snake's length (it starts at 3). Each speed has its own top-10 high scores, shown on the home
  screen for the chosen speed, each with a little snake (drawn as in the game) in that game's color; a full board is marked
  "Full board!". A game where the snake never ate, or a quit game, doesn't count
- Looks: the board is a soft checkerboard inside a solid wall (square inside corners, so there's plainly no
  wrap-around and the corner squares are part of the board); the snake is one joined body with a round head
  whose eyes look the way it's going; the apple (two shoulders, a stem and a leaf) pulses gently. A crash flashes the snake (with X eyes) before Game Over; a full
  board shines before "You Win!"
- Pause button. Leaving the app pauses too. Quit Game (on the pause panel) asks for confirmation only once
  an apple has been eaten
- A game in progress is saved automatically. If the app is closed mid-game, reopening it shows a
  "Resume game?" prompt (Resume carries straight on, or New Game); a finished game, or one where the snake never moved, is not
  kept, so the app opens on the home screen

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (drawing, swipes, options, pause, high scores) |
| `engine.js` | Rules: moving, turning, eating, growing, crashing, winning |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.js` | Regenerates the icons (`node snake/tools/make_icons.js`) |
| `tools/test_engine.js` | Rules tests (`node snake/tools/test_engine.js`) |
| `tools/test_app.js` | Game-flow test with a simulated page (`node snake/tools/test_app.js`) |

## Sugar Shift

Note: This game was created by AI, with a lot of human prompting and design discussion.

- 1 player match-3: swap two side-by-side sweets to line up 3 or more of a kind. Swipe a sweet toward its
  neighbor, or tap one and then the neighbor. A swap that makes no match slides back and costs nothing
- Seven sweets, drawn in matte 3D: star cookie, donut, peppermint, gumdrop, cupcake, cotton candy and gummy
  bear. Each Score Rush game uses a random set of them: 4, 5 or 6 by difficulty
- Specials are see-through hard candies with their sweet inside, so they still match as that sweet:
  - 4 in a row: a Zip Drop that fires along the way the match ran (lime for a row, teal for a column)
  - an L or T: a Flame Drop (clears the 3 x 3 around it)
  - 5 in a row: a sugar crystal (no sweet of its own)
  - A special appears where the moved sweet ends up, else at the match's left-middle or lower-middle spot.
    If that spot holds a special (a Zip Drop moved into a 4, say), it goes off and the new one appears there
    once it's gone.
    Specials caught in a blast go off too; a crystal set off by a blast clears the sweet there's most of
- Swapping two specials makes a combo, centered where the moved one lands: Zip + Zip fires a row and a
  column; Zip + Flame fires 3 rows and 3 columns; Flame + Flame clears the 5 x 5 around it outright (sugar dust
  too). The crystal swapped with: a sweet clears every one of that sweet; a Zip Drop or Flame Drop turns every one of
  that sweet into that special and sets them all off; another crystal clears the whole board
- Scoring: 60 / 120 / 200 for a match of 3 / 4 / 5 or more, 20 for each sweet a special clears, 50 for each
  layer of sugar dust (Score Rush with dust). Each wave of a chain reaction scores more: wave n scores n times
- New sweets fall in from the top. If no move is left, the board shuffles
- **Score Rush**: the most points in 20, 30 or 40 moves, at Easy, Medium or Hard (4, 5 or 6 kinds of sweets;
  fewer kinds means more chain reactions and bigger scores). Optional gimmicks: **Shaped Boards** (one of six board
  shapes with holes; sweets fall straight through holes and no match crosses one) and **Sugar Dust** (patches
  of powdered sugar, 1 or 2 layers, under the sweets; each hit on a spot clears a layer for bonus points). Each
  setup (difficulty x moves x gimmicks) keeps its own top-10 high scores. Scores from before difficulties
  (always 6 kinds) count as Hard
- Each mode has its color and sweet on the home screen, used through its pages: the Trail pink (cotton
  candy), Fresh Batch lavender (star cookie; gray, with its cookie faded, until World 1 is beaten, and a tap
  then says how to open it for 3.6 s), Score Rush sky blue (Sugar Crystal), Clear-out
  teal (peppermint), Beta slate gray (cupcake). The Beta button shows only while there are Beta levels. The
  buttons below the Trail are all the same height; when they don't all fit on the screen (like the iPhone 7
  with Beta showing), they get a little shorter and closer together
- After 8 seconds without a move, a possible move gently pulses for 16 seconds, then nothing for 8 seconds,
  then another, showing each possible move once (in a random order) before repeating. A level's opening hint
  (the move it teaches) stays until the first move. Tapping off the board drops a selected sweet
- The **?** button while playing shows the specials: how to make each, what it does, and every combo
- **Clear-out**: an 8 x 8 board with no refills and no move limit: cleared spots stay empty (sweets above
  still fall), and the game ends when no move is left. The fewer sweets left the better; a tie goes to fewer
  moves. No points are shown. 1 to 3 stars, measured against random play, which is about how a casual first
  try goes (100 games of random moves, worked out when the board opens): the targets are set so a first try
  earns 1 / 2 / 3 stars about 85% / 60% / 30% of the time on Easy, 75% / 50% / 20% on Medium and 65% / 40% / 10%
  on Hard. The top bar's Goal box shows a pile of sweets and how many more to clear for the next star
  (FOR ★★), with a pill of the stars earned so far under it, and a ✓ after the third. Its picture is a pile
  of a big Crystal, a star cookie and a cupcake, since Crystals must be cleared too.
  Each star earned shows a note under the board ("★★ 27 or fewer left", checked off in green), except on
  the move that ends the game. Clearing every sweet is an **All clear**:
  3 stars plus its own highlight (a rainbow dialog, and a shimmering rainbow tile with a ✦ on the monthly
  boards). Three kinds of boards:
  - **Daily**: the same board for everyone each day, proven clearable to 0 by a solver (a two-year cycle
    of 730 days in `dailies.js`). **Random**: a new board each time (not always clearable). Both come in Easy,
    Medium and Hard (4, 5 or 6 kinds of sweets), and keep today's best for each (the tiles stay the same height
    whichever difficulty is shown)
  - **Monthly boards**: 30 boards a month (10 Easy, 10 Medium, 10 Hard, each group easiest first), every one
    proven clearable to 0 by a solver. Each board keeps your best and its stars until the month ends; the
    header counts stars and all clears (✦). The boards run on a two-year cycle (24 sets), so a month's set returns two years later, fresh
- **Levels**: each level has goals to meet within a number of moves: reach a score, collect some of a sweet,
  clear all the sugar dust, or make or set off some specials. A level ends as soon as its goals are met (a score
  level plays all its moves, and any other goal it has must be met too); each move left becomes 300 bonus points. 1 to 3 stars: by points for score levels,
  otherwise by moves left. Each level always starts the same, and each column refills the same way every
  time. Levels come in stages of 5; the 5th is a challenge (a gold star; on the Trail map, with a
  CHALLENGE sash below it). A stage's first level shows a hint
  card once, and a level that teaches a move starts with that move glowing
  - **Sweet Tooth Beta**: the levels not yet on the Trail, all open, to try out while they're tuned (only the
    levels scroll; the note and legend above them stay). Each stage's name heads a row of its levels, the
    size of the Trail's stops, with the star pills lined up. Options at the bottom of its page can reset its stars
    (and show its tip cards again). The Trail and Beta each keep their own record of tip cards seen. A Beta
    level's stars (and a Beta game in progress) are dropped whenever the level changes in any way (each is
    saved with the level's fingerprint), and when it moves to the Trail. All 50 of World 1's levels are on
    the Trail now (v0.3.0), so Beta and its home button are hidden until the next levels come
  - **Fresh Batch** (opens once the last level of World 1 is beaten on Sweet Tooth Trail; until then its
    button says so, and the next time the home page shows after that, a one-time dialog says Fresh Batch is
    open, with a button to go there): a new level every day.
    Levels come in batches of 6 (5 regular levels and a challenge). A new batch comes every 6 days, and its
    levels open one a day (days change at local midnight); two batches are out at a time, and when a new one
    comes, the older one leaves. A **Baker's Dozen Challenge** (an extra-hard 13th level) comes every 12 days
    and is open the whole time. A level's stars (and a game in progress) last while it's out. The levels
    repeat on a two-year cycle (122 batches and 61 Baker's Dozen Challenges in `fresh.js`, from the day the
    mode shipped), but each time around starts with no stars
    - The page: the note and the star total (★ x / 39); a card with when the next level, batch and Baker's
      Dozen Challenge come ("in 8 h", "in 2 days"); then the two batches in order, each headed with the dates
      it's out ("Batch 1 · Dec 10 – Dec 21"), its 6 levels spread across the width; levels not out yet are
      grayed out. Numbering goes by place, not for good: the older batch is always Batch 1 (levels 1-6) and
      the newer Batch 2 (levels 7-12), so when a new batch comes, Batch 2's levels become Batch 1's, keeping
      their stars. A level's intro says "Fresh Batch" and its batch's dates
    - The Baker's Dozen Challenge comes last, centered under its name and dates: a star numbered 13, a third
      of the screen wide, drawn as a sugar crystal (rainbow facets around a center pentagon) with a rainbow
      edge, pale until beaten. With 3 stars it shines like a Clear-out all clear: rainbow stars in its pill,
      a soft rainbow glow that breathes, sparkles that twinkle around it, and a streak of light that sweeps
      across it now and then; the win shows "Perfect clear!" in Clear-out's all-clear dialog
    - The levels are made at random and tuned by `tools/make_fresh.js`, with the player bot at 30% skill
      (a player who has finished World 1), so they're harder than World 1. Each batch's regular levels
      cover every goal type (score, collect, make specials, clear dust), and at least one has two goals; a
      challenge has 1 to 3 goals, a Baker's Dozen Challenge 3 or 4. First-try chances of 1 / 2 / 3 stars: one easier
      regular level per batch (75% / 50% / 30%), three standard (65% / 40% / 20%) and one harder (55% /
      30% / 15%), in a random order so no day is always the hard one; 40% / 20% / 5% for the challenge and
      30% / 12% / 3% for the Baker's Dozen Challenge. 4 to 6 kinds of sweets (a Baker's Dozen Challenge 5 or
      6, about half each); at least 3 full
      boards and 1 shaped one per batch; sugar dust in pieces that look placed (a corner block, a band, a
      frame, a patch...), not always even. No tip cards
  - **Sweet Tooth Trail**: levels in order on a map (World 1 is The Bakery), each opening when the one before
    is beaten. A piped-icing path runs through the center of every level, from level 1 to the last one.
    Past either end of the map (pulling it down or up), the wood's grain carries on in straight lines, so no
    seam shows. Completed, skipped and current levels have a white edge all the way around, drawn over
    their 3D edge, as the challenge stars do; a playable level dips when pressed. The current level gently
    grows and glows (a pink halo for a circle, a gold one in a star's shape for a challenge)
    - A world is 10 stages, and its last level is the world's finale (level 50 in World 1). The last stage
      climbs straight up the middle of the map, spaced out a little more, to the finale: a bigger gold star
      with a pink FINALE sash above it. Its intro shows a pink FINALE tag and "World 1 Finale". Winning it shows "World 1 complete!" under the same tag, in pink, with a pink ring around the dialog; with 3 stars the ring glows gold and pink and the title twinkles (the rainbow stays for an all clear). It's tuned
      like any other challenge. When the finale is the map's last level, the map leaves more room at its top
      so the world sign doesn't cover the sash
    - The map opens where it was left (kept across closing the app, measured from the map's bottom); the
      first time, the current level is in the middle. After playing a level (or choosing Next after a win), it
      comes back with that level in the middle, so a run of levels doesn't leave the map behind. While the current level isn't all on screen, a copy of
      it (its star if a challenge) sits at the bottom right with an arrow toward it; tapping it scrolls there.
    - The world sign (World 1 · The Bakery, with its stars) is lifted above the map with the Back button's
      shadow. Tapping it lists the world's levels in rows by stage, as on the map; tapping a playable one
      scrolls the map to it (the current level holds still there: the list is for seeing where each level
      stands). A two-way switch at the top, **All levels | Under ★★★**, can narrow the list to playable levels short of 3 stars
      (skipped ones and the current level included). The dialog keeps the same height either way, so the switch
      and Close don't move.
    - Levels move here from Beta once tested (the `trail` list in `tools/levels_design.js`); the
      Trail keeps its own stars, so they're beaten again. Levels 1-30 moved here in v0.2.0, and the Trail
      started over then; levels 31-50 joined in v0.3.0 without a reset (stars, tries, a level in progress, tip cards seen and the map's place;
      `TRAIL_EPOCH` in `app.js`). Trail levels are frozen: the tuner never retunes them. To preview the map
      with every level, open the game with `?trail=all`
    - After 10 losses on a level (15 on a challenge), the game offers once to skip ahead to the next level;
      after that, a Skip Level button stays on the level's intro and its loss screen. A skipped level opens
      the next one, shows on the map with a » and no stars, and can be beaten anytime for its stars. Not
      offered on the last level out, on levels already beaten, or in Beta.
  - World 1's 50 levels, in ten stages: First Bites, Zip Drops, Flame Drops & Crystals, Shaped Boards, Sugar
    Dust, Mix 1 (levels 1-30), then Big Combos, Sugar Sweep (specials aimed at thick dust, with
    its own tip card), Tricky Shapes, Bakery Finale (levels 31-50), all on the Trail. World 1 adds no new obstacles
    after Sugar Dust; later worlds bring new ones a few at a time, each followed by a stage to practice it.
    World 1 uses 4 kinds of sweets, except levels 30 and 50 (5). Moves, goal counts and star
    targets are set by a bot that plays like a casual person on a first try (it judges moves only by what's on
    the board, picks the best-looking one 15% of the time, and sets off a Sugar Crystal half the time it has
    one). It plays each level a few hundred times, and
    the targets are set so a first try earns 1 / 2 / 3 stars about 95% / 80% / 60% of the time on a stage's
    first level, 70% / 50% / 30% on the others, and 40% / 20% / 5% on a challenge (level 15, which played
    harder than the bot found it, aims for 60% / 35% / 10%)
  - Goals: score points, collect sweets, clear the sugar dust, make specials, or set off specials (in a combo
    too). Levels lean into their stage's special: in the Zip Drops and Flame Drops & Crystals stages, every
    level after the teaching ones starts with 2 or 3 of them on the board (spots picked from the level's seed,
    away from the edges and each other), and a few later levels start with one or two. On those stages' score
    levels, what those specials clear scores double, as the intro and the goals box say (on Mix 1's score
    level, every special does). Combos are taught where they first come up: two Zip Drops on level 9, a Zip
    Drop and a Flame Drop on level 14, two Flame Drops on level 31, a Crystal and a Zip Drop on level 32
    (its card also tells of two Crystals, set up on level 34), each with its own card and the swap shown at
    the start
  - A score level can have one more goal: level 22 must clear all the sugar dust to win, and its stars
    still go by points
  - A win with fewer than 3 stars offers Replay Level under Next Level (even if an earlier play got 3)
  - On a score level, the Goal box shows the score for the next star once the first is earned (FOR ★★),
    and turns green with a ✓ after the third. On a level whose stars go by moves left, its label shows when
    the rating drops and to what ("★★ in 3 moves": 3 stars now, 2 once 3 more moves are used without
    finishing), and reads GOAL once only the last star is left. Once won, it stops where it ended ("★★ in 0
    moves" for 3 stars with no move to spare). When one move is left to keep a star, a light
    pink note under the board says so ("Last move for ★★★"; not on a move where another star is lost)
  - The Goal box is sized once, as the level starts, for the widest its goals and label can get (the starting
    counts; a ✓ and the 3-star target for a score goal), so nothing in the top bar changes size in play. With
    many goals (level 48), Moves and Score keep room for 2 and 5 digits and the goals are drawn a little
    smaller if they still don't fit
  - While playing, a pill of stars hangs under the Goal box: on a score level the stars earned so far, otherwise
    the stars still in reach. When one is earned or slips out of reach, the pill pops or shakes, and a note
    under the board shows that star's line as the Goals box words it ("★★ 10,400 points", "★★★ Within 13
    moves"), checked off in green or crossed out in red. Levels keep room under the board for it, so it never
    covers the board. A star is earned as soon as the score shown reaches it; one slips out of reach only
    once the move has fully played out (chain reactions and refills included). A newer note replaces one
    still showing, and no note shows on the move that ends the level. The Goals box keeps up while it's
    open, even during a chain reaction
  - A level can start with a sweet in a fixed spot: level 16 has a peppermint on its middle island, which only
    a special's blast can reach
- **Score Rush** shows a note under the board each time this game's score passes one on the top 10 for
  that setup: the two rows, styled as in the high scores with this game's highlighted, trade places and
  take their new ranks. Passing several at once shows only the highest, with this game's row jumping from
  its old place
- A game in progress is saved after every move, one each for Score Rush, Clear-out, the Trail, Fresh Batch and Beta.
  A game with no move made yet isn't kept. Resume is offered on that mode's screen (or the level's intro);
  starting another game asks first. In a game, Back (bottom left) leaves at once if no move has been made;
  otherwise it offers Continue Later (back to the mode's page, with the game kept to resume), End Game, or
  Keep Playing. End Game asks once more, saying where the game stands ("Your score is 12,360.", "You have
  25 sweets left.", "The level's goals aren't met yet.", or on level 22 "Your score is 25,000, but some
  sugar dust is left."), then ends it there and shows its end box ("Game ended"). Score Rush's score goes
  on the high scores and Clear-out's sweets left count toward bests and stars; a level counts as won only if
  every goal is met (no bonus for moves left), otherwise it's a loss, though not one that counts toward
  the Trail's offer to skip a level
- Each mode's page has its Back pinned at the bottom left, where it is in a game, so it's there however far
  the page scrolls; each page's scrolling ends with room for it. Its header holds just the title, centered
- Tapping the middle box of the top bar shows more: a level's goals with how many are still needed and
  what each star takes (points, or the moves it must be done within and how many of those are left), a Clear-out board's star targets with how many more sweets to clear for each, or Score Rush's top 10 for that
  setup with this game's score placed among them
- A game in progress shows on its mode's page as a card in the mode's color, with a gently pulsing Resume

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app (screens, board drawing and animation, swipes, saving, high scores) |
| `engine.js` | Rules: matching, specials, combos, chain reactions, falling, refills, shuffles, scoring, shapes, dust, and a simple bot |
| `art.js` | Drawing: the sweets and special candies, sugar dust, and the bakery scenery |
| `boards.js` | Clear-out's monthly boards (made by `tools/make_boards.js`) |
| `dailies.js` | Clear-out's Daily boards: 730 days x 3 difficulties, each proven clearable (made by `tools/make_boards.js daily`) |
| `levels.js` | The levels and which are on the Trail (made by `tools/tune_levels.js`; edit `tools/levels_design.js`) |
| `fresh.js` | Fresh Batch's levels: 122 batches and 61 Baker's Dozen Challenges (made by `tools/make_fresh.js`) |
| `sw.js` | Service worker: caches the game so it works offline |
| `manifest.webmanifest`, `icons/` | Home-screen app metadata and icons |
| `tools/make_icons.js` | Regenerates the icons (a sugar crystal with a cupcake and a star cookie) with the game's own drawing, using Playwright (`node sugarshift/tools/make_icons.js`) |
| `tools/test_engine.js` | Rules tests, plus 90 bot games (`node sugarshift/tools/test_engine.js`) |
| `tools/solver.js` | Clear-out solver: searches for a way to clear a board to 0 |
| `tools/make_boards.js` | Picks the 720 monthly boards with the solver, about 12 minutes on many cores (`node sugarshift/tools/make_boards.js`); with `daily`, the 2,190 Daily boards (about 30 minutes); with `fix`, after a rule change, new solutions for the boards it broke (same boards), and new boards only where one can't be cleared anymore (a couple of minutes) |
| `tools/boards-solutions.json`, `tools/dailies-solutions.json` | A clearing path for each monthly and Daily board (not part of the app) |
| `tools/levels_design.js` | The levels as designed: sweets, goals, board shapes, dust, moves; and which are on the Trail |
| `tools/player.js` | The player bot: plays like a casual person on a first try (used by the tools below) |
| `tools/tune_levels.js` | Plays each level with the player bot to set its moves, goals and stars, and writes `levels.js` (`node sugarshift/tools/tune_levels.js`, under a minute) |
| `tools/tune_core.js` | The tuner itself, shared by `tune_levels.js` and `make_fresh.js` |
| `tools/make_fresh.js` | Makes Fresh Batch's levels at random within its rules, tunes them, and writes `fresh.js` (`node sugarshift/tools/make_fresh.js`, about 45 minutes on many cores; a run that stops partway picks up where it left off; with `dozens`, it remakes some Baker's Dozen Challenges with 6 kinds of sweets and keeps the rest, about 10 minutes) |
| `tools/test_fresh.js` | Fresh Batch checks: each batch follows the rules, and every level is well formed and winnable (`node sugarshift/tools/test_fresh.js`) |
| `tools/crucial.js` | How forgiving each level is: finds positions with a must-make move (`node sugarshift/tools/crucial.js`, a few minutes) |
| `tools/test_levels.js` | Level checks, including that the bot can win each one (`node sugarshift/tools/test_levels.js`) |
| `tools/test_boards.js` | Replays each monthly and Daily board's path to prove it still clears (`node sugarshift/tools/test_boards.js`) |
| `tools/prototype/` | The design-review sheets (sweets, specials, dust, screen mockups) |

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
2. In its `sw.js`, use a unique cache prefix (Blockfall uses `bf-`, Four Fall uses `ff-`, Chess `ch-`, Tic-Tac-Toe `ttt-`, Checkers `ck-`, Mancala `mc-`, Color by Number `cbn-`, Color Land `cl-`, Melting Snowman `ms-`, Codebreaker `cb-`, Snake `sn-`) and delete only caches with that prefix.
3. Prefix its `localStorage` keys (Blockfall uses `bf.`, Four Fall uses `ff.`, Chess `ch.`, Tic-Tac-Toe `ttt.`, Checkers `ck.`, Mancala `mc.`, Color by Number `cbn.`, Color Land `cl.`, Melting Snowman `ms.`, Codebreaker `cb.`, Snake `sn.`).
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
