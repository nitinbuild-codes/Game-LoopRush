# Loop Rush

A small browser territory game built with HTML, CSS, JavaScript and Canvas.

## Run the game

1. Install Node.js if it is not already installed.
2. Double-click `Start Game.cmd` in this folder.
3. Keep its black terminal window open. Copy the local address it prints into your browser (it starts at http://127.0.0.1:4173 and picks another nearby port if needed).
4. Choose a difficulty and match time, then launch a match.

You can also open PowerShell in this folder and run `node tools/serve.mjs`.

## Controls

- Mouse: move the pointer to steer in that direction.
- Keyboard: use WASD or arrow keys.
- Phone and tablet: touch and drag in the direction you want to move.
- Return to your colored land to complete a loop and claim the enclosed area.
- Close a loop around the Boom bomb to blast-claim nearby neutral land.
- Collect shields to block one hit from a rival.
- If an opponent cuts your exposed trail, you respawn and can keep playing.
- Capture bursts and the dotted land pattern make claimed territory easier to notice.
- The match HUD shows your active shield, best land, and rival knockouts from cutting their trails.
- Trail colors tint both your trail and captured land; a land color cosmetic overrides that tint.
- Rival colors are selected at match start to avoid clashing with your equipped trail, land, or pilot colors at every difficulty.

## Tests and upload builds

- Run `npm test` to check the game rules.
- Run `node tools/build.mjs` to create `dist/basic` and `dist/full`.
- Upload the files inside `dist/basic` directly to CrazyGames. Keep `index.html` at the upload root; the portal does not accept a ZIP archive.
- Upload the current landscape, portrait and square cover images from `assets/covers` in the portal's cover image fields.
- The Basic Launch build has CrazyGames integration disabled.
- The Full Launch build enables the CrazyGames SDK adapter. Complete the portal's current requirements before submitting it.
- Run `powershell -ExecutionPolicy Bypass -File tools/create-crazygames-covers.ps1` to regenerate the three dark teal cover images.

## Project map

- `src/sim.js` advances matches, players, collisions and scores.
- `src/grid.js` stores land ownership and trails.
- `src/capture.js` fills territory when a player closes a loop.
- `src/bots.js` chooses computer opponent routes.
- `src/pickups.js` handles shield pickups and the Boom bonus target.
- `src/input.js` handles mouse, keyboard and touch.
- `src/render.js` draws the arena on Canvas.
- `src/ui.js` manages menus, results and the cosmetic vault.
- `src/progress.js` saves coins, cosmetics and personal bests.
- `src/platform.js` initializes CrazyGames and requests transition ads.
