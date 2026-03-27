import { getScaledSprite } from './asset-utils.js';

// Enemy system with multiple enemy types and boss
export class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.hitFlash = 0;
        this.phase = Math.random() * Math.PI * 2;

        this.setTypeStats(type);
    }

    setTypeStats(type) {
        switch (type) {
            case 'basic':
                this.width = 60;
                this.height = 34;
                this.health = 1;
                this.maxHealth = 1;
                this.speed = 5.2;
                this.score = 120;
                this.movePattern = 'straight';
                this.canShoot = false;
                break;

            case 'zigzag':
                this.width = 56;
                this.height = 42;
                this.health = 2;
                this.maxHealth = 2;
                this.speed = 4.3;
                this.score = 170;
                this.movePattern = 'zigzag';
                this.canShoot = false;
                break;

            case 'shooter':
                this.width = 76;
                this.height = 44;
                this.health = 3;
                this.maxHealth = 3;
                this.speed = 3.4;
                this.score = 240;
                this.movePattern = 'wave';
                this.canShoot = true;
                this.fireRate = 85;
                this.fireTimer = Math.floor(Math.random() * 60);
                break;

            case 'fast':
                this.width = 50;
                this.height = 26;
                this.health = 1;
                this.maxHealth = 1;
                this.speed = 7.6;
                this.score = 145;
                this.movePattern = 'straight';
                this.canShoot = false;
                break;

            case 'tank':
                this.width = 94;
                this.height = 58;
                this.health = 8;
                this.maxHealth = 8;
                this.speed = 2.5;
                this.score = 360;
                this.movePattern = 'sine';
                this.canShoot = true;
                this.fireRate = 60;
                this.fireTimer = Math.floor(Math.random() * 30);
                break;
        }
    }

    update(playerY, canvasHeight, playBounds = null) {
        this.phase += 0.1;

        switch (this.movePattern) {
            case 'straight':
                this.x -= this.speed;
                break;

            case 'zigzag':
                this.x -= this.speed;
                this.y += Math.sin(this.phase * 1.2) * 4.2;
                break;

            case 'wave':
                this.x -= this.speed;
                this.y += Math.sin(this.phase * 0.55) * 2.8;
                break;

            case 'sine':
                this.x -= this.speed;
                this.y += Math.sin(this.phase * 0.32) * 2.2;
                break;

            case 'track': {
                this.x -= this.speed;
                const dy = playerY - this.y;
                this.y += Math.sign(dy) * Math.min(Math.abs(dy) * 0.05, 2.4);
                break;
            }
        }

        if (this.canShoot && this.fireTimer > 0) {
            this.fireTimer--;
        }

        if (this.hitFlash > 0) {
            this.hitFlash--;
        }

        const minY = playBounds?.top ?? 55;
        const maxY = Math.max(minY, (playBounds?.bottom ?? (canvasHeight - 55)) - this.height);
        this.y = Math.max(minY, Math.min(maxY, this.y));

        if (this.x < -160) {
            this.active = false;
        }
    }

    canFireNow() {
        return this.canShoot && this.fireTimer <= 0;
    }

    fire() {
        if (!this.canFireNow()) {
            return null;
        }

        this.fireTimer = this.fireRate;
        return {
            x: this.x - 4,
            y: this.y + this.height / 2
        };
    }

    takeDamage(amount) {
        this.health -= amount;
        this.hitFlash = 8;

        if (this.health <= 0) {
            this.active = false;
            return true;
        }

        return false;
    }

    drawSpriteHitFlash(ctx, asset, drawX, drawY, drawWidth, drawHeight, alpha = 0.28) {
        if (!asset?.image) {
            return;
        }

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = alpha;
        if ('filter' in ctx) {
            ctx.filter = 'brightness(2.45) saturate(0.12)';
        }
        ctx.drawImage(
            asset.image,
            asset.crop.x,
            asset.crop.y,
            asset.crop.width,
            asset.crop.height,
            drawX,
            drawY,
            drawWidth,
            drawHeight
        );
        ctx.restore();
    }

    drawSprite(ctx, colors, assets) {
        const assetMap = {
            basic: assets?.enemyBasic,
            zigzag: assets?.enemyZigzag,
            shooter: assets?.enemyShooter,
            fast: assets?.enemyFast,
            tank: assets?.enemyTank
        };
        const spriteAsset = assetMap[this.type];
        if (!spriteAsset?.image) {
            return false;
        }

        const { drawWidth, drawHeight, drawX, drawY } = this.getSpriteMetrics();

        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.hitFlash > 0 ? '#ffffff' : colors.enemyGlow;
        ctx.drawImage(getScaledSprite(spriteAsset, drawWidth, drawHeight), drawX, drawY);

        if (this.hitFlash > 0) {
            this.drawSpriteHitFlash(ctx, spriteAsset, drawX, drawY, drawWidth, drawHeight, 0.3);
        }

        ctx.restore();
        return true;
    }

    getSpriteMetrics() {
        const sizeMap = {
            basic: { width: 2.0, height: 2.0, offsetX: 0.55, offsetY: 0.52 },
            zigzag: { width: 1.95, height: 1.95, offsetX: 0.5, offsetY: 0.48 },
            shooter: { width: 1.9, height: 1.88, offsetX: 0.45, offsetY: 0.44 },
            fast: { width: 2.05, height: 1.72, offsetX: 0.56, offsetY: 0.34 },
            tank: { width: 1.98, height: 1.8, offsetX: 0.48, offsetY: 0.38 }
        };
        const spriteSize = sizeMap[this.type] || sizeMap.basic;

        return {
            drawWidth: this.width * spriteSize.width,
            drawHeight: this.height * spriteSize.height,
            drawX: this.x - this.width * spriteSize.offsetX,
            drawY: this.y - this.height * spriteSize.offsetY
        };
    }

    getHitboxMetrics() {
        const hitboxMap = {
            basic: { insetX: 0.13, insetY: 0.19, width: 0.77, height: 0.62 },
            zigzag: { insetX: 0.12, insetY: 0.18, width: 0.78, height: 0.64 },
            shooter: { insetX: 0.11, insetY: 0.16, width: 0.8, height: 0.68 },
            fast: { insetX: 0.14, insetY: 0.22, width: 0.75, height: 0.56 },
            tank: { insetX: 0.1, insetY: 0.14, width: 0.82, height: 0.7 }
        };

        return hitboxMap[this.type] || hitboxMap.basic;
    }

    draw(ctx, colors, assets = null) {
        const centerY = this.y + this.height / 2;
        const isHit = this.hitFlash > 0;
        const baseA = isHit ? '#ffffff' : colors.enemyMain;
        const baseB = isHit ? '#ffb4d4' : colors.enemyDark;
        const accent = isHit ? '#68e1ff' : colors.enemyAccent;

        const bodyGradient = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.y + this.height);
        bodyGradient.addColorStop(0, baseA);
        bodyGradient.addColorStop(1, baseB);

        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = colors.enemyGlow;

        const usedSprite = this.drawSprite(ctx, colors, assets);
        if (!usedSprite) {
            switch (this.type) {
                case 'basic':
                    ctx.fillStyle = bodyGradient;
                    ctx.beginPath();
                    ctx.moveTo(this.x + this.width, centerY);
                    ctx.lineTo(this.x + 28, this.y + 4);
                    ctx.lineTo(this.x + 8, this.y + 10);
                    ctx.lineTo(this.x, centerY);
                    ctx.lineTo(this.x + 8, this.y + this.height - 10);
                    ctx.lineTo(this.x + 28, this.y + this.height - 4);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'zigzag':
                    ctx.fillStyle = bodyGradient;
                    ctx.beginPath();
                    ctx.moveTo(this.x + this.width, centerY);
                    ctx.lineTo(this.x + 34, this.y + 2);
                    ctx.lineTo(this.x + 16, this.y + 12);
                    ctx.lineTo(this.x, this.y + 6);
                    ctx.lineTo(this.x + 6, centerY);
                    ctx.lineTo(this.x, this.y + this.height - 6);
                    ctx.lineTo(this.x + 16, this.y + this.height - 12);
                    ctx.lineTo(this.x + 34, this.y + this.height - 2);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'shooter':
                    ctx.fillStyle = bodyGradient;
                    ctx.beginPath();
                    ctx.moveTo(this.x + this.width, centerY);
                    ctx.lineTo(this.x + 48, this.y + 4);
                    ctx.lineTo(this.x + 10, this.y + 8);
                    ctx.lineTo(this.x, centerY - 10);
                    ctx.lineTo(this.x - 8, centerY);
                    ctx.lineTo(this.x, centerY + 10);
                    ctx.lineTo(this.x + 10, this.y + this.height - 8);
                    ctx.lineTo(this.x + 48, this.y + this.height - 4);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = accent;
                    ctx.fillRect(this.x - 8, centerY - 4, 14, 8);
                    break;

                case 'fast':
                    ctx.fillStyle = bodyGradient;
                    ctx.beginPath();
                    ctx.moveTo(this.x + this.width, centerY);
                    ctx.lineTo(this.x + 18, this.y + 2);
                    ctx.lineTo(this.x + 6, this.y + 8);
                    ctx.lineTo(this.x, centerY);
                    ctx.lineTo(this.x + 6, this.y + this.height - 8);
                    ctx.lineTo(this.x + 18, this.y + this.height - 2);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'tank':
                    ctx.fillStyle = bodyGradient;
                    ctx.beginPath();
                    ctx.moveTo(this.x + this.width, centerY);
                    ctx.lineTo(this.x + 56, this.y + 4);
                    ctx.lineTo(this.x + 20, this.y + 2);
                    ctx.lineTo(this.x, this.y + 12);
                    ctx.lineTo(this.x - 8, centerY);
                    ctx.lineTo(this.x, this.y + this.height - 12);
                    ctx.lineTo(this.x + 20, this.y + this.height - 2);
                    ctx.lineTo(this.x + 56, this.y + this.height - 4);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = colors.enemyEdge;
                    ctx.fillRect(this.x + 10, this.y + 8, 8, this.height - 16);
                    ctx.fillRect(this.x + 30, this.y + 6, 10, this.height - 12);
                    ctx.fillRect(this.x + 52, this.y + 8, 8, this.height - 16);
                    ctx.fillStyle = accent;
                    ctx.fillRect(this.x - 8, centerY - 5, 16, 10);
                    break;
            }
        
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.ellipse(this.x + this.width * 0.44, centerY, this.width * 0.12, this.height * 0.16, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();

        if (this.maxHealth > 2) {
            const barWidth = this.width * 0.7;
            const barX = this.x + this.width * 0.15;
            const barY = this.y - 10;
            const healthPercent = this.health / this.maxHealth;

            ctx.fillStyle = 'rgba(8, 18, 34, 0.7)';
            ctx.fillRect(barX, barY, barWidth, 4);
            ctx.fillStyle = colors.enemyGlow;
            ctx.fillRect(barX, barY, barWidth * healthPercent, 4);
        }
    }

    getBounds() {
        const { drawWidth, drawHeight, drawX, drawY } = this.getSpriteMetrics();
        const hitbox = this.getHitboxMetrics();

        return {
            x: drawX + drawWidth * hitbox.insetX,
            y: drawY + drawHeight * hitbox.insetY,
            width: drawWidth * hitbox.width,
            height: drawHeight * hitbox.height
        };
    }
}

export class Boss {
    constructor(x, y, level = 1, canvasWidth = 1920, canvasHeight = 1080, playBounds = null) {
        this.x = x;
        this.y = y;
        this.level = level;
        this.baseWidth = 220;
        this.baseHeight = 140;
        this.scale = 1;
        this.width = this.baseWidth;
        this.height = this.baseHeight;
        this.health = 80 + (level - 1) * 30;
        this.maxHealth = this.health;
        this.active = true;
        this.phase = 0;
        this.movePhase = 0;
        this.hitFlash = 0;

        this.attackTimer = 0;
        this.attackPattern = 0;
        this.attackPatterns = ['single', 'spread', 'burst'];

        this.targetY = y;
        this.moveTimer = 0;
        this.anchorX = x;
        this.updateViewport(canvasWidth, canvasHeight, playBounds);
    }

    updateViewport(canvasWidth, canvasHeight, playBounds = null) {
        const left = playBounds?.left ?? 0;
        const right = playBounds?.right ?? canvasWidth;
        const top = playBounds?.top ?? 80;
        const bottom = playBounds?.bottom ?? (canvasHeight - 80);
        const availableWidth = Math.max(220, right - left);
        const targetWidth = Math.min(this.baseWidth, availableWidth * 0.48);

        this.scale = Math.max(0.62, Math.min(1, targetWidth / this.baseWidth));
        this.width = this.baseWidth * this.scale;
        this.height = this.baseHeight * this.scale;
        this.anchorX = right - this.width - Math.max(26, 36 * this.scale);
        this.x = Math.min(this.x, this.anchorX + 24);
        this.y = Math.max(top, Math.min(bottom - this.height, this.y));
        this.targetY = Math.max(top, Math.min(bottom - this.height, this.targetY));
    }

    update(canvasWidth, canvasHeight, playBounds = null) {
        this.phase += 0.05;
        this.movePhase += 0.02;

        this.updateViewport(canvasWidth, canvasHeight, playBounds);

        this.moveTimer++;
        if (this.moveTimer > 120) {
            const top = playBounds?.top ?? 80;
            const bottom = playBounds?.bottom ?? (canvasHeight - 80);
            this.targetY = top + Math.random() * Math.max(48, bottom - top - this.height);
            this.moveTimer = 0;
        }

        const dy = this.targetY - this.y;
        this.y += dy * 0.02;
        this.x += (this.anchorX + Math.sin(this.movePhase) * 38 - this.x) * 0.08;

        if (this.attackTimer > 0) {
            this.attackTimer--;
        }

        if (this.hitFlash > 0) {
            this.hitFlash--;
        }
    }

    canFire() {
        return this.attackTimer <= 0;
    }

    fire(playerX, playerY) {
        if (!this.canFire()) {
            return null;
        }

        this.attackTimer = 36;
        const pattern = this.attackPatterns[this.attackPattern];
        this.attackPattern = (this.attackPattern + 1) % this.attackPatterns.length;

        const centerX = this.x - 10 * this.scale;
        const centerY = this.y + this.height / 2;

        switch (pattern) {
            case 'single':
                return {
                    type: 'single',
                    x: centerX,
                    y: centerY,
                    targetX: playerX,
                    targetY: playerY
                };

            case 'spread':
                return {
                    type: 'spread',
                    x: centerX,
                    y: centerY,
                    targetX: playerX,
                    targetY: playerY,
                    count: 5,
                    spread: 0.16
                };

            case 'burst':
                return {
                    type: 'burst',
                    x: centerX,
                    y: centerY,
                    targetX: playerX,
                    targetY: playerY,
                    count: 6,
                    delay: 4
                };
        }

        return null;
    }

    takeDamage(amount) {
        this.health -= amount;
        this.hitFlash = 6;

        if (this.health <= 0) {
            this.active = false;
            return true;
        }

        return false;
    }

    drawSpriteHitFlash(ctx, asset, drawX, drawY, drawWidth, drawHeight, alpha = 0.26) {
        if (!asset?.image) {
            return;
        }

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = alpha;
        if ('filter' in ctx) {
            ctx.filter = 'brightness(2.45) saturate(0.12)';
        }
        ctx.drawImage(
            asset.image,
            asset.crop.x,
            asset.crop.y,
            asset.crop.width,
            asset.crop.height,
            drawX,
            drawY,
            drawWidth,
            drawHeight
        );
        ctx.restore();
    }

    draw(ctx, colors, assets = null) {
        const bossAsset = assets?.bossDreadnought;
        if (bossAsset?.image) {
            const { drawWidth, drawHeight, drawX, drawY } = this.getSpriteMetrics();
            const coreX = drawX + drawWidth * 0.37;
            const coreY = drawY + drawHeight * 0.5;

            ctx.save();
            ctx.shadowBlur = 34;
            ctx.shadowColor = colors.bossGlow;
            ctx.drawImage(getScaledSprite(bossAsset, drawWidth, drawHeight), drawX, drawY);

            if (this.hitFlash > 0) {
                this.drawSpriteHitFlash(ctx, bossAsset, drawX, drawY, drawWidth, drawHeight, 0.26);
            }

            const coreRadius = 22 * this.scale + Math.sin(this.phase * 2.6) * (4 * this.scale);
            const coreGradient = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, 34 * this.scale);
            coreGradient.addColorStop(0, '#ffffff');
            coreGradient.addColorStop(0.45, colors.bossGlow);
            coreGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = coreGradient;
            ctx.beginPath();
            ctx.arc(coreX, coreY, coreRadius, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = colors.bossGlow;
            ctx.lineWidth = 2.2 * this.scale;
            ctx.beginPath();
            ctx.arc(coreX, coreY, (30 + Math.sin(this.phase) * 3) * this.scale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        const isHit = this.hitFlash > 0;
        const bodyGradient = ctx.createLinearGradient(0, 0, this.baseWidth, this.baseHeight);
        bodyGradient.addColorStop(0, isHit ? '#ffffff' : colors.bossCore);
        bodyGradient.addColorStop(0.5, isHit ? '#ffc4d6' : colors.bossMid);
        bodyGradient.addColorStop(1, isHit ? '#f04b87' : colors.bossDark);

        const centerX = this.baseWidth * 0.42;
        const centerY = this.baseHeight * 0.5;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.shadowBlur = 34;
        ctx.shadowColor = colors.bossGlow;

        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
        ctx.moveTo(this.baseWidth, centerY);
        ctx.lineTo(140, 10);
        ctx.lineTo(86, 0);
        ctx.lineTo(20, 28);
        ctx.lineTo(-32, 22);
        ctx.lineTo(-54, centerY);
        ctx.lineTo(-32, this.baseHeight - 22);
        ctx.lineTo(20, this.baseHeight - 28);
        ctx.lineTo(86, this.baseHeight);
        ctx.lineTo(140, this.baseHeight - 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = colors.bossAccent;
        ctx.beginPath();
        ctx.moveTo(24, centerY);
        ctx.lineTo(-10, 26);
        ctx.lineTo(-22, centerY);
        ctx.lineTo(-10, this.baseHeight - 26);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = colors.bossEdge;
        ctx.fillRect(18, 18, 16, this.baseHeight - 36);
        ctx.fillRect(58, 12, 18, this.baseHeight - 24);
        ctx.fillRect(110, 16, 16, this.baseHeight - 32);

        const coreRadius = 18 + Math.sin(this.phase * 2.6) * 4;
        const coreGradient = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, 26);
        coreGradient.addColorStop(0, '#ffffff');
        coreGradient.addColorStop(0.45, colors.bossGlow);
        coreGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = coreGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = colors.bossGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 28 + Math.sin(this.phase) * 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    getBounds() {
        const { drawWidth, drawHeight, drawX, drawY } = this.getSpriteMetrics();
        const hitbox = this.getHitboxMetrics();

        return {
            x: drawX + drawWidth * hitbox.insetX,
            y: drawY + drawHeight * hitbox.insetY,
            width: drawWidth * hitbox.width,
            height: drawHeight * hitbox.height
        };
    }

    getSpriteMetrics() {
        return {
            drawWidth: this.width * 2.55,
            drawHeight: this.height * 1.72,
            drawX: this.x - this.width * 0.68,
            drawY: this.y - this.height * 0.36
        };
    }

    getHitboxMetrics() {
        return {
            insetX: 0.12,
            insetY: 0.12,
            width: 0.78,
            height: 0.76
        };
    }
}

export class EnemyManager {
    constructor() {
        this.enemies = [];
        this.boss = null;
        this.spawnTimer = 0;
        this.waveNumber = 0;
        this.difficulty = 1;
        this.pendingWave = [];
        this.waveActive = false;
        this.spawnGap = 18;
        this.maxActiveEnemies = 4;
    }

    setDifficulty(level) {
        this.difficulty = level;
    }

    update(playerY, canvasWidth, canvasHeight, playBounds = null) {
        if (this.spawnTimer > 0) {
            this.spawnTimer--;
        }

        if (!this.boss && this.pendingWave.length > 0 && this.enemies.length < this.maxActiveEnemies && this.spawnTimer <= 0) {
            this.spawnNextQueuedEnemy(canvasWidth, canvasHeight, playBounds);
            this.spawnTimer = this.spawnGap;
        }

        this.enemies.forEach((enemy) => enemy.update(playerY, canvasHeight, playBounds));
        this.enemies = this.enemies.filter((enemy) => enemy.active);

        if (this.boss) {
            this.boss.update(canvasWidth, canvasHeight, playBounds);
            if (!this.boss.active) {
                this.boss = null;
            }
        }
    }

    startWave(config, canvasWidth, canvasHeight, playBounds = null) {
        const totalEnemies = Math.max(1, config?.totalEnemies || 1);
        const types = config?.types?.length ? config.types : this.getEnemyTypes();
        const enemies = Array.isArray(config?.enemies)
            ? [...config.enemies]
            : Array.from({ length: totalEnemies }, () => types[Math.floor(Math.random() * types.length)]);

        this.waveNumber++;
        this.waveActive = true;
        this.pendingWave = enemies;
        this.maxActiveEnemies = Math.max(1, config?.maxActive || this.maxActiveEnemies);
        this.spawnGap = Math.max(8, config?.spawnGap || Math.max(12, 22 - this.difficulty));
        this.spawnTimer = 0;

        this.spawnNextQueuedEnemy(canvasWidth, canvasHeight, playBounds);
    }

    spawnNextQueuedEnemy(canvasWidth, canvasHeight, playBounds = null) {
        if (this.pendingWave.length === 0) {
            return null;
        }

        const top = playBounds?.top ?? 80;
        const bottom = playBounds?.bottom ?? (canvasHeight - 80);
        const right = playBounds?.right ?? canvasWidth;
        const type = this.pendingWave.shift();
        const enemy = new Enemy(right + 120 + Math.random() * 80, top, type);
        enemy.y = top + Math.random() * Math.max(32, bottom - top - enemy.height);
        this.enemies.push(enemy);
        return enemy;
    }

    getEnemyTypes() {
        const types = ['basic'];

        if (this.difficulty >= 2) types.push('zigzag');
        if (this.difficulty >= 3) types.push('shooter');
        if (this.difficulty >= 4) types.push('fast');
        if (this.difficulty >= 5) types.push('tank');

        return types;
    }

    spawnBoss(canvasWidth, canvasHeight, level, playBounds = null) {
        const top = playBounds?.top ?? 80;
        const bottom = playBounds?.bottom ?? (canvasHeight - 80);
        const right = playBounds?.right ?? canvasWidth;
        this.pendingWave = [];
        this.waveActive = false;
        this.spawnTimer = 0;
        this.boss = new Boss(right + 80, top + (bottom - top) / 2 - 70, level, canvasWidth, canvasHeight, playBounds);
    }

    resize(canvasWidth, canvasHeight, playBounds = null) {
        this.enemies.forEach((enemy) => {
            const minY = playBounds?.top ?? 55;
            const maxY = Math.max(minY, (playBounds?.bottom ?? (canvasHeight - 55)) - enemy.height);
            enemy.y = Math.max(minY, Math.min(maxY, enemy.y));
        });

        if (this.boss) {
            this.boss.updateViewport(canvasWidth, canvasHeight, playBounds);
        }
    }

    hasBoss() {
        return this.boss !== null;
    }

    hasPendingWave() {
        return this.pendingWave.length > 0;
    }

    isWaveComplete() {
        return this.waveActive && this.pendingWave.length === 0 && this.enemies.length === 0;
    }

    finishWave() {
        this.waveActive = false;
        this.pendingWave = [];
        this.spawnTimer = 0;
    }

    isBattlefieldClear() {
        return this.enemies.length === 0 && this.pendingWave.length === 0 && this.boss === null;
    }

    clear() {
        this.enemies = [];
        this.boss = null;
        this.spawnTimer = 0;
        this.waveNumber = 0;
        this.pendingWave = [];
        this.waveActive = false;
    }

    draw(ctx, colors, assets = null) {
        this.enemies.forEach((enemy) => enemy.draw(ctx, colors, assets));
        if (this.boss) {
            this.boss.draw(ctx, colors, assets);
        }
    }
}
