// Bullet system for player and enemy projectiles
export class Bullet {
    constructor(x, y, speedX, speedY, isEnemy = false, damage = 1, size = 4) {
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
    }

    draw(ctx, colors) {
        ctx.fillStyle = colors.dark;
        this.trail.forEach((pos, index) => {
            ctx.globalAlpha = ((index + 1) / this.trail.length) * 0.5;
            ctx.fillRect(pos.x - this.size / 2, pos.y - this.size / 2, this.size, this.size);
        });
        ctx.globalAlpha = 1;

        ctx.fillStyle = this.isEnemy ? colors.light : colors.darkest;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);

        ctx.fillStyle = this.isEnemy ? colors.lightest : colors.dark;
        ctx.fillRect(this.x - this.size / 4, this.y - this.size / 4, this.size / 2, this.size / 2);
    }

    getBounds() {
        return {
            x: this.x - this.size / 2,
            y: this.y - this.size / 2,
            width: this.size,
            height: this.size
        };
    }
}

export class ChargeBullet extends Bullet {
    constructor(x, y, chargeLevel) {
        const size = 6 + chargeLevel * 2;
        const speed = 8;
        const damage = 1 + chargeLevel;
        super(x, y, speed, 0, false, damage, size);
        this.chargeLevel = chargeLevel;
        this.pulsePhase = 0;
    }

    update() {
        super.update();
        this.pulsePhase += 0.2;
    }

    draw(ctx, colors) {
        const pulse = Math.sin(this.pulsePhase) * 2;
        const drawSize = this.size + pulse;

        ctx.fillStyle = colors.dark;
        ctx.fillRect(
            this.x - drawSize / 2 - 2,
            this.y - drawSize / 2 - 2,
            drawSize + 4,
            drawSize + 4
        );

        ctx.fillStyle = colors.darkest;
        ctx.fillRect(this.x - drawSize / 2, this.y - drawSize / 2, drawSize, drawSize);

        ctx.fillStyle = colors.light;
        ctx.fillRect(this.x - drawSize / 4, this.y - drawSize / 4, drawSize / 2, drawSize / 2);
    }
}

export class BulletManager {
    constructor() {
        this.bullets = [];
    }

    add(bullet) {
        this.bullets.push(bullet);
        return bullet;
    }

    createPlayerBullet(x, y) {
        return this.add(new Bullet(x, y, 8, 0, false, 1, 4));
    }

    createChargeBullet(x, y, chargeLevel) {
        return this.add(new ChargeBullet(x, y, chargeLevel));
    }

    createEnemyBullet(x, y, targetX, targetY, speed = 4) {
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.hypot(dx, dy) || 1;
        const speedX = (dx / distance) * speed;
        const speedY = (dy / distance) * speed;

        return this.add(new Bullet(x, y, speedX, speedY, true, 1, 5));
    }

    createSpreadBullets(x, y, count = 3, spread = 0.3) {
        const bullets = [];

        for (let i = 0; i < count; i++) {
            const angleOffset = (i - (count - 1) / 2) * spread;
            const speedX = Math.cos(angleOffset) * 8;
            const speedY = Math.sin(angleOffset) * 8;

            bullets.push(this.add(new Bullet(x, y, speedX, speedY, false, 1, 4)));
        }

        return bullets;
    }

    update() {
        this.bullets.forEach((bullet) => bullet.update());
        this.bullets = this.bullets.filter((bullet) => bullet.active);
    }

    draw(ctx, colors) {
        this.bullets.forEach((bullet) => bullet.draw(ctx, colors));
    }

    getPlayerBullets() {
        return this.bullets.filter((bullet) => !bullet.isEnemy);
    }

    getEnemyBullets() {
        return this.bullets.filter((bullet) => bullet.isEnemy);
    }

    clear() {
        this.bullets = [];
    }

    get count() {
        return this.bullets.length;
    }
}
