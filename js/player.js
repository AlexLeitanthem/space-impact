import { getScaledSprite } from './asset-utils.js';

// Player spaceship class
export class Player {
    constructor(x, y, canvasHeight) {
        this.x = x;
        this.y = y;
        this.canvasHeight = canvasHeight;
        this.width = 78;
        this.height = 38;
        this.speed = 8;
        this.minY = 70;
        this.maxY = canvasHeight - this.height - 70;
        this.health = 100;
        this.maxHealth = 100;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 60;

        this.fireRate = 7;
        this.fireTimer = 0;
        this.bulletDamage = 1;
        this.bulletSpeed = 15;
        this.bulletSize = 7;
        this.shotCount = 1;
        this.baseSpreadCount = 1;
        this.spreadAngle = 0.14;

        this.enginePhase = 0;
        this.hitFlash = 0;

        this.spreadShot = false;
        this.spreadShotTimer = 0;
        this.rapidFire = false;
        this.rapidFireTimer = 0;

        this.regenInterval = 0;
        this.regenAmount = 0;
        this.regenCapRatio = 0;
        this.regenTimer = 0;
        this.damageCooldownTimer = 0;
    }

    setVerticalBounds(top, bottom) {
        this.minY = top;
        this.maxY = Math.max(top, bottom - this.height);
        this.y = Math.max(this.minY, Math.min(this.maxY, this.y));
    }

    update(input) {
        this.y += input.getMoveAxis() * this.speed;
        this.y = Math.max(this.minY, Math.min(this.maxY, this.y));

        if (this.fireTimer > 0) {
            this.fireTimer--;
        }

        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }

        if (this.hitFlash > 0) {
            this.hitFlash--;
        }

        if (this.damageCooldownTimer > 0) {
            this.damageCooldownTimer--;
        }

        if (this.spreadShot) {
            this.spreadShotTimer--;
            if (this.spreadShotTimer <= 0) {
                this.spreadShot = false;
            }
        }

        if (this.rapidFire) {
            this.rapidFireTimer--;
            if (this.rapidFireTimer <= 0) {
                this.rapidFire = false;
            }
        }

        if (
            this.regenInterval > 0 &&
            this.regenAmount > 0 &&
            this.damageCooldownTimer <= 0 &&
            this.health < this.maxHealth * this.regenCapRatio
        ) {
            this.regenTimer--;
            if (this.regenTimer <= 0) {
                const regenCap = this.maxHealth * this.regenCapRatio;
                this.health = Math.min(regenCap, this.health + this.regenAmount);
                this.regenTimer = this.regenInterval;
            }
        } else if (this.regenInterval > 0) {
            this.regenTimer = this.regenInterval;
        }

        this.enginePhase += 0.22;
    }

    canFire() {
        return this.fireTimer <= 0;
    }

    getGunOffsets() {
        if (this.shotCount <= 1) {
            return [0];
        }

        return [-8, 8];
    }

    createProjectile(offsetY, angle) {
        return {
            x: this.x + this.width - 4,
            y: this.y + this.height / 2 + offsetY,
            speedX: Math.cos(angle) * this.bulletSpeed,
            speedY: Math.sin(angle) * this.bulletSpeed,
            damage: this.bulletDamage,
            size: this.bulletSize
        };
    }

    fire() {
        if (!this.canFire()) {
            return null;
        }

        const rate = this.rapidFire ? this.fireRate / 1.8 : this.fireRate;
        this.fireTimer = Math.max(2, rate);

        const shots = [];
        const gunOffsets = this.getGunOffsets();
        const spreadCount = this.baseSpreadCount + (this.spreadShot ? 2 : 0);
        const spreadAngle = this.spreadShot ? this.spreadAngle + 0.03 : this.spreadAngle;

        gunOffsets.forEach((offsetY) => {
            if (spreadCount <= 1) {
                shots.push(this.createProjectile(offsetY, 0));
                return;
            }

            for (let i = 0; i < spreadCount; i++) {
                const angleOffset = (i - (spreadCount - 1) / 2) * spreadAngle;
                shots.push(this.createProjectile(offsetY, angleOffset));
            }
        });

        return shots;
    }

    takeDamage(amount) {
        if (this.invincible) {
            return false;
        }

        this.health -= amount;
        this.hitFlash = 10;
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;
        this.damageCooldownTimer = 240;
        this.regenTimer = this.regenInterval;

        if (this.health <= 0) {
            this.health = 0;
            return true;
        }

        return false;
    }

    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }

    activateSpreadShot(duration = 600) {
        this.spreadShot = true;
        this.spreadShotTimer = duration;
    }

    activateRapidFire(duration = 600) {
        this.rapidFire = true;
        this.rapidFireTimer = duration;
    }

    drawSpriteHitFlash(ctx, asset, drawX, drawY, drawWidth, drawHeight, alpha = 0.35) {
        if (!asset?.image) {
            return;
        }

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = alpha;
        if ('filter' in ctx) {
            ctx.filter = 'brightness(2.35) saturate(0.15)';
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

    drawPlayerSprite(ctx, colors, assets) {
        const shipAsset = assets?.playerShip;
        const flameAsset = assets?.playerFlame;
        const muzzleAsset = assets?.muzzleFlash;
        const drawWidth = this.width * 1.9;
        const drawHeight = this.height * 1.95;
        const drawX = this.x - this.width * 0.58;
        const drawY = this.y - this.height * 0.5;
        const flameWidth = drawWidth * (0.78 + Math.sin(this.enginePhase * 2) * 0.08);
        const flameHeight = drawHeight * 0.78;
        const flameX = drawX - flameWidth * 0.3;
        const flameY = this.y + this.height * 0.5 - flameHeight * 0.5;
        const muzzleVisible = this.fireTimer > 0 && this.fireTimer >= Math.max(1, Math.max(2, Math.floor(this.rapidFire ? this.fireRate / 1.8 : this.fireRate)) - 1);

        if (flameAsset?.image) {
            const flameSprite = getScaledSprite(flameAsset, flameWidth, flameHeight);
            ctx.save();
            ctx.globalAlpha = 0.74 + Math.sin(this.enginePhase * 1.8) * 0.16;
            ctx.globalCompositeOperation = 'screen';
            ctx.shadowBlur = 26;
            ctx.shadowColor = colors.playerGlow;
            ctx.drawImage(flameSprite, flameX, flameY);
            ctx.restore();
        }

        if (!shipAsset?.image) {
            return false;
        }

        ctx.save();
        ctx.shadowBlur = this.hitFlash > 0 ? 30 : 22;
        ctx.shadowColor = this.hitFlash > 0 ? '#ffffff' : colors.playerGlow;
        ctx.drawImage(getScaledSprite(shipAsset, drawWidth, drawHeight), drawX, drawY);

        if (muzzleVisible && muzzleAsset?.image) {
            const muzzleWidth = drawWidth * 0.38;
            const muzzleHeight = drawHeight * 0.5;
            const muzzleX = this.x + this.width * 0.82;
            const muzzleY = this.y + this.height * 0.5 - muzzleHeight * 0.5;

            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = 0.9;
            ctx.shadowBlur = 18;
            ctx.shadowColor = colors.playerAccent;
            ctx.drawImage(getScaledSprite(muzzleAsset, muzzleWidth, muzzleHeight), muzzleX, muzzleY);
            ctx.restore();
        }

        if (this.hitFlash > 0) {
            this.drawSpriteHitFlash(ctx, shipAsset, drawX, drawY, drawWidth, drawHeight, 0.36);
        }

        if (this.shotCount > 1) {
            ctx.fillStyle = colors.playerGlow;
            ctx.shadowBlur = 18;
            ctx.shadowColor = colors.playerGlow;
            ctx.fillRect(this.x + this.width * 0.72, this.y + 7, 10, 5);
            ctx.fillRect(this.x + this.width * 0.72, this.y + this.height - 12, 10, 5);
        }

        if (this.baseSpreadCount > 1 || this.spreadShot) {
            ctx.fillStyle = colors.playerAccent;
            ctx.shadowBlur = 12;
            ctx.shadowColor = colors.playerAccent;
            ctx.fillRect(this.x + this.width * 0.84, this.y + 6, 8, 4);
            ctx.fillRect(this.x + this.width * 0.84, this.y + this.height - 10, 8, 4);
        }

        ctx.restore();
        return true;
    }

    drawVectorShip(ctx, colors) {
        if (this.invincible && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            return;
        }

        const bodyGradient = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.y + this.height);
        bodyGradient.addColorStop(0, this.hitFlash > 0 ? '#ffffff' : colors.playerLight);
        bodyGradient.addColorStop(0.45, this.hitFlash > 0 ? '#b3e8ff' : colors.playerMid);
        bodyGradient.addColorStop(1, this.hitFlash > 0 ? '#4f8cff' : colors.playerDark);

        const glowColor = this.hitFlash > 0 ? '#ffffff' : colors.playerGlow;
        const centerX = this.x + this.width * 0.52;
        const centerY = this.y + this.height * 0.5;

        ctx.save();
        ctx.shadowBlur = 22;
        ctx.shadowColor = glowColor;

        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
        ctx.moveTo(this.x + 4, centerY);
        ctx.lineTo(this.x + 22, this.y + 6);
        ctx.lineTo(this.x + 52, this.y + 8);
        ctx.lineTo(this.x + this.width, centerY);
        ctx.lineTo(this.x + 52, this.y + this.height - 8);
        ctx.lineTo(this.x + 22, this.y + this.height - 6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = colors.playerEdge;
        ctx.beginPath();
        ctx.moveTo(this.x + 14, centerY);
        ctx.lineTo(this.x + 6, this.y + 4);
        ctx.lineTo(this.x + 26, this.y + 11);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(this.x + 14, centerY);
        ctx.lineTo(this.x + 6, this.y + this.height - 4);
        ctx.lineTo(this.x + 26, this.y + this.height - 11);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = colors.playerPanel;
        ctx.beginPath();
        ctx.moveTo(this.x + 26, centerY - 5);
        ctx.lineTo(this.x + 46, this.y + 11);
        ctx.lineTo(this.x + 60, centerY - 2);
        ctx.lineTo(this.x + 46, this.y + this.height - 11);
        ctx.lineTo(this.x + 26, centerY + 5);
        ctx.closePath();
        ctx.fill();

        const canopyGradient = ctx.createLinearGradient(this.x + 26, this.y + 10, this.x + 50, this.y + 26);
        canopyGradient.addColorStop(0, 'rgba(255,255,255,0.95)');
        canopyGradient.addColorStop(1, 'rgba(104,225,255,0.25)');
        ctx.fillStyle = canopyGradient;
        ctx.beginPath();
        ctx.moveTo(this.x + 28, centerY);
        ctx.quadraticCurveTo(this.x + 38, this.y + 10, this.x + 50, centerY);
        ctx.quadraticCurveTo(this.x + 38, this.y + this.height - 10, this.x + 28, centerY);
        ctx.fill();

        ctx.fillStyle = colors.playerAccent;
        ctx.fillRect(this.x + 40, this.y + 10, 4, this.height - 20);

        if (this.shotCount > 1) {
            ctx.fillStyle = colors.playerGlow;
            ctx.fillRect(this.x + 54, this.y + 8, 9, 5);
            ctx.fillRect(this.x + 54, this.y + this.height - 13, 9, 5);
        }

        if (this.baseSpreadCount > 1 || this.spreadShot) {
            ctx.fillStyle = colors.playerAccent;
            ctx.fillRect(this.x + 62, this.y + 7, 8, 4);
            ctx.fillRect(this.x + 62, this.y + this.height - 11, 8, 4);
        }

        const flameScale = 12 + Math.sin(this.enginePhase * 2) * 4;
        const flameGradient = ctx.createLinearGradient(this.x - flameScale, centerY, this.x + 4, centerY);
        flameGradient.addColorStop(0, 'rgba(255, 96, 76, 0)');
        flameGradient.addColorStop(0.2, colors.engineHot);
        flameGradient.addColorStop(1, colors.engineCool);

        ctx.fillStyle = flameGradient;
        ctx.beginPath();
        ctx.moveTo(this.x + 6, centerY);
        ctx.lineTo(this.x - flameScale, centerY - 6);
        ctx.lineTo(this.x - flameScale * 0.5, centerY);
        ctx.lineTo(this.x - flameScale, centerY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    draw(ctx, colors, assets = null) {
        if (this.invincible && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            return;
        }

        if (this.drawPlayerSprite(ctx, colors, assets)) {
            return;
        }

        this.drawVectorShip(ctx, colors);
    }

    getBounds() {
        return {
            x: this.x + 10,
            y: this.y + 4,
            width: this.width - 16,
            height: this.height - 8
        };
    }
}
