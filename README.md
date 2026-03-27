# Space Impact - Game Boy Edition

A retro side-scrolling shooter inspired by Nokia's Space Impact, built with HTML5 Canvas, CSS, and vanilla JavaScript.

## Features

- Smooth vertical movement and hold-to-fire shooting
- Multiple enemy types plus boss encounters
- Arcade scoring with combo chains, survival points, and level-clear bonuses
- Perk draft system between levels with permanent run upgrades
- Retro green monochrome Game Boy look
- Keyboard, mouse, and mobile touch controls
- Sound effects powered by the Web Audio API
- Local high score saving with `localStorage`

## Controls

### Desktop

- Arrow Up / Arrow Down or W / S: Move
- Space: Fire
- Space or Enter: Start / restart / confirm perk
- 1 / 2 / 3: Pick a perk directly on the perk screen
- Escape: Pause / resume
- M: Toggle sound

### Mobile

- Drag on the game screen or use the joystick area: Move
- Hold the FIRE button: Shoot / confirm perk
- Tap the game screen: Start / restart
- Tap a perk card to select it

## Project Structure

```text
space-impact/
|-- index.html
|-- style.css
|-- README.md
`-- js/
    |-- main.js
    |-- game.js
    |-- player.js
    |-- enemy.js
    |-- bullets.js
    |-- collision.js
    |-- input.js
    |-- perks.js
    |-- sound.js
    `-- ui.js
```

## Run

1. Open `index.html` in a modern browser.
2. If your browser blocks ES module loading from `file://`, use a small local static server or GitHub Pages instead.

Example local server:

```powershell
python -m http.server 8000
```

Then open `http://127.0.0.1:8000/`.

## Deploy to GitHub Pages

1. Push this folder to your GitHub repository.
2. Open the repository on GitHub.
3. Go to `Settings -> Pages`.
4. Set the source to `Deploy from a branch`.
5. Select the default branch and the `/ (root)` folder.
6. Save and wait for GitHub Pages to publish.

Your game will be available at:

`https://YOUR_USERNAME.github.io/YOUR_REPOSITORY_NAME/`

## Notes

- The game is fully static and does not require any backend.
- Scores and run data are stored only in the browser during play.
