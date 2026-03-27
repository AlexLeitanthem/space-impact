import { getScaledSprite } from './asset-utils.js';

// Bullet system for player and enemy projectiles
export class Bullet {
    constructor(x, y, speedX, speedY, isEnemy = false, damage = 1, size = 6) {
        this.x = x;
        this.y = y;
        this.speedX = speedX;
        this.speedY = speedY;
        this.isEnemy = isEnemy;
        this.damage = damage;
        this.size = size;
        this.active = true;
        this.trail = [];
    }

    update(bounds = null) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 6) {
            this.trail.shift();
        }

        this.x += this.speedX;
        this.y += this.speedY;

        const maxWidth = bounds?.width ?? 1920;
        const maxHeight = bounds?.height ?? 1080;
        if (this.x < -60 || this.x > maxWidth + 60 || this.y < -60 || this.y > maxHeight + 60) {
            this.active = false;
        }
    }

    drawSprite(ctx, colors, assets) {
        const spriteAsset = this.isEnemy ? assets?.enemyBullet : assets?.playerBullet;
        if (!spriteAsset?.image) {
            return false;
        }

        const angle = Math.atan2(this.speedY, this.speedX || (this.isEnemy ? -1 : 1));
        const drawWidth = Math.max(this.isEnemy ? 34 : 38, this.size * (this.isEnemy ? 5.4 : 5.8));
        const drawHeight = Math.max(10, this.size * (this.isEnemy ? 1.9 : 1.7));

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(angle);
        ctx.globalCompositeOperation = 'screen';
        ctx.shadowBlur = this.isEnemy ? 20 : 22;
        ctx.shadowColor = this.isEnemy ? colors.enemyShotGlow : colors.playerGlow;
        const sprite = getScaledSprite(spriteAsset, drawWidth, drawHeight);
        ctx.drawImage(sprite, -sprite.width * 0.56, -sprite.height * 0.5);
        ctx.restore();
        return true;
    }

    draw(ctx, colors, assets = null) {
        if (this.drawSprite(ctx, colors, assets)) {
            return;
        }

        ctx.save();

        const tailLength = this.isEnemy ? 18 : 28;
        const tailX = this.x - this.speedX * 0.9;
        const tailY = this.y - this.speedY * 0.9;
        const gradient = ctx.createLinearGradient(this.x, this.y, tailX, tailY);
        const primary = this.isEnemy ? colors.enemyShotCore : colors.playerCore;
        const secondary = this.isEnemy ? colors.enemyShotGlow : colors.playerGlow;

        gradient.addColorStop(0, primary);
        gradient.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = this.size;
        ctx.lineCap = 'round';
        ctx.shadowBlur = this.isEnemy ? 18 : 22;
        ctx.shadowColor = secondary;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(
            this.x - Math.sign(this.speedX || 1) * tailLength,
            this.y - this.speedY * 1.2
        );
        ctx.stroke();

        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x - this.size * 0.5,
            y: this.y - this.size * 0.5,
            width: this.size,
            height: this.size
        };
    }
}

export class BulletManager {
    constructor() {
        this.bullets = [];
        this.bounds = {
            width: 1920,
            height: 1080
        };
    }

    add(bullet) {
        this.bullets.push(bullet);
        return bullet;
    }

    createPlayerBullet(configOrX, y) {
        if (typeof configOrX === 'object') {
            const config = configOrX;
            return this.add(
                new Bullet(
                    config.x,
                    config.y,
                    config.speedX ?? 14,
                    config.speedY ?? 0,
                    false,
                    config.damage ?? 1,
                    config.size ?? 6
                )
            );
        }

        return this.add(new Bullet(configOrX, y, 14, 0, false, 1, 6));
    }

    createEnemyBullet(x, y, targetX, targetY, speed = 5) {
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.hypot(dx, dy) || 1;
        const speedX = (dx / distance) * speed;
        const speedY = (dy / distance) * speed;

        return this.add(new Bullet(x, y, speedX, speedY, true, 1, 7));
    }

    update() {
        this.bullets.forEach((bullet) => bullet.update(this.bounds));
        this.bullets = this.bullets.filter((bullet) => bullet.active);
    }

    draw(ctx, colors, assets = null) {
        this.bullets.forEach((bullet) => bullet.draw(ctx, colors, assets));
    }

    getPlayerBullets() {
        return this.bullets.filter((bullet) => !bullet.isEnemy);
    }

    getEnemyBullets() {
        return this.bullets.filter((bullet) => bullet.isEnemy);
    }

    setBounds(width, height) {
        this.bounds = {
            width,
            height
        };
    }

    clear() {
        this.bullets = [];
    }
}
