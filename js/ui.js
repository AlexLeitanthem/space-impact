// UI system for menus, HUD, and game state display
export class UI {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.colors = {
            text: '#f2f6ff',
            subText: 'rgba(215, 230, 255, 0.72)',
            panel: 'rgba(8, 16, 32, 0.54)',
            panelStrong: 'rgba(8, 16, 32, 0.82)',
            border: 'rgba(111, 214, 255, 0.28)',
            glow: '#68e1ff',
            accent: '#ff5f9f',
            warn: '#ffd166',
            health: '#4eff9f',
            danger: '#ff736a'
        };
    }

    getViewport() {
        const width = this.canvas.logicalWidth || this.canvas.width;
        const height = this.canvas.logicalHeight || this.canvas.height;
        const rawInsets = this.canvas.safeInsets || {};
        const baseSafe = Math.max(16, Math.round(Math.min(width, height) * 0.025));
        const safeTop = Math.max(baseSafe, rawInsets.top || 0);
        const safeRight = Math.max(baseSafe, rawInsets.right || 0);
        const safeBottom = Math.max(baseSafe, rawInsets.bottom || 0);
        const safeLeft = Math.max(baseSafe, rawInsets.left || 0);
        const safeWidth = Math.max(1, width - safeLeft - safeRight);
        const safeHeight = Math.max(1, height - safeTop - safeBottom);
        return {
            width,
            height,
            centerX: safeLeft + safeWidth / 2,
            centerY: safeTop + safeHeight / 2,
            portrait: height > width,
            narrow: width < 720,
            safe: baseSafe,
            safeTop,
            safeRight,
            safeBottom,
            safeLeft,
            safeWidth,
            safeHeight
        };
    }

    drawPanel(x, y, width, height, strong = false) {
        const { ctx } = this;

        ctx.save();
        ctx.fillStyle = strong ? this.colors.panelStrong : this.colors.panel;
        ctx.strokeStyle = this.colors.border;
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 24;
        ctx.shadowColor = 'rgba(23, 83, 160, 0.22)';
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);
        ctx.restore();
    }

    drawWrappedCentered(text, x, y, maxWidth, lineHeight, font, color) {
        const { ctx } = this;
        ctx.save();
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';

        const words = text.split(' ');
        const lines = [];
        let line = '';

        words.forEach((word) => {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = word;
            } else {
                line = test;
            }
        });

        if (line) {
            lines.push(line);
        }

        lines.forEach((entry, index) => {
            ctx.fillText(entry, x, y + index * lineHeight);
        });
        ctx.restore();
    }

    drawStartScreen() {
        const { ctx } = this;
        const view = this.getViewport();
        const panelWidth = view.portrait ? view.safeWidth : Math.min(760, view.safeWidth - view.safe);
        const panelHeight = view.portrait ? 420 : 340;
        const panelX = view.centerX - panelWidth / 2;
        const panelY = view.centerY - panelHeight / 2;

        this.drawPanel(panelX, panelY, panelWidth, panelHeight, true);

        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.glow;
        ctx.font = `700 ${view.portrait ? 38 : 60}px "Segoe UI", sans-serif`;
        ctx.fillText('SPACE IMPACT', view.centerX, panelY + 74);

        ctx.fillStyle = this.colors.text;
        ctx.font = `300 ${view.portrait ? 19 : 24}px "Segoe UI", sans-serif`;
        ctx.fillText('REFORGED', view.centerX, panelY + 108);

        this.drawWrappedCentered(
            'Fullscreen shooter with perk drafts, score chains, and modern FX',
            view.centerX,
            panelY + (view.portrait ? 148 : 164),
            panelWidth - 56,
            22,
            `500 ${view.portrait ? 16 : 18}px "Segoe UI", sans-serif`,
            this.colors.subText
        );

        const controlsY = panelY + (view.portrait ? 220 : 214);
        ctx.fillStyle = this.colors.text;
        ctx.font = `500 ${view.portrait ? 16 : 18}px "Segoe UI", sans-serif`;
        ctx.fillText('W / S or Arrows  -  Move', view.centerX, controlsY);
        ctx.fillText('Space  -  Fire    |    M  -  Sound    |    Esc  -  Pause', view.centerX, controlsY + 30);
        this.drawWrappedCentered(
            'Mobile: drag anywhere to move, hold FIRE to shoot',
            view.centerX,
            controlsY + 62,
            panelWidth - 56,
            20,
            `500 ${view.portrait ? 15 : 18}px "Segoe UI", sans-serif`,
            this.colors.text
        );

        ctx.fillStyle = Math.floor(Date.now() / 500) % 2 === 0 ? this.colors.warn : this.colors.text;
        ctx.font = `700 ${view.portrait ? 18 : 22}px "Segoe UI", sans-serif`;
        ctx.fillText('PRESS SPACE OR TAP TO DEPLOY', view.centerX, panelY + panelHeight - 40);
    }

    drawPauseScreen() {
        const { ctx } = this;
        const view = this.getViewport();
        const panelWidth = view.portrait ? view.safeWidth - view.safe : 360;
        const panelHeight = 140;
        const panelX = view.centerX - panelWidth / 2;
        const panelY = view.centerY - panelHeight / 2;

        this.drawPanel(panelX, panelY, panelWidth, panelHeight, true);
        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.text;
        ctx.font = `700 ${view.portrait ? 28 : 34}px "Segoe UI", sans-serif`;
        ctx.fillText('PAUSED', view.centerX, panelY + 58);
        ctx.fillStyle = this.colors.subText;
        ctx.font = `500 ${view.portrait ? 16 : 18}px "Segoe UI", sans-serif`;
        ctx.fillText('Press ESC to return to the fight', view.centerX, panelY + 95);
    }

    drawHUD({ score, health, maxHealth, level, waveText, soundEnabled, comboText, perkCount }) {
        const { ctx } = this;
        const view = this.getViewport();

        if (view.portrait) {
            const leftWidth = Math.floor((view.safeWidth - view.safe) * 0.52);
            const rightWidth = view.safeWidth - view.safe - leftWidth;
            const rowY = view.safeTop;
            const panelH = 68;

            this.drawPanel(view.safeLeft, rowY, leftWidth, panelH);
            this.drawPanel(view.safeLeft + view.safe + leftWidth, rowY, rightWidth, panelH);
            this.drawPanel(view.safeLeft, rowY + panelH + 10, view.safeWidth, 56);

            ctx.textAlign = 'left';
            ctx.fillStyle = this.colors.subText;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText('SCORE', view.safeLeft + 14, rowY + 20);
            ctx.fillStyle = this.colors.text;
            ctx.font = '700 22px "Segoe UI", sans-serif';
            ctx.fillText(score.toString().padStart(6, '0'), view.safeLeft + 14, rowY + 46);

            ctx.fillStyle = this.colors.subText;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText('PERKS', view.safeLeft + 14, rowY + 61);
            ctx.fillStyle = this.colors.glow;
            ctx.font = '700 16px "Segoe UI", sans-serif';
            ctx.fillText(String(perkCount), view.safeLeft + 62, rowY + 61);

            const hullX = view.safeLeft + view.safe + leftWidth;
            ctx.fillStyle = this.colors.subText;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText('HULL', hullX + 14, rowY + 20);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(hullX + 14, rowY + 30, rightWidth - 28, 10);
            ctx.fillStyle = health / maxHealth > 0.35 ? this.colors.health : this.colors.danger;
            ctx.fillRect(hullX + 14, rowY + 30, (rightWidth - 28) * (health / maxHealth), 10);
            ctx.fillStyle = this.colors.text;
            ctx.font = '700 14px "Segoe UI", sans-serif';
            ctx.fillText(`${Math.round(health)}/${Math.round(maxHealth)}`, hullX + 14, rowY + 58);

            ctx.textAlign = 'center';
            ctx.fillStyle = this.colors.subText;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText(`LEVEL ${level}`, view.centerX, rowY + panelH + 26);
            ctx.textAlign = 'left';
            ctx.fillStyle = this.colors.subText;
            ctx.fillText(waveText, view.safeLeft + 14, rowY + panelH + 46);
            ctx.textAlign = 'center';
            ctx.fillStyle = comboText === 'CHAIN READY' ? this.colors.subText : this.colors.warn;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText(comboText, view.centerX, rowY + panelH + 46);

            ctx.textAlign = 'right';
            ctx.fillStyle = soundEnabled ? this.colors.glow : this.colors.subText;
            ctx.font = '600 12px "Segoe UI", sans-serif';
            ctx.fillText(soundEnabled ? 'SOUND ON' : 'SOUND OFF', view.width - view.safeRight - 12, rowY + panelH + 46);
            return;
        }

        this.drawPanel(view.safeLeft, view.safeTop, 318, 88);
        this.drawPanel(view.centerX - 150, view.safeTop, 300, 88);
        this.drawPanel(view.width - view.safeRight - 318, view.safeTop, 318, 88);

        ctx.fillStyle = this.colors.subText;
        ctx.textAlign = 'left';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText('SCORE', view.safeLeft + 16, view.safeTop + 23);
        ctx.fillText('PERKS', view.safeLeft + 16, view.safeTop + 70);

        ctx.fillStyle = this.colors.text;
        ctx.font = '700 24px "Segoe UI", sans-serif';
        ctx.fillText(score.toString().padStart(6, '0'), view.safeLeft + 16, view.safeTop + 52);

        ctx.textAlign = 'left';
        ctx.font = '700 18px "Segoe UI", sans-serif';
        ctx.fillStyle = this.colors.glow;
        ctx.fillText(String(perkCount), view.safeLeft + 68, view.safeTop + 70);

        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.subText;
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText('LEVEL', view.centerX, view.safeTop + 23);
        ctx.fillStyle = this.colors.text;
        ctx.font = '700 28px "Segoe UI", sans-serif';
        ctx.fillText(String(level), view.centerX, view.safeTop + 50);
        ctx.textAlign = 'left';
        ctx.fillStyle = this.colors.subText;
        ctx.font = '600 12px "Segoe UI", sans-serif';
        ctx.fillText(waveText, view.centerX - 134, view.safeTop + 76);
        ctx.textAlign = 'right';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillStyle = comboText === 'CHAIN READY' ? this.colors.subText : this.colors.warn;
        ctx.fillText(comboText, view.centerX + 134, view.safeTop + 76);

        ctx.textAlign = 'left';
        ctx.fillStyle = this.colors.subText;
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText('HULL', view.width - view.safeRight - 294, view.safeTop + 23);

        const barX = view.width - view.safeRight - 294;
        const barY = view.safeTop + 34;
        const barWidth = 210;
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(barX, barY, barWidth, 12);
        ctx.fillStyle = health / maxHealth > 0.35 ? this.colors.health : this.colors.danger;
        ctx.fillRect(barX, barY, barWidth * (health / maxHealth), 12);

        ctx.fillStyle = this.colors.text;
        ctx.font = '700 16px "Segoe UI", sans-serif';
        ctx.fillText(`${Math.round(health)}/${Math.round(maxHealth)}`, view.width - view.safeRight - 72, view.safeTop + 46);

        ctx.textAlign = 'right';
        ctx.fillStyle = soundEnabled ? this.colors.glow : this.colors.subText;
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText(soundEnabled ? 'SOUND ON' : 'SOUND OFF', view.width - view.safeRight - 14, view.safeTop + 70);
    }

    drawBossHealth(health, maxHealth, name = 'BOSS') {
        const { ctx } = this;
        const view = this.getViewport();
        const barWidth = view.portrait ? Math.min(520, view.safeWidth - 28) : Math.min(360, view.safeWidth - 40);
        const barHeight = view.portrait ? 12 : 14;
        const barX = view.centerX - barWidth / 2;
        const barY = view.portrait ? view.safeTop + 102 : view.safeTop + 126;
        const healthPercent = health / maxHealth;

        this.drawPanel(barX - 14, barY - 22, barWidth + 28, view.portrait ? 42 : 50, true);
        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.subText;
        ctx.font = `600 ${view.portrait ? 11 : 12}px "Segoe UI", sans-serif`;
        ctx.fillText(name, view.centerX, barY - 4);

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle = this.colors.accent;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    }

    getPerkCardRects(count) {
        const view = this.getViewport();

        if (view.portrait) {
            const cardWidth = view.safeWidth - 12;
            const cardHeight = Math.min(132, Math.floor((view.safeHeight - 198) / Math.max(3, count)));
            const gap = 12;
            const startY = view.safeTop + 122;

            return Array.from({ length: count }, (_, index) => ({
                x: view.safeLeft + 6,
                y: startY + index * (cardHeight + gap),
                width: cardWidth,
                height: cardHeight
            }));
        }

        const cardWidth = 220;
        const cardHeight = 176;
        const gap = 20;
        const totalWidth = count * cardWidth + (count - 1) * gap;
        const startX = view.centerX - totalWidth / 2;
        const y = Math.max(view.safeTop + 146, view.centerY - 10);

        return Array.from({ length: count }, (_, index) => ({
            x: startX + index * (cardWidth + gap),
            y,
            width: cardWidth,
            height: cardHeight
        }));
    }

    getPerkCardIndexAt(x, y, count) {
        const rects = this.getPerkCardRects(count);
        return rects.findIndex((rect) => (
            x >= rect.x &&
            x <= rect.x + rect.width &&
            y >= rect.y &&
            y <= rect.y + rect.height
        ));
    }

    drawPerkScreen({ summary, offers, selectedIndex, activePerks }) {
        const { ctx } = this;
        const view = this.getViewport();
        const panelWidth = view.portrait ? view.safeWidth : Math.min(920, view.safeWidth);
        const panelHeight = view.portrait ? view.safeHeight - 18 : Math.min(view.safeHeight - 36, 620);
        const panelX = view.centerX - panelWidth / 2;
        const panelY = view.centerY - panelHeight / 2;

        this.drawPanel(panelX, panelY, panelWidth, panelHeight, true);

        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.glow;
        ctx.font = `700 ${view.portrait ? 30 : 42}px "Segoe UI", sans-serif`;
        ctx.fillText(`LEVEL ${summary.level} CLEAR`, view.centerX, panelY + 46);

        this.drawWrappedCentered(
            'Select one upgrade to carry into the next sector',
            view.centerX,
            panelY + 74,
            panelWidth - 30,
            20,
            `500 ${view.portrait ? 14 : 18}px "Segoe UI", sans-serif`,
            this.colors.text
        );

        if (view.portrait) {
            this.drawWrappedCentered(
                `CLEAR +${summary.clearBonus}  HULL +${summary.hullBonus}  CHAIN +${summary.chainBonus}  PRECISION ${summary.accuracyText}  TOTAL +${summary.total}`,
                view.centerX,
                panelY + 104,
                panelWidth - 24,
                18,
                '600 12px "Segoe UI", sans-serif',
                this.colors.subText
            );
        } else {
            ctx.fillStyle = this.colors.subText;
            ctx.font = '600 15px "Segoe UI", sans-serif';
            ctx.fillText(
                `CLEAR +${summary.clearBonus}   HULL +${summary.hullBonus}   CHAIN +${summary.chainBonus}   PRECISION ${summary.accuracyText}   TOTAL +${summary.total}`,
                view.centerX,
                panelY + 120
            );
        }

        const rects = this.getPerkCardRects(offers.length);

        offers.forEach((offer, index) => {
            const rect = rects[index];
            const selected = index === selectedIndex;

            this.drawPanel(rect.x, rect.y, rect.width, rect.height, selected);
            if (selected) {
                ctx.save();
                ctx.strokeStyle = this.colors.glow;
                ctx.lineWidth = 3;
                ctx.shadowBlur = 24;
                ctx.shadowColor = this.colors.glow;
                ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
                ctx.restore();
            }

            ctx.textAlign = 'left';
            ctx.fillStyle = this.colors.subText;
            ctx.font = `600 ${view.portrait ? 11 : 13}px "Segoe UI", sans-serif`;
            ctx.fillText(`${index + 1}. ${offer.rarity}`, rect.x + 16, rect.y + 24);

            ctx.fillStyle = this.colors.text;
            ctx.font = `700 ${view.portrait ? 20 : 24}px "Segoe UI", sans-serif`;
            ctx.fillText(offer.name, rect.x + 16, rect.y + 50);

            ctx.fillStyle = this.colors.subText;
            ctx.font = `500 ${view.portrait ? 12 : 14}px "Segoe UI", sans-serif`;
            ctx.fillText(
                offer.currentStack > 0 ? `CURRENT STACK ${offer.currentStack}` : 'NEW UPGRADE',
                rect.x + 16,
                rect.y + (view.portrait ? 72 : 84)
            );

            this.drawWrappedText(
                offer.description,
                rect.x + 16,
                rect.y + (view.portrait ? 94 : 112),
                rect.width - 32,
                view.portrait ? 16 : 20,
                this.colors.text,
                view.portrait ? 13 : 16
            );
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.subText;
        ctx.font = `500 ${view.portrait ? 12 : 14}px "Segoe UI", sans-serif`;
        ctx.fillText(
            'Use arrows, W/S, 1-3, SPACE, ENTER, or tap a card',
            view.centerX,
            view.height - view.safeBottom - (view.portrait ? 34 : 54)
        );

        if (activePerks.length > 0) {
            const summaryText = activePerks
                .slice(0, view.portrait ? 2 : 4)
                .map((perk) => `${perk.name}${perk.stacks > 1 ? ` x${perk.stacks}` : ''}`)
                .join('   ');
            const suffix = activePerks.length > (view.portrait ? 2 : 4) ? `   +${activePerks.length - (view.portrait ? 2 : 4)} MORE` : '';
            ctx.fillText(
                `ACTIVE SYSTEMS: ${summaryText}${suffix}`,
                view.centerX,
                view.height - view.safeBottom - (view.portrait ? 14 : 28)
            );
        }
    }

    drawWrappedText(text, x, y, maxWidth, lineHeight, color, fontSize = 16) {
        const { ctx } = this;
        ctx.fillStyle = color;
        ctx.font = `500 ${fontSize}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';

        const words = text.split(' ');
        let line = '';
        let currentY = y;

        words.forEach((word) => {
            const testLine = line ? `${line} ${word}` : word;
            if (ctx.measureText(testLine).width > maxWidth && line) {
                ctx.fillText(line, x, currentY);
                line = word;
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        });

        if (line) {
            ctx.fillText(line, x, currentY);
        }
    }

    drawGameOver({ score, highScore, bestCombo, accuracyText, perkCount }) {
        const { ctx } = this;
        const view = this.getViewport();
        const panelWidth = view.portrait ? view.safeWidth : Math.min(520, view.safeWidth);
        const panelHeight = view.portrait ? 280 : 300;
        const panelX = view.centerX - panelWidth / 2;
        const panelY = view.centerY - panelHeight / 2;

        this.drawPanel(panelX, panelY, panelWidth, panelHeight, true);

        ctx.textAlign = 'center';
        ctx.fillStyle = this.colors.accent;
        ctx.font = `700 ${view.portrait ? 34 : 52}px "Segoe UI", sans-serif`;
        ctx.fillText('MISSION FAILED', view.centerX, panelY + 56);

        ctx.fillStyle = this.colors.text;
        ctx.font = `700 ${view.portrait ? 24 : 32}px "Segoe UI", sans-serif`;
        ctx.fillText(`SCORE ${score.toString().padStart(6, '0')}`, view.centerX, panelY + 106);

        ctx.fillStyle = this.colors.subText;
        ctx.font = `500 ${view.portrait ? 15 : 18}px "Segoe UI", sans-serif`;
        ctx.fillText(`HIGH SCORE ${highScore.toString().padStart(6, '0')}`, view.centerX, panelY + 140);
        ctx.fillText(`BEST CHAIN ${bestCombo > 0 ? `x${bestCombo}` : 'NONE'}`, view.centerX, panelY + 168);
        ctx.fillText(`ACCURACY ${accuracyText}`, view.centerX, panelY + 196);
        ctx.fillText(`PERKS ONLINE ${perkCount}`, view.centerX, panelY + 224);

        ctx.fillStyle = Math.floor(Date.now() / 500) % 2 === 0 ? this.colors.warn : this.colors.text;
        ctx.font = `700 ${view.portrait ? 16 : 20}px "Segoe UI", sans-serif`;
        ctx.fillText('PRESS SPACE OR TAP TO RESTART', view.centerX, panelY + panelHeight - 26);
    }
}
