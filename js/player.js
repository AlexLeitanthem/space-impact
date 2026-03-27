// Player spaceship class
export class Player {
    constructor(x, y, canvasHeight) {
        this.x = x;
        this.y = y;
        this.canvasHeight = canvasHeight;
        this.width = 40;
        this.height = 24;
        this.speed = 5;
        this.health = 100;
        this.maxHealth = 100;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 60;

        this.fireRate = 8;
        this.fireTimer = 0;

        this.enginePhase = 0;
        this.hitFlash = 0;

        this.spreadShot = false;
        this.spreadShotTimer = 0;
        this.rapidFire = false;
        this.rapidFireTimer = 0;
    }

    update(input) {
        this.y += input.getMoveAxis() * this.speed;

        const minY = 30;
        const maxY = this.canvasHeight - this.height - 10;
        this.y = Math.max(minY, Math.min(maxY, this.y));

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

        this.enginePhase += 0.3;
    }

    canFire() {
        return this.fireTimer <= 0;
    }

    fire() {
        if (!this.canFire()) {
            return null;
        }

        const rate = this.rapidFire ? this.fireRate / 2 : this.fireRate;
        this.fireTimer = rate;

        return {
            x: this.x + this.width,
            y: this.y + this.height / 2,
            spread: this.spreadShot
        };
    }

    takeDamage(amount) {
        if (this.invincible) {
            return false;
        }

        this.health -= amount;
        this.hitFlash = 10;
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;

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

    draw(ctx, colors) {
        const { x, y, width, height } = this;

        if (this.invincible && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            return;
        }

        const mainColor = this.hitFlash > 0 ? colors.lightest : colors.darkest;
        const accentColor = this.hitFlash > 0 ? colors.light : colors.dark;

        ctx.fillStyle = mainColor;

        ctx.fillRect(x + 8, y + 4, 24, 16);
        ctx.fillRect(x + 28, y + 8, 12, 8);
        ctx.fillRect(x + 24, y + 6, 8, 12);

        ctx.fillStyle = accentColor;
        ctx.fillRect(x + 20, y + 8, 8, 8);

        ctx.fillStyle = mainColor;
        ctx.fillRect(x + 4, y, 16, 6);
        ctx.fillRect(x, y + 2, 8, 4);
        ctx.fillRect(x + 4, y + 18, 16, 6);
        ctx.fillRect(x, y + 18, 8, 4);

        ctx.fillStyle = accentColor;
        ctx.fillRect(x, y + 8, 8, 8);

        ctx.fillStyle = colors.light;
        if (this.enginePhase % 2 < 1) {
            ctx.fillRect(x - 6, y + 10, 6, 4);
            ctx.fillRect(x - 4, y + 9, 4, 6);
        } else {
            ctx.fillRect(x - 8, y + 10, 8, 4);
            ctx.fillRect(x - 6, y + 9, 6, 6);
        }

        if (this.spreadShot) {
            ctx.fillStyle = colors.dark;
            ctx.fillRect(x + 30, y + 4, 4, 3);
            ctx.fillRect(x + 30, y + 17, 4, 3);
        }

        if (this.rapidFire) {
            ctx.fillStyle = colors.darkest;
            ctx.fillRect(x + 32, y + 10, 6, 4);
        }
    }

    getBounds() {
        return {
            x: this.x + 4,
            y: this.y + 2,
            width: this.width - 8,
            height: this.height - 4
        };
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.health = this.maxHealth;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.hitFlash = 0;
        this.fireTimer = 0;
        this.spreadShot = false;
        this.spreadShotTimer = 0;
        this.rapidFire = false;
        this.rapidFireTimer = 0;
    }
}
