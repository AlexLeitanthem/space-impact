// Main game loop and state management
import { Player } from './player.js';
import { BulletManager } from './bullets.js';
import { EnemyManager } from './enemy.js';
import { CollisionManager } from './collision.js';
import { getPerkDefinition, listActivePerks, rollPerkOffers } from './perks.js';
import { getCoverSprite, getScaledSprite } from './asset-utils.js';

export class Game {
    constructor(canvas, ctx, input, sound, ui) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.input = input;
        this.sound = sound;
        this.ui = ui;
        this.assets = {};

        this.state = 'start';
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.level = 1;
        this.difficulty = 1;

        this.player = null;
        this.bullets = new BulletManager();
        this.enemies = new EnemyManager();
        this.collision = new CollisionManager();
        this.pendingBursts = [];
        this.pickups = [];

        this.scoreMultiplier = 1;
        this.comboWindow = 150;
        this.comboTimer = 0;
        this.comboCount = 0;
        this.comboStep = 0.15;
        this.bestCombo = 0;
        this.levelBestCombo = 0;
        this.survivalTickTimer = 60;
        this.survivalSeconds = 0;
        this.scorePopups = [];

        this.shotsFired = 0;
        this.shotsHit = 0;
        this.levelShotsFired = 0;
        this.levelShotsHit = 0;

        this.perkCounts = {};
        this.activePerks = [];
        this.perkOffers = [];
        this.selectedPerkIndex = 0;
        this.levelSummary = null;

        this.shakeTime = 0;
        this.shakeStrength = 0;
        this.flashAlpha = 0;
        this.flashColor = '#68e1ff';

        this.colors = {
            bgTop: '#08122d',
            bgBottom: '#02050d',
            starFar: 'rgba(126, 173, 255, 0.35)',
            starMid: 'rgba(179, 222, 255, 0.72)',
            starNear: '#ffffff',
            nebulaA: 'rgba(78, 121, 255, 0.16)',
            nebulaB: 'rgba(255, 95, 159, 0.14)',
            nebulaC: 'rgba(104, 225, 255, 0.1)',
            playerLight: '#ecfbff',
            playerMid: '#68e1ff',
            playerDark: '#2449ff',
            playerGlow: '#68e1ff',
            playerEdge: '#12385e',
            playerPanel: 'rgba(9, 18, 42, 0.9)',
            playerAccent: '#ffd166',
            engineHot: 'rgba(255, 154, 98, 0.95)',
            engineCool: 'rgba(104, 225, 255, 0.82)',
            playerCore: '#68e1ff',
            enemyMain: '#ffbed5',
            enemyDark: '#7b1f50',
            enemyAccent: '#ffd166',
            enemyGlow: 'rgba(255, 95, 159, 0.7)',
            enemyEdge: 'rgba(255, 255, 255, 0.38)',
            enemyCore: '#ff7aa2',
            enemyShotCore: '#fff07a',
            enemyShotGlow: '#ff8b2b',
            bossCore: '#ffe3f1',
            bossMid: '#ff5f9f',
            bossDark: '#5e143e',
            bossAccent: '#ffb06a',
            bossGlow: 'rgba(255, 95, 159, 0.75)',
            bossEdge: 'rgba(255,255,255,0.3)'
        };

        this.frameCount = 0;
        this.lastFrameTime = 0;
        this.accumulator = 0;
        this.fixedStep = 1000 / 60;
        this.background = this.generateBackground();
        this.backgroundLayers = {
            width: 0,
            height: 0,
            backdrop: null,
            debris: null
        };
        this.levelFlow = this.createLevelFlow();
    }

    setAssets(assets) {
        this.assets = assets || {};
        this.rebuildBackgroundLayers();
    }

    getViewportWidth() {
        return this.canvas.logicalWidth || this.canvas.width || window.innerWidth;
    }

    getViewportHeight() {
        return this.canvas.logicalHeight || this.canvas.height || window.innerHeight;
    }

    getSafeInsets() {
        return this.canvas.safeInsets || {
            top: 22,
            right: 24,
            bottom: 24,
            left: 24
        };
    }

    getPlayBounds() {
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();
        const insets = this.getSafeInsets();
        const portrait = height > width;
        const left = Math.max(18, insets.left + (portrait ? 8 : 12));
        const right = width - Math.max(18, insets.right + (portrait ? 8 : 12));
        const top = Math.max(42, insets.top + (portrait ? 34 : 28));
        const bottom = height - Math.max(28, insets.bottom + (portrait ? 12 : 8));

        return {
            left,
            right,
            top,
            bottom,
            width: Math.max(1, right - left),
            height: Math.max(1, bottom - top),
            portrait
        };
    }

    resize() {
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();
        const playBounds = this.getPlayBounds();

        this.bullets.setBounds(width, height);
        this.enemies.resize(width, height, playBounds);

        if (this.player) {
            const previousMinY = this.player.minY ?? 0;
            const previousRange = Math.max(1, (this.player.maxY ?? height) - previousMinY);
            const ratio = (this.player.y - previousMinY) / previousRange;
            this.player.canvasHeight = height;
            this.player.setVerticalBounds(playBounds.top, playBounds.bottom);
            this.player.x = this.getPlayerSpawnX();
            this.player.y = playBounds.top + Math.max(0, Math.min(playBounds.height - this.player.height, ratio * (playBounds.height - this.player.height)));
        }

        this.background = this.generateBackground();
        this.rebuildBackgroundLayers();
    }

    getPlayerSpawnX() {
        const playBounds = this.getPlayBounds();
        return playBounds.left + Math.max(18, Math.min(72, playBounds.width * 0.06));
    }

    createLevelFlow() {
        const phoneLayout = this.canvas.layoutMode === 'phone';
        const maxActiveEnemies = Math.min(phoneLayout ? 4 : 5, 3 + Math.floor(this.level / 2));

        return {
            wavesSpawned: 0,
            wavesCleared: 0,
            shipsCleared: 0,
            waveTarget: 3 + Math.min(3, Math.floor(this.level / 2)),
            shipTarget: 10 + this.level * 4,
            maxActiveEnemies,
            bossQueued: false,
            bossSpawned: false,
            bossDefeated: false,
            transitionDelay: 24,
            announcedBoss: false
        };
    }

    generateBackground() {
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();
        const densityScale = this.canvas.layoutMode === 'phone' ? 0.68 : 1;

        const makeStars = (count, speedMin, speedMax, sizeMin, sizeMax, alphaMin, alphaMax) => (
            Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                size: sizeMin + Math.random() * (sizeMax - sizeMin),
                speed: speedMin + Math.random() * (speedMax - speedMin),
                alpha: alphaMin + Math.random() * (alphaMax - alphaMin)
            }))
        );

        return {
            farStars: makeStars(Math.max(42, Math.floor((width / 18) * densityScale)), 0.2, 0.55, 1, 2.2, 0.18, 0.5),
            midStars: makeStars(Math.max(28, Math.floor((width / 28) * densityScale)), 0.55, 1.15, 1.6, 3, 0.25, 0.75),
            nearStars: makeStars(Math.max(16, Math.floor((width / 50) * densityScale)), 1.2, 2.3, 2.2, 4.5, 0.4, 0.95),
            nebulas: [
                { x: width * 0.18, y: height * 0.28, radius: Math.max(180, width * 0.12), color: this.colors.nebulaA, drift: 0.06 },
                { x: width * 0.74, y: height * 0.22, radius: Math.max(200, width * 0.14), color: this.colors.nebulaB, drift: 0.04 },
                { x: width * 0.66, y: height * 0.7, radius: Math.max(230, width * 0.16), color: this.colors.nebulaC, drift: 0.08 }
            ]
        };
    }

    rebuildBackgroundLayers() {
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();
        this.backgroundLayers = {
            width,
            height,
            backdrop: this.assets.backgroundLandscape
                ? getCoverSprite(this.assets.backgroundLandscape, width, height, 0.5, height > width ? 0.52 : 0.46)
                : null,
            debris: this.assets.debrisLayer
                ? getCoverSprite(this.assets.debrisLayer, width, height, 0.5, 0.5)
                : null
        };
    }

    init() {
        const height = this.getViewportHeight();
        this.player = new Player(this.getPlayerSpawnX(), height / 2, height);
        const playBounds = this.getPlayBounds();
        this.player.setVerticalBounds(playBounds.top, playBounds.bottom);
        this.player.y = playBounds.top + Math.max(0, (playBounds.height - this.player.height) / 2);

        this.score = 0;
        this.level = 1;
        this.difficulty = 1;
        this.pendingBursts = [];
        this.pickups = [];
        this.scoreMultiplier = 1;
        this.comboWindow = 150;
        this.comboTimer = 0;
        this.comboCount = 0;
        this.comboStep = 0.15;
        this.bestCombo = 0;
        this.levelBestCombo = 0;
        this.survivalTickTimer = 60;
        this.survivalSeconds = 0;
        this.scorePopups = [];
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.levelShotsFired = 0;
        this.levelShotsHit = 0;
        this.perkCounts = {};
        this.activePerks = [];
        this.perkOffers = [];
        this.selectedPerkIndex = 0;
        this.levelSummary = null;
        this.shakeTime = 0;
        this.shakeStrength = 0;
        this.flashAlpha = 0;
        this.levelFlow = this.createLevelFlow();

        this.bullets.clear();
        this.enemies.clear();
        this.collision.clearParticles();
        this.bullets.setBounds(this.getViewportWidth(), this.getViewportHeight());
        this.enemies.setDifficulty(this.difficulty);
        this.input.clearTransient();
        this.background = this.generateBackground();
    }

    loadHighScore() {
        try {
            return parseInt(localStorage.getItem('spaceImpactHighScore'), 10) || 0;
        } catch {
            return 0;
        }
    }

    saveHighScore() {
        try {
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('spaceImpactHighScore', String(this.highScore));
            }
        } catch {
            // Storage may be unavailable in some environments.
        }
    }

    update() {
        this.frameCount++;
        this.updateBackground();
        this.updateScorePopups();
        this.updateEffects();

        switch (this.state) {
            case 'start':
                this.updateStartScreen();
                break;
            case 'playing':
                this.updatePlaying();
                break;
            case 'paused':
                this.updatePaused();
                break;
            case 'perk':
                this.updatePerkSelection();
                break;
            case 'gameover':
                this.updateGameOver();
                break;
        }
    }

    updateBackground() {
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();

        const updateStars = (stars) => {
            stars.forEach((star) => {
                star.x -= star.speed;
                if (star.x < -10) {
                    star.x = width + 10;
                    star.y = Math.random() * height;
                }
            });
        };

        updateStars(this.background.farStars);
        updateStars(this.background.midStars);
        updateStars(this.background.nearStars);

        this.background.nebulas.forEach((nebula, index) => {
            nebula.x -= nebula.drift * (index + 1);
            if (nebula.x < -nebula.radius * 1.4) {
                nebula.x = width + nebula.radius;
                nebula.y = Math.random() * height;
            }
        });
    }

    updateEffects() {
        if (this.shakeTime > 0) {
            this.shakeTime--;
            this.shakeStrength *= 0.9;
        }

        if (this.flashAlpha > 0) {
            this.flashAlpha *= 0.88;
            if (this.flashAlpha < 0.01) {
                this.flashAlpha = 0;
            }
        }
    }

    triggerShake(strength = 10, duration = 10) {
        this.shakeStrength = Math.max(this.shakeStrength, strength);
        this.shakeTime = Math.max(this.shakeTime, duration);
    }

    triggerFlash(color, alpha = 0.18) {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    updateScorePopups() {
        this.scorePopups.forEach((popup) => {
            popup.y -= popup.kind === 'perk' ? 0.2 : 0.45;
            popup.life--;
        });

        this.scorePopups = this.scorePopups.filter((popup) => popup.life > 0);
    }

    addPopup(x, y, text, kind = 'score') {
        this.scorePopups.push({
            x,
            y,
            text,
            kind,
            life: kind === 'perk' ? 80 : 45,
            maxLife: kind === 'perk' ? 80 : 45
        });
    }

    drawScorePopups() {
        this.scorePopups.forEach((popup) => {
            this.ctx.save();
            this.ctx.globalAlpha = popup.life / popup.maxLife;
            this.ctx.fillStyle = popup.kind === 'perk' ? this.colors.playerGlow : '#ffffff';
            this.ctx.shadowBlur = popup.kind === 'perk' ? 18 : 10;
            this.ctx.shadowColor = popup.kind === 'perk' ? this.colors.playerGlow : 'rgba(255,255,255,0.45)';
            this.ctx.font = popup.kind === 'perk'
                ? '700 18px "Segoe UI", sans-serif'
                : '700 14px "Segoe UI", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(popup.text, popup.x, popup.y);
            this.ctx.restore();
        });
    }

    updateStartScreen() {
        if (this.input.consumeStartPress()) {
            this.sound.init();
            this.init();
            this.state = 'playing';
        }

        if (this.input.keys['KeyM']) {
            this.sound.toggle();
            this.input.keys['KeyM'] = false;
        }
    }

    updatePlaying() {
        const playBounds = this.getPlayBounds();

        if (this.input.isPause()) {
            this.state = 'paused';
            this.input.resetPause();
            this.input.clearTransient();
            return;
        }

        if (this.input.keys['KeyM']) {
            this.sound.toggle();
            this.input.keys['KeyM'] = false;
        }

        this.updateRunScoreSystems();
        this.player.update(this.input);

        if (this.input.isFire()) {
            const shots = this.player.fire();

            if (shots) {
                shots.forEach((shot) => this.bullets.createPlayerBullet(shot));
                this.registerShotsFired(shots.length);
                this.sound.playShoot();
            }
        }

        this.bullets.update();
        this.enemies.update(this.player.y, this.getViewportWidth(), this.getViewportHeight(), playBounds);
        this.updateWaveFlow(playBounds);

        this.enemies.enemies.forEach((enemy) => {
            const firePos = enemy.fire();
            if (!firePos) {
                return;
            }

            this.bullets.createEnemyBullet(
                firePos.x,
                firePos.y,
                this.player.x + this.player.width / 2,
                this.player.y + this.player.height / 2,
                5 + this.difficulty * 0.35
            );
        });

        if (this.enemies.boss) {
            const bossFire = this.enemies.boss.fire(
                this.player.x + this.player.width / 2,
                this.player.y + this.player.height / 2
            );

            if (bossFire) {
                this.handleBossFire(bossFire);
            }
        }

        this.updatePendingBursts();

        const hitEvents = this.collision.checkPlayerBulletsVsEnemies(
            this.bullets,
            this.enemies.enemies,
            this.enemies.boss,
            this.sound
        );
        this.handlePlayerHitEvents(hitEvents);
        if (this.state !== 'playing') {
            return;
        }

        const enemyBulletHits = this.collision.checkEnemyBulletsVsPlayer(this.bullets, this.player);
        if (enemyBulletHits.length > 0) {
            const died = this.player.takeDamage(10);

            this.comboTimer = 0;
            this.comboCount = 0;
            this.triggerShake(8, 10);
            this.collision.createHitEffect(
                this.player.x + this.player.width / 2,
                this.player.y + this.player.height / 2
            );
            this.sound.playHit();

            if (died) {
                this.gameOver();
                return;
            }
        }

        const enemyCollision = this.collision.checkEnemiesVsPlayer(
            this.enemies.enemies,
            this.enemies.boss,
            this.player,
            this.sound
        );
        if (enemyCollision) {
            const died = this.player.takeDamage(20);
            this.comboTimer = 0;
            this.comboCount = 0;
            this.triggerShake(12, 12);

            if (died) {
                this.gameOver();
                return;
            }
        }

        this.updatePickups();
        this.collision.updateParticles();
    }

    updateRunScoreSystems() {
        if (this.comboTimer > 0) {
            this.comboTimer--;
            if (this.comboTimer <= 0) {
                this.comboTimer = 0;
                this.comboCount = 0;
            }
        }

        this.survivalTickTimer--;
        if (this.survivalTickTimer <= 0) {
            this.survivalTickTimer = 60;
            this.survivalSeconds++;
            const survivalBonus = Math.round((5 + this.level * 2) * this.scoreMultiplier);
            this.score += survivalBonus;
        }
    }

    createWaveConfig() {
        const types = this.enemies.getEnemyTypes();
        const maxActive = this.levelFlow.maxActiveEnemies;
        const totalEnemies = Math.min(maxActive + 2 + Math.floor(Math.random() * 2), maxActive + 4);
        const patternRoll = Math.random();
        let enemies;

        if (patternRoll < 0.28) {
            const eliteType = types[Math.floor(Math.random() * types.length)];
            enemies = Array.from({ length: totalEnemies }, () => eliteType);
        } else {
            const weightedTypes = [
                ...Array(5).fill('basic'),
                ...Array(this.difficulty >= 2 ? 3 : 0).fill('zigzag'),
                ...Array(this.difficulty >= 3 ? 2 : 0).fill('shooter'),
                ...Array(this.difficulty >= 4 ? 2 : 0).fill('fast'),
                ...Array(this.difficulty >= 5 ? 1 : 0).fill('tank')
            ];

            enemies = Array.from({ length: totalEnemies }, () => {
                const pool = weightedTypes.length > 0 ? weightedTypes : types;
                return pool[Math.floor(Math.random() * pool.length)];
            });
        }

        return {
            enemies,
            totalEnemies,
            maxActive,
            spawnGap: Math.max(10, 18 - Math.min(6, this.level))
        };
    }

    startNextWave(playBounds) {
        const waveConfig = this.createWaveConfig();
        this.enemies.startWave(waveConfig, this.getViewportWidth(), this.getViewportHeight(), playBounds);
        this.levelFlow.wavesSpawned++;
        this.levelFlow.transitionDelay = 0;
        this.addPopup(this.getViewportWidth() * 0.5, this.getViewportHeight() * 0.3, `WAVE ${this.levelFlow.wavesSpawned}`, 'perk');
    }

    updateWaveFlow(playBounds) {
        if (!this.levelFlow || this.state !== 'playing') {
            return;
        }

        if (this.enemies.isWaveComplete()) {
            this.enemies.finishWave();
            this.levelFlow.wavesCleared++;
            this.levelFlow.transitionDelay = 42;
        }

        if (!this.levelFlow.bossQueued) {
            const bossReady = (
                this.levelFlow.wavesCleared >= this.levelFlow.waveTarget ||
                this.levelFlow.shipsCleared >= this.levelFlow.shipTarget
            );

            if (bossReady && this.enemies.isBattlefieldClear()) {
                this.levelFlow.bossQueued = true;
                this.levelFlow.transitionDelay = 54;

                if (!this.levelFlow.announcedBoss) {
                    this.levelFlow.announcedBoss = true;
                    this.addPopup(this.getViewportWidth() * 0.5, this.getViewportHeight() * 0.3, 'BOSS APPROACHING', 'perk');
                    this.triggerFlash('#ff5f9f', 0.12);
                }
            }
        }

        if (this.levelFlow.bossQueued) {
            if (!this.enemies.isBattlefieldClear()) {
                return;
            }

            if (this.levelFlow.transitionDelay > 0) {
                this.levelFlow.transitionDelay--;
                return;
            }

            if (!this.enemies.hasBoss() && !this.levelFlow.bossSpawned) {
                this.enemies.spawnBoss(this.getViewportWidth(), this.getViewportHeight(), this.level, playBounds);
                this.levelFlow.bossQueued = false;
                this.levelFlow.bossSpawned = true;
                this.sound.playBossWarning();
                this.triggerFlash('#ff5f9f', 0.14);
            }
            return;
        }

        if (this.enemies.waveActive || this.enemies.hasPendingWave() || this.enemies.hasBoss()) {
            return;
        }

        if (this.levelFlow.transitionDelay > 0) {
            this.levelFlow.transitionDelay--;
            return;
        }

        this.startNextWave(playBounds);
    }

    getPickupAsset(type) {
        const assetMap = {
            repair: this.assets.powerupRepair,
            rapidfire: this.assets.powerupRapidfire,
            spreadshot: this.assets.powerupSpreadshot
        };

        return assetMap[type] || null;
    }

    spawnPickupPack(x, y) {
        const typePool = ['repair', 'rapidfire', 'spreadshot'];
        let type = typePool[Math.floor(Math.random() * typePool.length)];

        if (this.player.health <= this.player.maxHealth * 0.45 && Math.random() < 0.55) {
            type = 'repair';
        }

        this.pickups.push({
            type,
            x,
            y,
            baseY: y,
            phase: Math.random() * Math.PI * 2,
            speedX: 1.2 + Math.random() * 0.45,
            size: this.canvas.layoutMode === 'phone' ? 44 : 52,
            life: 520
        });
    }

    applyPickupPack(pickup) {
        let text = 'BOOST';

        switch (pickup.type) {
            case 'repair':
                this.player.heal(22);
                text = 'FIELD REPAIR';
                break;

            case 'spreadshot':
                this.player.activateSpreadShot(540);
                text = 'SCATTER MODE';
                break;

            default:
                this.player.activateRapidFire(540);
                text = 'OVERDRIVE';
                break;
        }

        this.addPopup(pickup.x, pickup.y - 12, text, 'perk');
        this.triggerFlash('#68e1ff', 0.08);
        this.sound.playPowerUp();
    }

    updatePickups() {
        if (!this.player || this.pickups.length === 0) {
            return;
        }

        const playerBounds = this.player.getBounds();

        for (let i = this.pickups.length - 1; i >= 0; i--) {
            const pickup = this.pickups[i];
            pickup.x -= pickup.speedX;
            pickup.phase += 0.08;
            pickup.y = pickup.baseY + Math.sin(pickup.phase) * 8;
            pickup.life--;

            const pickupBounds = {
                x: pickup.x - pickup.size * 0.28,
                y: pickup.y - pickup.size * 0.28,
                width: pickup.size * 0.56,
                height: pickup.size * 0.56
            };

            if (this.collision.checkCollision(pickupBounds, playerBounds)) {
                this.applyPickupPack(pickup);
                this.pickups.splice(i, 1);
                continue;
            }

            if (pickup.life <= 0 || pickup.x < -pickup.size) {
                this.pickups.splice(i, 1);
            }
        }
    }

    drawPickups() {
        this.pickups.forEach((pickup) => {
            const asset = this.getPickupAsset(pickup.type);
            const drawSize = pickup.size;
            const drawX = pickup.x - drawSize * 0.5;
            const drawY = pickup.y - drawSize * 0.5;

            this.ctx.save();
            this.ctx.globalCompositeOperation = 'screen';
            this.ctx.shadowBlur = 18;
            this.ctx.shadowColor = pickup.type === 'repair' ? '#4eff9f' : pickup.type === 'spreadshot' ? '#68e1ff' : '#ff736a';

            if (asset?.image) {
                this.ctx.drawImage(getScaledSprite(asset, drawSize, drawSize), drawX, drawY);
            } else {
                this.ctx.fillStyle = pickup.type === 'repair' ? '#4eff9f' : pickup.type === 'spreadshot' ? '#68e1ff' : '#ff736a';
                this.ctx.beginPath();
                this.ctx.arc(pickup.x, pickup.y, drawSize * 0.26, 0, Math.PI * 2);
                this.ctx.fill();
            }

            this.ctx.restore();
        });
    }

    registerShotsFired(count) {
        this.shotsFired += count;
        this.levelShotsFired += count;
    }

    registerHit() {
        this.shotsHit++;
        this.levelShotsHit++;
    }

    extendCombo() {
        this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
        this.comboTimer = this.comboWindow;
        this.bestCombo = Math.max(this.bestCombo, this.comboCount);
        this.levelBestCombo = Math.max(this.levelBestCombo, this.comboCount);
    }

    getComboMultiplier() {
        if (this.comboCount <= 1) {
            return 1;
        }

        return 1 + Math.min(2.5, (this.comboCount - 1) * this.comboStep);
    }

    getComboText() {
        if (this.comboCount <= 1 || this.comboTimer <= 0) {
            return 'CHAIN READY';
        }

        return `CHAIN x${this.getComboMultiplier().toFixed(2)}`;
    }

    getWaveText() {
        if (!this.levelFlow) {
            return 'WAVE READY';
        }

        if (this.enemies.hasBoss()) {
            return 'BOSS ENGAGED';
        }

        if (this.levelFlow.bossQueued || this.levelFlow.bossSpawned) {
            return 'BOSS INBOUND';
        }

        const activeWave = this.enemies.waveActive || this.enemies.hasPendingWave();
        const waveIndex = Math.min(
            this.levelFlow.waveTarget,
            Math.max(1, this.levelFlow.wavesCleared + (activeWave ? 1 : 0))
        );

        return `WAVE ${waveIndex}/${this.levelFlow.waveTarget}`;
    }

    handlePlayerHitEvents(events) {
        let bossDestroyed = false;

        events.forEach((event) => {
            this.registerHit();

            if (!event.destroyed) {
                if (event.type === 'boss') {
                    const chipScore = Math.round((12 + event.damage * 6) * this.scoreMultiplier);
                    this.score += chipScore;
                }
                return;
            }

            this.extendCombo();
            if (event.type !== 'boss' && this.levelFlow) {
                this.levelFlow.shipsCleared++;
            }

            const earnedScore = Math.round(event.baseScore * this.getComboMultiplier() * this.scoreMultiplier);
            this.score += earnedScore;
            this.addPopup(event.x, event.y - 12, `+${earnedScore}`);
            this.triggerShake(event.type === 'boss' ? 16 : 9, event.type === 'boss' ? 16 : 10);
            this.triggerFlash(event.type === 'boss' ? '#ff5f9f' : '#ffd166', event.type === 'boss' ? 0.24 : 0.12);

            if (Math.random() < 0.1) {
                this.spawnPickupPack(event.x, event.y);
            }

            if (event.type === 'boss') {
                bossDestroyed = true;
            }
        });

        if (bossDestroyed && this.levelFlow && !this.levelFlow.bossDefeated) {
            this.levelFlow.bossDefeated = true;
            this.completeLevel();
        }
    }

    handleBossFire(bossFire) {
        switch (bossFire.type) {
            case 'single':
                this.bullets.createEnemyBullet(
                    bossFire.x,
                    bossFire.y,
                    bossFire.targetX,
                    bossFire.targetY,
                    6
                );
                break;

            case 'spread': {
                const baseAngle = Math.atan2(bossFire.targetY - bossFire.y, bossFire.targetX - bossFire.x);

                for (let i = 0; i < bossFire.count; i++) {
                    const angleOffset = (i - (bossFire.count - 1) / 2) * bossFire.spread;
                    const angle = baseAngle + angleOffset;
                    const speed = 5.5;

                    this.bullets.add({
                        x: bossFire.x,
                        y: bossFire.y,
                        speedX: Math.cos(angle) * speed,
                        speedY: Math.sin(angle) * speed,
                        isEnemy: true,
                        damage: 1,
                        size: 8,
                        active: true,
                        trail: [],
                        update(bounds) {
                            this.trail.push({ x: this.x, y: this.y });
                            if (this.trail.length > 6) {
                                this.trail.shift();
                            }

                            this.x += this.speedX;
                            this.y += this.speedY;

                            const maxWidth = bounds?.width ?? 1920;
                            const maxHeight = bounds?.height ?? 1080;
                            if (this.x < -80 || this.x > maxWidth + 80 || this.y < -80 || this.y > maxHeight + 80) {
                                this.active = false;
                            }
                        },
                        draw(ctx, colors) {
                            ctx.save();
                            const gradient = ctx.createLinearGradient(this.x, this.y, this.x - this.speedX * 2.2, this.y - this.speedY * 2.2);
                            gradient.addColorStop(0, colors.enemyShotCore);
                            gradient.addColorStop(1, 'rgba(255,255,255,0)');
                            ctx.strokeStyle = gradient;
                            ctx.lineWidth = 8;
                            ctx.lineCap = 'round';
                            ctx.shadowBlur = 22;
                            ctx.shadowColor = colors.enemyShotGlow;
                            ctx.beginPath();
                            ctx.moveTo(this.x, this.y);
                            ctx.lineTo(this.x - this.speedX * 2.2, this.y - this.speedY * 2.2);
                            ctx.stroke();
                            ctx.fillStyle = colors.enemyShotCore;
                            ctx.beginPath();
                            ctx.arc(this.x, this.y, 4.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.restore();
                        },
                        getBounds() {
                            return { x: this.x - 4, y: this.y - 4, width: 8, height: 8 };
                        }
                    });
                }
                break;
            }

            case 'burst':
                this.pendingBursts.push({
                    x: bossFire.x,
                    y: bossFire.y,
                    targetX: bossFire.targetX,
                    targetY: bossFire.targetY,
                    count: bossFire.count,
                    delay: Math.max(1, bossFire.delay),
                    timer: 0,
                    shotsFired: 0
                });
                break;
        }
    }

    updatePendingBursts() {
        for (let i = this.pendingBursts.length - 1; i >= 0; i--) {
            const burst = this.pendingBursts[i];

            if (burst.timer > 0) {
                burst.timer--;
                continue;
            }

            this.bullets.createEnemyBullet(
                burst.x,
                burst.y,
                burst.targetX,
                burst.targetY,
                4.8 + burst.shotsFired * 0.45
            );

            burst.shotsFired++;
            if (burst.shotsFired >= burst.count) {
                this.pendingBursts.splice(i, 1);
                continue;
            }

            burst.timer = burst.delay;
        }
    }

    buildLevelSummary(finishedLevel) {
        const accuracy = this.levelShotsFired > 0 ? this.levelShotsHit / this.levelShotsFired : 0;
        const clearBonus = finishedLevel * 350;
        const hullBonus = Math.round(this.player.health * 4);
        const chainBonus = this.levelBestCombo * 40;
        const precisionBonus = Math.round(accuracy * 300);

        return {
            level: finishedLevel,
            clearBonus,
            hullBonus,
            chainBonus,
            precisionBonus,
            total: clearBonus + hullBonus + chainBonus + precisionBonus,
            accuracy,
            accuracyText: `${Math.round(accuracy * 100)}%`
        };
    }

    resetLevelStats() {
        this.levelShotsFired = 0;
        this.levelShotsHit = 0;
        this.levelBestCombo = 0;
        this.comboTimer = 0;
        this.comboCount = 0;
    }

    completeLevel() {
        const finishedLevel = this.level;
        this.levelSummary = this.buildLevelSummary(finishedLevel);
        this.score += this.levelSummary.total;

        this.level++;
        this.difficulty = Math.min(this.difficulty + 1, 10);

        this.enemies.setDifficulty(this.difficulty);
        this.enemies.clear();
        this.bullets.clear();
        this.pendingBursts = [];
        this.pickups = [];
        this.resetLevelStats();
        this.levelFlow = this.createLevelFlow();

        this.perkOffers = rollPerkOffers(this.perkCounts, 3);
        this.selectedPerkIndex = 0;
        this.state = this.perkOffers.length > 0 ? 'perk' : 'playing';
        this.input.clearTransient();
        this.triggerFlash('#68e1ff', 0.14);
        this.sound.playPowerUp();

        if (this.perkOffers.length === 0) {
            this.addPopup(this.getViewportWidth() / 2, this.getViewportHeight() / 2, 'MAX PERKS REACHED', 'perk');
        }
    }

    updatePerkSelection() {
        if (this.input.keys['KeyM']) {
            this.sound.toggle();
            this.input.keys['KeyM'] = false;
        }

        const tap = this.input.consumeTap();
        if (tap) {
            const tappedIndex = this.ui.getPerkCardIndexAt(tap.x, tap.y, this.perkOffers.length);
            if (tappedIndex !== -1) {
                this.selectedPerkIndex = tappedIndex;
                this.applySelectedPerk(tappedIndex);
                return;
            }
        }

        if (this.input.consumeMenuPrev()) {
            this.selectedPerkIndex = (this.selectedPerkIndex + this.perkOffers.length - 1) % this.perkOffers.length;
        }

        if (this.input.consumeMenuNext()) {
            this.selectedPerkIndex = (this.selectedPerkIndex + 1) % this.perkOffers.length;
        }

        const numberSelection = this.input.consumeNumberSelection();
        if (numberSelection && numberSelection <= this.perkOffers.length) {
            this.selectedPerkIndex = numberSelection - 1;
            this.applySelectedPerk(this.selectedPerkIndex);
            return;
        }

        if (this.input.consumeConfirm()) {
            this.applySelectedPerk(this.selectedPerkIndex);
        }
    }

    applySelectedPerk(index) {
        const offer = this.perkOffers[index];
        if (!offer) {
            return;
        }

        const definition = getPerkDefinition(offer.id);
        if (!definition) {
            return;
        }

        definition.apply(this);
        this.perkCounts[offer.id] = (this.perkCounts[offer.id] || 0) + 1;
        this.activePerks = listActivePerks(this.perkCounts);
        this.perkOffers = [];
        this.state = 'playing';
        this.input.clearTransient();
        this.addPopup(this.getViewportWidth() / 2, this.getViewportHeight() * 0.5, `${definition.name} ONLINE`, 'perk');
        this.triggerFlash('#ffd166', 0.12);
        this.sound.playPowerUp();
    }

    gameOver() {
        this.state = 'gameover';
        this.pendingBursts = [];
        this.perkOffers = [];
        this.pickups = [];
        this.input.clearTransient();
        this.triggerShake(16, 18);
        this.triggerFlash('#ff5f9f', 0.22);
        this.saveHighScore();
        this.sound.playGameOver();
    }

    updatePaused() {
        if (this.input.isPause()) {
            this.state = 'playing';
            this.input.resetPause();
            this.input.clearTransient();
        }
    }

    updateGameOver() {
        if (this.input.consumeStartPress()) {
            this.sound.init();
            this.init();
            this.state = 'playing';
        }
    }

    getAccuracyText() {
        const accuracy = this.shotsFired > 0 ? this.shotsHit / this.shotsFired : 0;
        return `${Math.round(accuracy * 100)}%`;
    }

    drawCoverAsset(asset, x, y, width, height, options = {}) {
        if (!asset?.image) {
            return;
        }

        const crop = asset.crop || {
            x: 0,
            y: 0,
            width: asset.image.naturalWidth || asset.image.width,
            height: asset.image.naturalHeight || asset.image.height
        };
        const focusX = Math.max(0, Math.min(1, options.focusX ?? 0.5));
        const focusY = Math.max(0, Math.min(1, options.focusY ?? 0.5));
        const sourceAspect = crop.width / crop.height;
        const targetAspect = width / height;
        let srcX = crop.x;
        let srcY = crop.y;
        let srcWidth = crop.width;
        let srcHeight = crop.height;

        if (sourceAspect > targetAspect) {
            srcWidth = crop.height * targetAspect;
            srcX = crop.x + (crop.width - srcWidth) * focusX;
        } else {
            srcHeight = crop.width / targetAspect;
            srcY = crop.y + (crop.height - srcHeight) * focusY;
        }

        this.ctx.save();
        this.ctx.globalAlpha = options.alpha ?? 1;
        this.ctx.drawImage(
            asset.image,
            srcX,
            srcY,
            srcWidth,
            srcHeight,
            x + (options.offsetX ?? 0),
            y + (options.offsetY ?? 0),
            width,
            height
        );
        this.ctx.restore();
    }

    drawBackground() {
        const { ctx, colors } = this;
        const width = this.getViewportWidth();
        const height = this.getViewportHeight();
        const backgroundGradient = ctx.createLinearGradient(0, 0, 0, height);
        backgroundGradient.addColorStop(0, colors.bgTop);
        backgroundGradient.addColorStop(1, colors.bgBottom);
        ctx.fillStyle = backgroundGradient;
        ctx.fillRect(0, 0, width, height);

        if (this.backgroundLayers.backdrop) {
            ctx.save();
            ctx.globalAlpha = 0.78;
            ctx.drawImage(this.backgroundLayers.backdrop, 0, 0);
            ctx.restore();
        }

        this.background.nebulas.forEach((nebula) => {
            const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
            gradient.addColorStop(0, nebula.color);
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
            ctx.fill();
        });

        const drawStars = (stars, color) => {
            stars.forEach((star) => {
                ctx.globalAlpha = star.alpha;
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
        };

        drawStars(this.background.farStars, colors.starFar);
        drawStars(this.background.midStars, colors.starMid);
        drawStars(this.background.nearStars, colors.starNear);

        if (this.backgroundLayers.debris) {
            ctx.save();
            ctx.globalAlpha = 0.18;
            const drift = (this.frameCount * 0.22) % width;
            ctx.drawImage(this.backgroundLayers.debris, -drift, 0);
            ctx.drawImage(this.backgroundLayers.debris, width - drift, 0);
            ctx.restore();
        }
    }

    drawWorld() {
        this.drawBackground();

        if (this.player) {
            this.bullets.draw(this.ctx, this.colors, this.assets);
            this.enemies.draw(this.ctx, this.colors, this.assets);
            this.drawPickups();
            this.player.draw(this.ctx, this.colors, this.assets);
            this.collision.drawParticles(this.ctx, this.assets);
            this.drawScorePopups();
        }
    }

    drawFlashOverlay() {
        if (this.flashAlpha <= 0) {
            return;
        }

        this.ctx.save();
        this.ctx.globalAlpha = this.flashAlpha;
        this.ctx.fillStyle = this.flashColor;
        this.ctx.fillRect(0, 0, this.getViewportWidth(), this.getViewportHeight());
        this.ctx.restore();
    }

    draw() {
        const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeStrength : 0;
        const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeStrength : 0;

        this.ctx.save();
        this.ctx.translate(shakeX, shakeY);
        this.drawWorld();
        this.ctx.restore();

        this.drawFlashOverlay();

        switch (this.state) {
            case 'start':
                this.ui.drawStartScreen();
                break;

            case 'playing':
            case 'paused':
            case 'perk':
                if (this.player) {
                    this.ui.drawHUD({
                        score: this.score,
                        health: this.player.health,
                        maxHealth: this.player.maxHealth,
                        level: this.level,
                        waveText: this.getWaveText(),
                        soundEnabled: this.sound.enabled,
                        comboText: this.getComboText(),
                        perkCount: this.activePerks.length
                    });

                    if (this.enemies.boss) {
                        this.ui.drawBossHealth(this.enemies.boss.health, this.enemies.boss.maxHealth);
                    }
                }

                if (this.state === 'paused') {
                    this.ui.drawPauseScreen();
                }

                if (this.state === 'perk') {
                    this.ui.drawPerkScreen({
                        summary: this.levelSummary,
                        offers: this.perkOffers,
                        selectedIndex: this.selectedPerkIndex,
                        activePerks: this.activePerks
                    });
                }
                break;

            case 'gameover':
                if (this.player) {
                    this.ui.drawHUD({
                        score: this.score,
                        health: this.player.health,
                        maxHealth: this.player.maxHealth,
                        level: this.level,
                        waveText: this.getWaveText(),
                        soundEnabled: this.sound.enabled,
                        comboText: this.getComboText(),
                        perkCount: this.activePerks.length
                    });
                }

                this.ui.drawGameOver({
                    score: this.score,
                    highScore: this.highScore,
                    bestCombo: this.bestCombo,
                    accuracyText: this.getAccuracyText(),
                    perkCount: this.activePerks.length
                });
                break;
        }
    }

    loop(timestamp = 0) {
        if (!this.lastFrameTime) {
            this.lastFrameTime = timestamp;
        }

        const delta = Math.min(100, timestamp - this.lastFrameTime);
        this.lastFrameTime = timestamp;
        this.accumulator += delta;

        let steps = 0;
        while (this.accumulator >= this.fixedStep && steps < 5) {
            this.update();
            this.accumulator -= this.fixedStep;
            steps++;
        }

        this.draw();
        requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
    }

    start() {
        this.lastFrameTime = 0;
        this.accumulator = 0;
        this.loop();
    }
}
