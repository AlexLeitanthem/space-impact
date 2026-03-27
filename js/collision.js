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
        const hits = [];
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

                if (destroyed) {
                    hits.push({
                        type: 'enemy',
                        enemy,
                        x: enemy.x + enemy.width / 2,
                        y: enemy.y + enemy.height / 2,
                        score: enemy.score
                    });

                    this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width);
                    sound.playExplosion();
                } else {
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

            if (destroyed) {
                hits.push({
                    type: 'boss',
                    boss,
                    x: boss.x + boss.width / 2,
                    y: boss.y + boss.height / 2,
                    score: 1000
                });

                this.createBigExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2);
                sound.playExplosion();
            } else {
                sound.playHit();
            }
        });

        return hits;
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
            this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width);
            sound.playExplosion();
        });

        if (boss && boss.active && this.checkCollision(boss.getBounds(), playerBounds)) {
            hit = true;
        }

        return hit;
    }

    createExplosion(x, y, size = 20) {
        const particleCount = Math.floor(size / 2);

        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 3;

            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 4,
                life: 20 + Math.random() * 10,
                maxLife: 30
            });
        }
    }

    createBigExplosion(x, y) {
        for (let wave = 0; wave < 3; wave++) {
            this.createExplosion(
                x + (Math.random() - 0.5) * 40,
                y + (Math.random() - 0.5) * 40,
                30 + wave * 8
            );
        }

        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 5;

            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 6,
                life: 30 + Math.random() * 20,
                maxLife: 50
            });
        }
    }

    createHitEffect(x, y) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                size: 2 + Math.random() * 2,
                life: 10 + Math.random() * 10,
                maxLife: 20
            });
        }
    }

    updateParticles() {
        this.particles.forEach((particle) => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vx *= 0.95;
            particle.vy *= 0.95;
            particle.life--;
            particle.size *= 0.95;
        });

        this.particles = this.particles.filter((particle) => particle.life > 0 && particle.size > 0.5);
    }

    drawParticles(ctx, colors) {
        this.particles.forEach((particle) => {
            ctx.globalAlpha = particle.life / particle.maxLife;
            ctx.fillStyle = colors.darkest;
            ctx.fillRect(
                particle.x - particle.size / 2,
                particle.y - particle.size / 2,
                particle.size,
                particle.size
            );
        });

        ctx.globalAlpha = 1;
    }

    clearParticles() {
        this.particles = [];
    }
}
