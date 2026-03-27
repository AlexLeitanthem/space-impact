// Synthesized sound effects using the Web Audio API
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

        const now = this.audioContext.currentTime;
        this.playOscillator({
            type: 'sawtooth',
            frequency: 940,
            endFrequency: 420,
            duration: 0.08,
            volume: 0.1,
            now
        });
        this.playOscillator({
            type: 'triangle',
            frequency: 1360,
            endFrequency: 900,
            duration: 0.05,
            volume: 0.06,
            now
        });
    }

    playExplosion() {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;
        this.playNoiseBurst(0.24, 0.2, now);
        this.playOscillator({
            type: 'triangle',
            frequency: 120,
            endFrequency: 38,
            duration: 0.28,
            volume: 0.18,
            now
        });
    }

    playHit() {
        if (!this.enabled || !this.audioContext) return;

        const now = this.audioContext.currentTime;
        this.playOscillator({
            type: 'square',
            frequency: 520,
            endFrequency: 240,
            duration: 0.08,
            volume: 0.08,
            now
        });
    }

    playGameOver() {
        if (!this.enabled || !this.audioContext) return;

        const notes = [420, 290, 220, 170];
        notes.forEach((frequency, index) => {
            const now = this.audioContext.currentTime + index * 0.16;
            this.playOscillator({
                type: 'triangle',
                frequency,
                endFrequency: Math.max(60, frequency * 0.72),
                duration: 0.22,
                volume: 0.11,
                now
            });
        });
    }

    playPowerUp() {
        if (!this.enabled || !this.audioContext) return;

        const notes = [440, 660, 880];
        notes.forEach((frequency, index) => {
            const now = this.audioContext.currentTime + index * 0.08;
            this.playOscillator({
                type: 'triangle',
                frequency,
                endFrequency: frequency * 1.1,
                duration: 0.12,
                volume: 0.08,
                now
            });
        });
    }

    playBossWarning() {
        if (!this.enabled || !this.audioContext) return;

        for (let i = 0; i < 3; i++) {
            const now = this.audioContext.currentTime + i * 0.22;
            this.playOscillator({
                type: 'sawtooth',
                frequency: 210,
                endFrequency: 150,
                duration: 0.18,
                volume: 0.12,
                now
            });
        }
    }

    playOscillator({ type, frequency, endFrequency, duration, volume, now }) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);

        gainNode.gain.setValueAtTime(volume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    playNoiseBurst(duration, volume, now) {
        const bufferSize = Math.floor(this.audioContext.sampleRate * duration);
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            const fade = 1 - i / bufferSize;
            data[i] = (Math.random() * 2 - 1) * fade;
        }

        const noise = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();

        noise.buffer = buffer;
        noise.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.setValueAtTime(volume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        noise.start(now);
    }
}
