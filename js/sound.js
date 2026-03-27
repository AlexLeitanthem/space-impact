// Retro sound effects using the Web Audio API
export class SoundManager {
    constructor() {
        this.enabled = true;
        this.audioContext = null;
        this.initialized = false;
    }

    init() {
        if (!this.audioContext) {
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            } catch (error) {
                console.warn('Web Audio API not supported');
                this.enabled = false;
                return;
            }
        }

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
        }

        this.initialized = true;
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    playShoot() {
        if (!this.enabled || !this.audioContext) return;
        this.playTone(880, 0.05, 'square', 0.3);
    }

    playExplosion() {
        if (!this.enabled || !this.audioContext) return;
        this.playNoise(0.15, 0.4);
    }

    playHit() {
        if (!this.enabled || !this.audioContext) return;
        this.playTone(220, 0.1, 'square', 0.3);
    }

    playGameOver() {
        if (!this.enabled || !this.audioContext) return;
        const notes = [440, 330, 220, 165];
        notes.forEach((frequency, index) => {
            setTimeout(() => this.playTone(frequency, 0.2, 'square', 0.3), index * 150);
        });
    }

    playPowerUp() {
        if (!this.enabled || !this.audioContext) return;
        const notes = [440, 550, 660, 880];
        notes.forEach((frequency, index) => {
            setTimeout(() => this.playTone(frequency, 0.1, 'square', 0.2), index * 50);
        });
    }

    playBossWarning() {
        if (!this.enabled || !this.audioContext) return;
        for (let i = 0; i < 3; i++) {
            setTimeout(() => this.playTone(440, 0.15, 'square', 0.4), i * 200);
        }
    }

    playTone(frequency, duration, type = 'square', volume = 0.3) {
        if (!this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playNoise(duration, volume = 0.3) {
        if (!this.audioContext) return;

        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();

        noise.buffer = buffer;
        noise.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        noise.start();
    }
}
