// UI system for menus, HUD, and game state display
export class UI {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.colors = {
            darkest: '#0f380f',
            dark: '#306230',
            light: '#8bac0f',
            lightest: '#9bbc0f'
        };
    }

    drawStartScreen() {
        const { ctx, canvas } = this;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        ctx.fillStyle = this.colors.lightest;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = this.colors.darkest;
        ctx.textAlign = 'center';
        ctx.font = 'bold 32px "Courier New", monospace';
        ctx.fillText('SPACE IMPACT', centerX, centerY - 92);

        ctx.font = '16px "Courier New", monospace';
        ctx.fillText('GAME BOY EDITION', centerX, centerY - 58);

        this.drawShipIcon(centerX, centerY - 12);

        ctx.font = '14px "Courier New", monospace';
        ctx.fillText('ARROWS OR W/S TO MOVE', centerX, centerY + 38);
        ctx.fillText('SPACE TO FIRE', centerX, centerY + 58);
        ctx.fillText('DRAG ON SCREEN ON MOBILE', centerX, centerY + 78);
        ctx.fillText('ESC TO PAUSE', centerX, centerY + 98);

        if (Math.floor(Date.now() / 500) % 2 === 0) {
            ctx.font = 'bold 18px "Courier New", monospace';
            ctx.fillText('PRESS SPACE OR TAP TO START', centerX, centerY + 142);
        }

        ctx.font = '12px "Courier New", monospace';
        ctx.fillText('PRESS M TO TOGGLE SOUND', centerX, centerY + 170);

        ctx.font = '10px "Courier New", monospace';
        ctx.fillText('COPYRIGHT 2026 RETRO GAMES', centerX, canvas.height - 20);
    }

    drawShipIcon(x, y) {
        const { ctx } = this;

        ctx.fillStyle = this.colors.darkest;
        ctx.fillRect(x - 15, y, 30, 8);
        ctx.fillRect(x - 10, y - 4, 20, 4);
        ctx.fillRect(x - 5, y - 8, 10, 4);
        ctx.fillRect(x + 10, y - 2, 8, 4);
        ctx.fillRect(x - 18, y + 2, 6, 4);
    }

    drawGameOver(score, highScore) {
        const { ctx, canvas } = this;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        ctx.fillStyle = this.colors.lightest;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;

        ctx.fillStyle = this.colors.darkest;
        ctx.textAlign = 'center';
        ctx.font = 'bold 36px "Courier New", monospace';
        ctx.fillText('GAME OVER', centerX, centerY - 60);

        ctx.font = '20px "Courier New", monospace';
        ctx.fillText(`SCORE: ${score.toString().padStart(6, '0')}`, centerX, centerY);

        ctx.font = '16px "Courier New", monospace';
        ctx.fillText(`HIGH SCORE: ${highScore.toString().padStart(6, '0')}`, centerX, centerY + 30);

        if (Math.floor(Date.now() / 500) % 2 === 0) {
            ctx.font = 'bold 16px "Courier New", monospace';
            ctx.fillText('PRESS SPACE OR TAP TO RESTART', centerX, centerY + 80);
        }
    }

    drawPauseScreen() {
        const { ctx, canvas } = this;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        ctx.fillStyle = this.colors.lightest;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;

        ctx.fillStyle = this.colors.darkest;
        ctx.textAlign = 'center';
        ctx.font = 'bold 32px "Courier New", monospace';
        ctx.fillText('PAUSED', centerX, centerY - 20);

        ctx.font = '16px "Courier New", monospace';
        ctx.fillText('PRESS ESC TO RESUME', centerX, centerY + 20);
    }

    drawHUD(score, health, maxHealth, level, soundEnabled) {
        const { ctx, canvas } = this;

        ctx.fillStyle = this.colors.darkest;
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`SCORE: ${score.toString().padStart(6, '0')}`, 10, 20);

        ctx.textAlign = 'center';
        ctx.fillText(`LEVEL ${level}`, canvas.width / 2, 20);

        ctx.textAlign = 'right';
        ctx.fillText('HP:', canvas.width - 70, 20);

        const barWidth = 50;
        const barHeight = 10;
        const barX = canvas.width - 65;
        const barY = 12;
        const healthPercent = health / maxHealth;

        ctx.fillStyle = this.colors.dark;
        ctx.fillRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = this.colors.darkest;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        ctx.strokeStyle = this.colors.darkest;
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        ctx.textAlign = 'left';
        ctx.font = '10px "Courier New", monospace';
        ctx.fillText(soundEnabled ? 'SOUND ON' : 'SOUND OFF', 10, canvas.height - 10);
    }

    drawBossHealth(health, maxHealth, name = 'BOSS') {
        const { ctx, canvas } = this;

        const barWidth = 200;
        const barHeight = 12;
        const barX = (canvas.width - barWidth) / 2;
        const barY = 35;
        const healthPercent = health / maxHealth;

        ctx.fillStyle = this.colors.darkest;
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(name, canvas.width / 2, barY - 5);

        ctx.fillStyle = this.colors.dark;
        ctx.fillRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = this.colors.darkest;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        ctx.strokeStyle = this.colors.darkest;
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    drawLevelComplete(level, bonus) {
        const { ctx, canvas } = this;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        ctx.fillStyle = this.colors.darkest;
        ctx.textAlign = 'center';
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.fillText(`LEVEL ${level} COMPLETE`, centerX, centerY - 20);

        ctx.font = '16px "Courier New", monospace';
        ctx.fillText(`BONUS: +${bonus}`, centerX, centerY + 10);
    }
}
