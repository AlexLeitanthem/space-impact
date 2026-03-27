// Main entry point
import { Game } from './game.js';
import { InputHandler } from './input.js';
import { SoundManager } from './sound.js';
import { UI } from './ui.js';

const GAME_WIDTH = 480;
const GAME_HEIGHT = 432;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

function resizeCanvas() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const mobileControls = document.getElementById('mobile-controls');
    const isMobile = windowWidth <= 768;
    const controlsHeight = isMobile ? mobileControls.offsetHeight || 150 : 0;

    const availableWidth = Math.max(240, windowWidth - 40);
    const availableHeight = Math.max(216, windowHeight - controlsHeight - 40);
    const scale = Math.min(availableWidth / GAME_WIDTH, availableHeight / GAME_HEIGHT, 2);

    canvas.style.width = `${GAME_WIDTH * scale}px`;
    canvas.style.height = `${GAME_HEIGHT * scale}px`;
}

resizeCanvas();

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => {
    setTimeout(resizeCanvas, 100);
});

canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

const input = new InputHandler(canvas);
const sound = new SoundManager();
const ui = new UI(canvas, ctx);
const game = new Game(canvas, ctx, input, sound, ui);

game.start();

console.log('Space Impact - Game Boy Edition');
console.log('Controls:');
console.log('  Arrow Keys / WASD - Move');
console.log('  Space - Start / Fire');
console.log('  Enter / Tap - Start');
console.log('  ESC - Pause');
console.log('  M - Toggle Sound');
