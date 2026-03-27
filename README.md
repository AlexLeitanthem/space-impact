# Space Impact - Game Boy Edition

A retro side-scrolling shooter inspired by Nokia's Space Impact, built with HTML5 Canvas, CSS, and vanilla JavaScript.

## Features

- Side-scrolling shooting gameplay with smooth vertical ship movement
- Multiple enemy types: basic, zigzag, shooter, fast, and tank
- Boss fights with rotating attack patterns
- Score, health, level progression, and local high score saving
- Retro green monochrome Game Boy look
- Keyboard and mobile touch controls
- Sound effects powered by the Web Audio API

## Controls

### Desktop

- Arrow Up / Arrow Down or W / S: Move
- Space: Fire
- Space or Enter: Start / restart
- Escape: Pause / resume
- M: Toggle sound

### Mobile

- Drag on the screen or use the joystick area: Move
- Hold the FIRE button: Shoot
- Tap the game screen: Start / restart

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
    |-- sound.js
    `-- ui.js
```

## Run

1. Open `index.html` in a modern browser.
2. If your browser blocks ES module loading from `file://`, use GitHub Pages or a small local static server instead.

## Deploy to GitHub Pages

1. Create a GitHub repository and push this folder to the default branch.
2. Open the repository on GitHub.
3. Go to `Settings -> Pages`.
4. Set the source to `Deploy from a branch`.
5. Select the default branch and the `/ (root)` folder.
6. Save, then wait for GitHub Pages to publish the site.

Your game will be available at:

`https://YOUR_USERNAME.github.io/YOUR_REPOSITORY_NAME/`

## Notes

- The game uses only static files, so it works well on GitHub Pages.
- High scores are stored with `localStorage` in the browser that you play on.
