// Main game loop and state management
import { Player } from './player.js';
import { BulletManager } from './bullets.js';
import { EnemyManager } from './enemy.js';
import { CollisionManager } from './collision.js';

export class Game {
    constructor(canvas, ctx, input, sound, ui) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.input = input;
        this.sound = sound;
        this.ui = ui;

        this.state = 'start';
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.level = 1;
        this.difficulty = 1;

        this.bossInterval = 5;
        this.waveCount = 0;
        this.bossDefeated = false;

        this.levelTimer = 0;
        this.levelDuration = 1800;
        this.levelComplete = false;
        this.levelCompleteTimer = 0;
        this.completedLevel = 0;
        this.completedLevelBonus = 0;

        this.player = null;
        this.bullets = new BulletManager();
        this.enemies = new EnemyManager();
        this.collision = new CollisionManager();
        this.pendingBursts = [];

        this.stars = this.generateStars();
        this.frameCount = 0;
    }

    generateStars() {
        const stars = [];

        for (let i = 0; i < 50; i++) {
            stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 1,
                speed: 0.5 + Math.random()
            });
        }

        return stars;
    }

    init() {
        this.player = new Player(50, this.canvas.height / 2, this.canvas.height);

        this.score = 0;
        this.level = 1;
        this.difficulty = 1;
        this.waveCount = 0;
        this.bossDefeated = false;
        this.levelTimer = 0;
        this.levelDuration = 1800;
        this.levelComplete = false;
        this.levelCompleteTimer = 0;
        this.completedLevel = 0;
        this.completedLevelBonus = 0;
        this.pendingBursts = [];

        this.bullets.clear();
        this.enemies.clear();
        this.collision.clearParticles();
        this.enemies.setDifficulty(this.difficulty);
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
        this.updateStars();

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
            case 'gameover':
                this.updateGameOver();
                break;
        }
    }

    updateStars() {
        this.stars.forEach((star) => {
            star.x -= star.speed;
            if (star.x < 0) {
                star.x = this.canvas.width;
                star.y = Math.random() * this.canvas.height;
            }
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
        if (this.input.isPause()) {
            this.state = 'paused';
            this.input.resetPause();
            return;
        }

        if (this.input.keys['KeyM']) {
            this.sound.toggle();
            this.input.keys['KeyM'] = false;
        }

        this.player.update(this.input);

        if (this.input.isFire()) {
            const firePos = this.player.fire();

            if (firePos) {
                if (firePos.spread) {
                    this.bullets.createSpreadBullets(firePos.x, firePos.y, 3, 0.2);
                } else {
                    this.bullets.createPlayerBullet(firePos.x, firePos.y);
                }

                this.sound.playShoot();
            }
        }

        this.bullets.update();
        this.enemies.update(this.player.y, this.canvas.height);

        if (!this.enemies.hasBoss()) {
            this.enemies.spawnWave(this.canvas.width, this.canvas.height);
        }

        this.waveCount = this.enemies.waveNumber;
        if (
            this.waveCount > 0 &&
            this.waveCount % this.bossInterval === 0 &&
            !this.enemies.hasBoss() &&
            !this.bossDefeated
        ) {
            this.enemies.spawnBoss(this.canvas.width, this.canvas.height, this.level);
            this.sound.playBossWarning();
            this.bossDefeated = true;
        }

        if (this.waveCount % this.bossInterval !== 0) {
            this.bossDefeated = false;
        }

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
                3 + this.difficulty * 0.5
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

        const hits = this.collision.checkPlayerBulletsVsEnemies(
            this.bullets,
            this.enemies.enemies,
            this.enemies.boss,
            this.sound
        );

        hits.forEach((hit) => {
            this.score += hit.score;

            if (Math.random() < 0.1) {
                this.dropPowerUp(hit.x, hit.y);
            }
        });

        const enemyBulletHits = this.collision.checkEnemyBulletsVsPlayer(this.bullets, this.player);
        if (enemyBulletHits.length > 0) {
            const died = this.player.takeDamage(10);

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
            if (died) {
                this.gameOver();
                return;
            }
        }

        this.collision.updateParticles();

        this.levelTimer++;
        if (this.levelTimer >= this.levelDuration) {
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
                    4
                );
                break;

            case 'spread': {
                const baseAngle = Math.atan2(bossFire.targetY - bossFire.y, bossFire.targetX - bossFire.x);

                for (let i = 0; i < bossFire.count; i++) {
                    const angleOffset = (i - (bossFire.count - 1) / 2) * bossFire.spread;
                    const angle = baseAngle + angleOffset;
                    const speed = 4;

                    this.bullets.add({
                        x: bossFire.x,
                        y: bossFire.y,
                        speedX: Math.cos(angle) * speed,
                        speedY: Math.sin(angle) * speed,
                        isEnemy: true,
                        damage: 1,
                        size: 5,
                        active: true,
                        trail: [],
                        update() {
                            this.trail.push({ x: this.x, y: this.y });
                            if (this.trail.length > 3) {
                                this.trail.shift();
                            }

                            this.x += this.speedX;
                            this.y += this.speedY;

                            if (this.x < -20 || this.x > 520 || this.y < -20 || this.y > 500) {
                                this.active = false;
                            }
                        },
                        draw(ctx, colors) {
                            ctx.fillStyle = colors.dark;
                            this.trail.forEach((pos, index) => {
                                ctx.globalAlpha = ((index + 1) / this.trail.length) * 0.5;
                                ctx.fillRect(pos.x - 2, pos.y - 2, 4, 4);
                            });
                            ctx.globalAlpha = 1;

                            ctx.fillStyle = colors.light;
                            ctx.fillRect(this.x - 2, this.y - 2, 4, 4);
                        },
                        getBounds() {
                            return { x: this.x - 2, y: this.y - 2, width: 4, height: 4 };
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
                3 + burst.shotsFired * 0.5
            );

            burst.shotsFired++;
            if (burst.shotsFired >= burst.count) {
                this.pendingBursts.splice(i, 1);
                continue;
            }

            burst.timer = burst.delay;
        }
    }

    dropPowerUp() {
        const type = Math.random() < 0.5 ? 'health' : 'spread';

        if (type === 'health' && this.player.health < this.player.maxHealth) {
            this.player.heal(20);
        } else if (type === 'health') {
            this.player.activateRapidFire(600);
        } else {
            this.player.activateSpreadShot(600);
        }

        this.sound.playPowerUp();
    }

    completeLevel() {
        const finishedLevel = this.level;
        const bonus = finishedLevel * 500;

        this.completedLevel = finishedLevel;
        this.completedLevelBonus = bonus;
        this.score += bonus;

        this.level++;
        this.difficulty = Math.min(this.difficulty + 1, 10);
        this.levelTimer = 0;
        this.levelDuration = Math.min(1800 + this.level * 60, 3600);

        this.enemies.setDifficulty(this.difficulty);
        this.enemies.clear();
        this.bullets.clear();
        this.pendingBursts = [];

        this.levelComplete = true;
        this.levelCompleteTimer = 120;

        this.sound.playPowerUp();
    }

    gameOver() {
        this.state = 'gameover';
        this.pendingBursts = [];
        this.saveHighScore();
        this.sound.playGameOver();
    }

    updatePaused() {
        if (this.input.isPause()) {
            this.state = 'playing';
            this.input.resetPause();
        }
    }

    updateGameOver() {
        if (this.input.consumeStartPress()) {
            this.sound.init();
            this.init();
            this.state = 'playing';
        }
    }

    draw() {
        const colors = {
            darkest: '#0f380f',
            dark: '#306230',
            light: '#8bac0f',
            lightest: '#9bbc0f'
        };

        this.ctx.fillStyle = colors.lightest;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = colors.dark;
        this.stars.forEach((star) => {
            this.ctx.fillRect(star.x, star.y, star.size, star.size);
        });

        switch (this.state) {
            case 'start':
                this.ui.drawStartScreen();
                break;
            case 'playing':
            case 'paused':
                this.drawGame(colors);
                if (this.state === 'paused') {
                    this.ui.drawPauseScreen();
                }
                break;
            case 'gameover':
                this.drawGame(colors);
                this.ui.drawGameOver(this.score, this.highScore);
                break;
        }
    }

    drawGame(colors) {
        this.bullets.draw(this.ctx, colors);
        this.enemies.draw(this.ctx, colors);
        this.player.draw(this.ctx, colors);
        this.collision.drawParticles(this.ctx, colors);

        this.ui.drawHUD(
            this.score,
            this.player.health,
            this.player.maxHealth,
            this.level,
            this.sound.enabled
        );

        if (this.enemies.boss) {
            this.ui.drawBossHealth(this.enemies.boss.health, this.enemies.boss.maxHealth);
        }

        if (!this.levelComplete) {
            return;
        }

        if (this.levelCompleteTimer > 0) {
            this.levelCompleteTimer--;
            this.ui.drawLevelComplete(this.completedLevel, this.completedLevelBonus);
        } else {
            this.levelComplete = false;
        }
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    start() {
        this.loop();
    }
}
