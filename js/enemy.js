// Enemy system with multiple enemy types and boss
export class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.hitFlash = 0;
        this.phase = Math.random() * Math.PI * 2;
        
        // Set stats based on type
        this.setTypeStats(type);
    }
    
    setTypeStats(type) {
        switch (type) {
            case 'basic':
                this.width = 24;
                this.height = 16;
                this.health = 1;
                this.maxHealth = 1;
                this.speed = 2;
                this.score = 100;
                this.movePattern = 'straight';
                this.canShoot = false;
                break;
                
            case 'zigzag':
                this.width = 20;
                this.height = 20;
                this.health = 2;
                this.maxHealth = 2;
                this.speed = 2.5;
                this.score = 150;
                this.movePattern = 'zigzag';
                this.zigzagAmplitude = 60;
                this.canShoot = false;
                break;
                
            case 'shooter':
                this.width = 28;
                this.height = 20;
                this.health = 3;
                this.maxHealth = 3;
                this.speed = 1.5;
                this.score = 200;
                this.movePattern = 'wave';
                this.canShoot = true;
                this.fireRate = 90;
                this.fireTimer = Math.floor(Math.random() * 60);
                break;
                
            case 'fast':
                this.width = 18;
                this.height = 12;
                this.health = 1;
                this.maxHealth = 1;
                this.speed = 5;
                this.score = 120;
                this.movePattern = 'straight';
                this.canShoot = false;
                break;
                
            case 'tank':
                this.width = 32;
                this.height = 24;
                this.health = 8;
                this.maxHealth = 8;
                this.speed = 1;
                this.score = 300;
                this.movePattern = 'sine';
                this.canShoot = true;
                this.fireRate = 60;
                this.fireTimer = Math.floor(Math.random() * 30);
                break;
        }
    }
    
    update(playerY) {
        // Update phase for animations
        this.phase += 0.1;
        
        // Movement patterns
        switch (this.movePattern) {
            case 'straight':
                this.x -= this.speed;
                break;
                
            case 'zigzag':
                this.x -= this.speed;
                this.y += Math.sin(this.phase) * 3;
                break;
                
            case 'wave':
                this.x -= this.speed;
                this.y += Math.sin(this.phase * 0.5) * 2;
                break;
                
            case 'sine':
                this.x -= this.speed;
                this.y += Math.sin(this.phase * 0.3) * 1.5;
                break;
                
            case 'track':
                this.x -= this.speed;
                const dy = playerY - this.y;
                this.y += Math.sign(dy) * Math.min(Math.abs(dy) * 0.05, 2);
                break;
        }
        
        // Update fire timer
        if (this.canShoot && this.fireTimer > 0) {
            this.fireTimer--;
        }
        
        // Update hit flash
        if (this.hitFlash > 0) {
            this.hitFlash--;
        }
        
        // Deactivate if off screen
        if (this.x < -50) {
            this.active = false;
        }
    }
    
    canFire() {
        return this.canShoot && this.fireTimer <= 0;
    }
    
    fire() {
        if (this.canFire()) {
            this.fireTimer = this.fireRate;
            return {
                x: this.x,
                y: this.y + this.height / 2
            };
        }
        return null;
    }
    
    takeDamage(amount) {
        this.health -= amount;
        this.hitFlash = 8;
        
        if (this.health <= 0) {
            this.active = false;
            return true; // Enemy destroyed
        }
        return false;
    }
    
    draw(ctx, colors) {
        const { x, y, width, height, type } = this;
        
        // Flash white when hit
        const mainColor = this.hitFlash > 0 ? colors.lightest : colors.darkest;
        const accentColor = this.hitFlash > 0 ? colors.light : colors.dark;
        
        ctx.fillStyle = mainColor;
        
        switch (type) {
            case 'basic':
                // Simple enemy ship
                ctx.fillRect(x, y + 4, width, height - 8);
                ctx.fillRect(x + 4, y, width - 8, height);
                ctx.fillStyle = accentColor;
                ctx.fillRect(x + 6, y + 4, 8, 8);
                break;
                
            case 'zigzag':
                // Diamond shape
                ctx.fillRect(x + 4, y, width - 8, height);
                ctx.fillRect(x, y + 4, width, height - 8);
                ctx.fillStyle = accentColor;
                ctx.fillRect(x + 6, y + 6, 8, 8);
                break;
                
            case 'shooter':
                // Bulkier ship with cannon
                ctx.fillRect(x, y + 4, width - 4, height - 8);
                ctx.fillRect(x + 4, y, width - 8, height);
                ctx.fillRect(x - 4, y + 6, 8, 8); // Cannon
                ctx.fillStyle = accentColor;
                ctx.fillRect(x + 8, y + 6, 12, 8);
                break;
                
            case 'fast':
                // Sleek fast ship
                ctx.fillRect(x, y + 2, width, height - 4);
                ctx.fillRect(x + 4, y, width - 12, height);
                ctx.fillRect(x - 4, y + 4, 8, 4); // Nose
                break;
                
            case 'tank':
                // Heavy armored ship
                ctx.fillRect(x, y + 4, width, height - 8);
                ctx.fillRect(x + 4, y, width - 8, height);
                ctx.fillRect(x + 8, y - 4, width - 16, 4); // Turret top
                ctx.fillRect(x + 8, y + height, width - 16, 4); // Turret bottom
                ctx.fillStyle = accentColor;
                ctx.fillRect(x + 10, y + 6, 12, 12);
                // Armor plates
                ctx.fillStyle = colors.light;
                ctx.fillRect(x + 2, y + 2, 4, height - 4);
                break;
        }
        
        // Health bar for tougher enemies
        if (this.maxHealth > 2) {
            const barWidth = width;
            const barHeight = 3;
            const barY = y - 6;
            const healthPercent = this.health / this.maxHealth;
            
            ctx.fillStyle = colors.dark;
            ctx.fillRect(x, barY, barWidth, barHeight);
            ctx.fillStyle = colors.darkest;
            ctx.fillRect(x, barY, barWidth * healthPercent, barHeight);
        }
    }
    
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// Boss enemy
export class Boss {
    constructor(x, y, level = 1) {
        this.x = x;
        this.y = y;
        this.level = level;
        this.width = 80;
        this.height = 60;
        this.health = 50 + (level - 1) * 20;
        this.maxHealth = this.health;
        this.speed = 1;
        this.active = true;
        this.phase = 0;
        this.movePhase = 0;
        this.hitFlash = 0;
        
        // Attack patterns
        this.attackTimer = 0;
        this.attackPattern = 0;
        this.attackPatterns = ['single', 'spread', 'burst'];
        
        // Movement
        this.targetY = y;
        this.moveTimer = 0;
    }
    
    update(canvasHeight) {
        this.phase += 0.05;
        this.movePhase += 0.02;
        
        // Movement - oscillate vertically
        this.moveTimer++;
        if (this.moveTimer > 120) {
            this.targetY = 50 + Math.random() * (canvasHeight - 120);
            this.moveTimer = 0;
        }
        
        const dy = this.targetY - this.y;
        this.y += dy * 0.02;
        
        // Slight horizontal movement
        this.x = 350 + Math.sin(this.movePhase) * 30;
        
        // Update attack timer
        if (this.attackTimer > 0) {
            this.attackTimer--;
        }
        
        // Update hit flash
        if (this.hitFlash > 0) {
            this.hitFlash--;
        }
    }
    
    canFire() {
        return this.attackTimer <= 0;
    }
    
    fire(playerX, playerY) {
        if (!this.canFire()) return null;
        
        this.attackTimer = 40;
        const pattern = this.attackPatterns[this.attackPattern];
        this.attackPattern = (this.attackPattern + 1) % this.attackPatterns.length;
        
        const centerX = this.x;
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
                    count: 3,
                    spread: 0.3
                };
                
            case 'burst':
                return {
                    type: 'burst',
                    x: centerX,
                    y: centerY,
                    targetX: playerX,
                    targetY: playerY,
                    count: 5,
                    delay: 5
                };
        }
        
        return null;
    }
    
    takeDamage(amount) {
        this.health -= amount;
        this.hitFlash = 6;
        
        if (this.health <= 0) {
            this.active = false;
            return true; // Boss destroyed
        }
        return false;
    }
    
    draw(ctx, colors) {
        const { x, y, width, height } = this;
        
        // Flash when hit
        const mainColor = this.hitFlash > 0 ? colors.lightest : colors.darkest;
        const accentColor = this.hitFlash > 0 ? colors.light : colors.dark;
        const lightColor = this.hitFlash > 0 ? colors.lightest : colors.light;
        
        ctx.fillStyle = mainColor;
        
        // Main body
        ctx.fillRect(x, y + 10, width, height - 20);
        ctx.fillRect(x + 10, y, width - 20, height);
        
        // Wings
        ctx.fillRect(x - 10, y + 5, 15, 20);
        ctx.fillRect(x - 10, y + height - 25, 15, 20);
        ctx.fillRect(x + width - 5, y + 5, 15, 20);
        ctx.fillRect(x + width - 5, y + height - 25, 15, 20);
        
        // Cockpit
        ctx.fillStyle = accentColor;
        ctx.fillRect(x + 20, y + 15, 40, 30);
        
        // Eye/Core (animated)
        const eyeSize = 12 + Math.sin(this.phase * 2) * 2;
        ctx.fillStyle = lightColor;
        ctx.fillRect(x + 40 - eyeSize / 2, y + 30 - eyeSize / 2, eyeSize, eyeSize);
        
        // Cannons
        ctx.fillStyle = mainColor;
        ctx.fillRect(x - 5, y + 12, 10, 8);
        ctx.fillRect(x - 5, y + height - 20, 10, 8);
        
        // Armor details
        ctx.fillStyle = accentColor;
        ctx.fillRect(x + 5, y + 12, 8, height - 24);
        ctx.fillRect(x + width - 13, y + 12, 8, height - 24);
        
        // Damage indicators
        if (this.health < this.maxHealth * 0.5) {
            ctx.fillStyle = colors.light;
            // Sparks/damage effect
            if (Math.random() > 0.7) {
                ctx.fillRect(
                    x + Math.random() * width,
                    y + Math.random() * height,
                    3, 3
                );
            }
        }
    }
    
    getBounds() {
        return {
            x: this.x - 10,
            y: this.y,
            width: this.width + 20,
            height: this.height
        };
    }
}

// Enemy manager
export class EnemyManager {
    constructor() {
        this.enemies = [];
        this.boss = null;
        this.spawnTimer = 0;
        this.waveNumber = 0;
        this.difficulty = 1;
    }
    
    setDifficulty(level) {
        this.difficulty = level;
    }
    
    update(playerY, canvasHeight) {
        // Update spawn timer
        this.spawnTimer--;
        
        // Update enemies
        this.enemies.forEach(enemy => enemy.update(playerY));
        this.enemies = this.enemies.filter(enemy => enemy.active);
        
        // Update boss
        if (this.boss) {
            this.boss.update(canvasHeight);
            if (!this.boss.active) {
                this.boss = null;
            }
        }
    }
    
    spawnWave(canvasWidth, canvasHeight) {
        if (this.spawnTimer > 0) return;
        
        this.waveNumber++;
        
        // Determine wave composition based on difficulty
        const enemyCount = Math.min(3 + Math.floor(this.difficulty / 2), 8);
        const types = this.getEnemyTypes();
        
        for (let i = 0; i < enemyCount; i++) {
            const type = types[Math.floor(Math.random() * types.length)];
            const x = canvasWidth + 20 + i * 60;
            const y = 40 + Math.random() * (canvasHeight - 100);
            
            this.enemies.push(new Enemy(x, y, type));
        }
        
        // Set spawn timer based on difficulty
        this.spawnTimer = Math.max(120 - this.difficulty * 10, 60);
    }
    
    getEnemyTypes() {
        const types = ['basic'];
        
        if (this.difficulty >= 2) types.push('zigzag');
        if (this.difficulty >= 3) types.push('shooter');
        if (this.difficulty >= 4) types.push('fast');
        if (this.difficulty >= 5) types.push('tank');
        
        return types;
    }
    
    spawnBoss(canvasWidth, canvasHeight, level) {
        this.boss = new Boss(canvasWidth - 100, canvasHeight / 2 - 30, level);
    }
    
    hasBoss() {
        return this.boss !== null;
    }
    
    clear() {
        this.enemies = [];
        this.boss = null;
        this.spawnTimer = 0;
        this.waveNumber = 0;
    }
    
    draw(ctx, colors) {
        this.enemies.forEach(enemy => enemy.draw(ctx, colors));
        if (this.boss) {
            this.boss.draw(ctx, colors);
        }
    }
}
