import { getScaledSprite } from './asset-utils.js';

// Collision detection system
export class CollisionManager {
    constructor() {
        this.particles = [];
    }

    checkCollision(rect1, rect2) {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y
        );
    }

    checkPlayerBulletsVsEnemies(bullets, enemies, boss, sound) {
        const events = [];
        const playerBullets = bullets.getPlayerBullets();

        playerBullets.forEach((bullet) => {
            const bulletBounds = bullet.getBounds();

            enemies.forEach((enemy) => {
                if (!enemy.active || !bullet.active) {
                    return;
                }

                if (!this.checkCollision(bulletBounds, enemy.getBounds())) {
                    return;
                }

                bullet.active = false;
                const destroyed = enemy.takeDamage(bullet.damage);

                events.push({
                    type: 'enemy',
                    destroyed,
                    x: enemy.x + enemy.width / 2,
                    y: enemy.y + enemy.height / 2,
                    baseScore: enemy.score,
                    damage: bullet.damage
                });

                if (destroyed) {
                    this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width, '#ff7c63');
                    sound.playExplosion();
                } else {
                    this.createHitBurst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#68e1ff');
                    sound.playHit();
                }
            });

            if (!boss || !boss.active || !bullet.active) {
                return;
            }

            if (!this.checkCollision(bulletBounds, boss.getBounds())) {
                return;
            }

            bullet.active = false;
            const destroyed = boss.takeDamage(bullet.damage);

            events.push({
                type: 'boss',
                destroyed,
                x: boss.x + boss.width / 2,
                y: boss.y + boss.height / 2,
                baseScore: 1000,
                damage: bullet.damage
            });

            if (destroyed) {
                this.createBigExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2);
                sound.playExplosion();
            } else {
                this.createHitBurst(boss.x + boss.width / 2, boss.y + boss.height / 2, '#ff84c5');
                sound.playHit();
            }
        });

        return events;
    }

    checkEnemyBulletsVsPlayer(bullets, player) {
        const enemyBullets = bullets.getEnemyBullets();
        const playerBounds = player.getBounds();
        const hits = [];

        enemyBullets.forEach((bullet) => {
            if (!bullet.active) {
                return;
            }

            if (!this.checkCollision(bullet.getBounds(), playerBounds)) {
                return;
            }

            bullet.active = false;
            hits.push(bullet);
        });

        return hits;
    }

    checkEnemiesVsPlayer(enemies, boss, player, sound) {
        const playerBounds = player.getBounds();
        let hit = false;

        enemies.forEach((enemy) => {
            if (!enemy.active) {
                return;
            }

            if (!this.checkCollision(enemy.getBounds(), playerBounds)) {
                return;
            }

            hit = true;
            enemy.active = false;
            this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width, '#ff9966');
            sound.playExplosion();
        });

        if (boss && boss.active && this.checkCollision(boss.getBounds(), playerBounds)) {
            hit = true;
        }

        return hit;
    }

    createExplosion(x, y, size = 40, color = '#ff7c63') {
        const particleCount = Math.max(8, Math.floor(size / 4));

        this.particles.push({
            type: 'flash',
            spriteKey: 'explosionFlash',
            x,
            y,
            size: size * 1.4,
            life: 16,
            maxLife: 16,
            grow: 1.04,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.12
        });

        this.particles.push({
            type: 'ring',
            x,
            y,
            radius: 12,
            growth: 2.4,
            life: 22,
            maxLife: 22,
            lineWidth: 4,
            color
        });

        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.35;
            const speed = 2 + Math.random() * (size / 18);

            this.particles.push({
                type: 'spark',
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 5,
                life: 18 + Math.random() * 12,
                maxLife: 30,
                color,
                glow: '#ffd8b3'
            });
        }
    }

    createBigExplosion(x, y) {
        this.createExplosion(x, y, 120, '#ff6f91');
        this.createExplosion(x - 40, y + 18, 90, '#ffb86b');
        this.createExplosion(x + 30, y - 24, 84, '#68e1ff');

        this.particles.push({
            type: 'ring',
            x,
            y,
            radius: 18,
            growth: 4.6,
            life: 28,
            maxLife: 28,
            lineWidth: 6,
            color: '#ffffff'
        });

        this.particles.push({
            type: 'flash',
            spriteKey: 'explosionFlash',
            x,
            y,
            size: 220,
            life: 20,
            maxLife: 20,
            grow: 1.06,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.08
        });
    }

    createHitBurst(x, y, color = '#68e1ff') {
        this.particles.push({
            type: 'flash',
            spriteKey: 'hitSpark',
            x,
            y,
            size: 42,
            life: 10,
            maxLife: 10,
            grow: 1.03,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.22
        });

        for (let i = 0; i < 7; i++) {
            this.particles.push({
                type: 'spark',
                x,
                y,
                vx: (Math.random() - 0.5) * 4.6,
                vy: (Math.random() - 0.5) * 4.6,
                size: 2 + Math.random() * 2.5,
                life: 10 + Math.random() * 10,
                maxLife: 20,
                color,
                glow: '#ffffff'
            });
        }
    }

    createHitEffect(x, y) {
        this.createHitBurst(x, y, '#68e1ff');
        this.particles.push({
            type: 'ring',
            x,
            y,
            radius: 8,
            growth: 2.1,
            life: 12,
            maxLife: 12,
            lineWidth: 3,
            color: '#68e1ff'
        });
    }

    updateParticles() {
        this.particles.forEach((particle) => {
            if (particle.type === 'ring') {
                particle.radius += particle.growth;
                particle.life--;
                return;
            }

            if (particle.type === 'flash') {
                particle.size *= particle.grow || 1.02;
                particle.rotation += particle.spin || 0;
                particle.life--;
                return;
            }

            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vx *= 0.95;
            particle.vy *= 0.95;
            particle.life--;
            particle.size *= 0.98;
        });

        this.particles = this.particles.filter((particle) => particle.life > 0 && (particle.radius || particle.size) > 0.2);
    }

    drawParticles(ctx, assets = null) {
        this.particles.forEach((particle) => {
            const alpha = particle.life / particle.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;

            if (particle.type === 'ring') {
                ctx.strokeStyle = particle.color;
                ctx.lineWidth = particle.lineWidth;
                ctx.shadowBlur = 18;
                ctx.shadowColor = particle.color;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                return;
            }

            if (particle.type === 'flash') {
                const spriteAsset = assets?.[particle.spriteKey];
                if (spriteAsset?.image) {
                    const half = particle.size / 2;
                    const sprite = getScaledSprite(spriteAsset, particle.size, particle.size);
                    ctx.translate(particle.x, particle.y);
                    ctx.rotate(particle.rotation || 0);
                    ctx.globalCompositeOperation = 'screen';
                    ctx.shadowBlur = 24;
                    ctx.shadowColor = particle.spriteKey === 'explosionFlash' ? '#ffb86b' : '#68e1ff';
                    ctx.drawImage(sprite, -half, -half);
                    ctx.restore();
                    return;
                }

                ctx.restore();
                return;
            }

            ctx.fillStyle = particle.color;
            ctx.shadowBlur = 16;
            ctx.shadowColor = particle.glow || particle.color;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    clearParticles() {
        this.particles = [];
    }
}
