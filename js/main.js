// Main entry point
import { Game } from './game.js';
import { InputHandler } from './input.js';
import { SoundManager } from './sound.js';
import { UI } from './ui.js';
import { finalizeAsset } from './asset-utils.js';

const INTERNAL_WIDTH = 1920;
const INTERNAL_HEIGHT = 1080;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

ctx.imageSmoothingEnabled = true;

const input = new InputHandler(canvas);
const sound = new SoundManager();
const ui = new UI(canvas, ctx);
const game = new Game(canvas, ctx, input, sound, ui);

const ASSET_MANIFEST = {
    playerShip: { src: 'Assets/player_ship.png', trim: true },
    playerFlame: { src: 'Assets/player_engine_flame.png', trim: true },
    playerBullet: { src: 'Assets/player_bullet.png', trim: true },
    enemyBullet: { src: 'Assets/enemy_bullet.png', trim: true },
    enemyBasic: { src: 'Assets/enemy_basic_interceptor.png', trim: true },
    enemyZigzag: { src: 'Assets/enemy_zigzag_raider.png', trim: true },
    enemyShooter: { src: 'Assets/enemy_shooter_frigate.png', trim: true },
    enemyFast: { src: 'Assets/enemy_fast_dart.png', trim: true },
    enemyTank: { src: 'Assets/enemy_tank_gunship.png', trim: true },
    bossDreadnought: { src: 'Assets/boss_dreadnought.png', trim: true },
    explosionFlash: { src: 'Assets/explosion_flash.png', trim: true },
    hitSpark: { src: 'Assets/hit_spark.png', trim: true },
    muzzleFlash: { src: 'Assets/muzzle_flash.png', trim: true },
    powerupRepair: { src: 'Assets/powerup_repair.png', trim: true },
    powerupRapidfire: { src: 'Assets/powerup_rapidfire.png', trim: true },
    powerupSpreadshot: { src: 'Assets/powerup_spreadshot.png', trim: true },
    backgroundLandscape: { src: 'Assets/space_background_landscape.webp', trim: false },
    debrisLayer: { src: 'Assets/debris_layer.png', trim: false }
};

function getFullCrop(image) {
    const width = image.naturalWidth || image.width || 1;
    const height = image.naturalHeight || image.height || 1;
    return {
        x: 0,
        y: 0,
        width,
        height
    };
}

function trimTransparentImage(image, alphaThreshold = 16) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return getFullCrop(image);
    }

    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) {
        return getFullCrop(image);
    }

    const trimCanvas = document.createElement('canvas');
    trimCanvas.width = width;
    trimCanvas.height = height;

    const trimContext = trimCanvas.getContext?.('2d', { willReadFrequently: true });
    if (!trimContext || typeof trimContext.getImageData !== 'function') {
        return getFullCrop(image);
    }

    trimContext.drawImage(image, 0, 0);
    const pixels = trimContext.getImageData(0, 0, width, height).data;

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const alpha = pixels[(y * width + x) * 4 + 3];
            if (alpha <= alphaThreshold) {
                continue;
            }

            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        }
    }

    if (maxX < 0 || maxY < 0) {
        return getFullCrop(image);
    }

    return {
        x: minX,
        y: minY,
        width: maxX - minX + 1,
        height: maxY - minY + 1
    };
}

function loadImageAsset(key, config) {
    return new Promise((resolve) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => resolve([
            key,
            finalizeAsset(image, config.trim ? trimTransparentImage(image) : getFullCrop(image))
        ]);
        image.onerror = () => {
            console.warn(`Failed to load asset: ${config.src}`);
            resolve([key, null]);
        };
        image.src = config.src;
    });
}

async function loadAssets() {
    const loadedAssets = await Promise.all(
        Object.entries(ASSET_MANIFEST).map(([key, config]) => loadImageAsset(key, config))
    );

    game.setAssets(
        Object.fromEntries(loadedAssets.filter(([, asset]) => asset))
    );
}

function isPhoneLayout() {
    const coarsePointer = typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)').matches
        : window.innerWidth <= 900;
    return coarsePointer && Math.min(window.innerWidth, window.innerHeight) < 900;
}

function resizeCanvas() {
    const viewport = window.visualViewport;
    const viewportWidth = Math.floor(viewport?.width || window.innerWidth);
    const viewportHeight = Math.floor(viewport?.height || window.innerHeight);
    const offsetLeft = Math.floor(viewport?.offsetLeft || 0);
    const offsetTop = Math.floor(viewport?.offsetTop || 0);
    const phoneLayout = isPhoneLayout();
    let logicalWidth;
    let logicalHeight;
    let renderScale = 1;
    let safeInsets;

    if (phoneLayout) {
        renderScale = Math.min(window.devicePixelRatio || 1, 2);
        logicalWidth = viewportWidth;
        logicalHeight = viewportHeight;
        canvas.style.width = `${viewportWidth}px`;
        canvas.style.height = `${viewportHeight}px`;
        canvas.style.left = `${offsetLeft}px`;
        canvas.style.top = `${offsetTop}px`;

        const portrait = logicalHeight >= logicalWidth;
        safeInsets = {
            top: Math.round(Math.max(portrait ? 26 : 18, logicalHeight * (portrait ? 0.045 : 0.03))),
            right: Math.round(Math.max(14, logicalWidth * 0.035)),
            bottom: Math.round(Math.max(portrait ? 150 : 88, logicalHeight * (portrait ? 0.22 : 0.18))),
            left: Math.round(Math.max(14, logicalWidth * 0.035))
        };
    } else {
        logicalWidth = INTERNAL_WIDTH;
        logicalHeight = INTERNAL_HEIGHT;

        const scale = Math.min(viewportWidth / INTERNAL_WIDTH, viewportHeight / INTERNAL_HEIGHT);
        const displayWidth = Math.floor(INTERNAL_WIDTH * scale);
        const displayHeight = Math.floor(INTERNAL_HEIGHT * scale);

        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;
        canvas.style.left = `${Math.floor((viewportWidth - displayWidth) / 2)}px`;
        canvas.style.top = `${Math.floor((viewportHeight - displayHeight) / 2)}px`;

        safeInsets = {
            top: 22,
            right: 24,
            bottom: 24,
            left: 24
        };
    }

    canvas.logicalWidth = logicalWidth;
    canvas.logicalHeight = logicalHeight;
    canvas.renderScale = renderScale;
    canvas.layoutMode = phoneLayout ? 'phone' : 'desktop';
    canvas.safeInsets = safeInsets;
    canvas.isPortrait = logicalHeight > logicalWidth;
    canvas.width = Math.max(1, Math.floor(logicalWidth * renderScale));
    canvas.height = Math.max(1, Math.floor(logicalHeight * renderScale));
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    ctx.imageSmoothingEnabled = true;

    game.resize();
}

resizeCanvas();

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => {
    setTimeout(resizeCanvas, 120);
});
window.visualViewport?.addEventListener('resize', resizeCanvas);
window.visualViewport?.addEventListener('scroll', resizeCanvas);

canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

game.start();
loadAssets();

console.log('Space Impact Reforged');
console.log('Controls:');
console.log('  Arrow Keys / WASD - Move');
console.log('  Space - Start / Fire');
console.log('  Enter / Tap - Confirm');
console.log('  1 / 2 / 3 - Pick perk');
console.log('  ESC - Pause');
console.log('  M - Toggle Sound');
