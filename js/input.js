// Input handling for keyboard, mouse, and touch controls
export class InputHandler {
    constructor(canvas) {
        this.canvas = canvas;
        this.keys = Object.create(null);
        this.touchActive = false;
        this.dragActive = false;
        this.dragPointerId = null;
        this.touchY = 0;
        this.firePressed = false;
        this.startPressed = false;
        this.confirmPressed = false;
        this.menuPrevPressed = false;
        this.menuNextPressed = false;
        this.numberSelection = null;
        this.tapQueue = [];
        this.joystickKnob = null;

        this.setupKeyboard();
        this.setupTouch();
    }

    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (
                ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter']
                    .includes(e.code)
            ) {
                e.preventDefault();
            }

            if (!e.repeat) {
                if (e.code === 'Space' || e.code === 'Enter') {
                    this.startPressed = true;
                    this.confirmPressed = true;
                }

                if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code)) {
                    this.menuPrevPressed = true;
                }

                if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code)) {
                    this.menuNextPressed = true;
                }

                if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
                    this.numberSelection = Number(e.code.slice(-1));
                }
            }

            this.keys[e.code] = true;
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        window.addEventListener('blur', () => this.resetAll());
    }

    setupTouch() {
        const joystickArea = document.getElementById('joystick-area');
        const joystickKnob = document.getElementById('joystick-knob');
        const fireButton = document.getElementById('fire-button');

        this.joystickKnob = joystickKnob;

        if (this.canvas) {
            this.setupCanvasTouch();
        }

        if (joystickArea && joystickKnob) {
            const startJoystick = (clientY) => {
                this.touchActive = true;
                this.updateJoystick(clientY, joystickKnob, joystickArea);
            };

            const moveJoystick = (clientY) => {
                if (this.touchActive) {
                    this.updateJoystick(clientY, joystickKnob, joystickArea);
                }
            };

            const endJoystick = () => {
                this.touchActive = false;
                if (!this.dragActive) {
                    this.touchY = 0;
                }
                this.resetJoystick();
            };

            joystickArea.addEventListener('touchstart', (e) => {
                e.preventDefault();
                startJoystick(e.touches[0].clientY);
            }, { passive: false });

            joystickArea.addEventListener('touchmove', (e) => {
                e.preventDefault();
                moveJoystick(e.touches[0].clientY);
            }, { passive: false });

            joystickArea.addEventListener('touchend', (e) => {
                e.preventDefault();
                endJoystick();
            }, { passive: false });

            joystickArea.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                endJoystick();
            }, { passive: false });
        }

        if (fireButton) {
            const pressFire = (e) => {
                e.preventDefault();
                this.startPressed = true;
                this.confirmPressed = true;
                this.firePressed = true;
                fireButton.classList.add('touch-active');
            };

            const releaseFire = (e) => {
                e.preventDefault();
                this.firePressed = false;
                fireButton.classList.remove('touch-active');
            };

            fireButton.addEventListener('touchstart', pressFire, { passive: false });
            fireButton.addEventListener('touchend', releaseFire, { passive: false });
            fireButton.addEventListener('touchcancel', releaseFire, { passive: false });
            fireButton.addEventListener('mousedown', pressFire);
            fireButton.addEventListener('mouseup', releaseFire);
            fireButton.addEventListener('mouseleave', releaseFire);
        }
    }

    setupCanvasTouch() {
        const beginDrag = (clientY) => {
            this.dragActive = true;
            this.updateCanvasTouch(clientY);
        };

        const moveDrag = (clientY) => {
            if (this.dragActive) {
                this.updateCanvasTouch(clientY);
            }
        };

        const endDrag = () => {
            this.dragActive = false;
            this.dragPointerId = null;
            if (!this.touchActive) {
                this.touchY = 0;
            }
        };

        this.canvas.addEventListener('pointerdown', (e) => {
            this.queueTap(e.clientX, e.clientY);
            this.startPressed = true;

            if (e.pointerType === 'mouse') {
                return;
            }

            this.dragPointerId = e.pointerId;
            beginDrag(e.clientY);
            this.canvas.setPointerCapture?.(e.pointerId);
            e.preventDefault();
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.dragActive || e.pointerId !== this.dragPointerId) {
                return;
            }

            moveDrag(e.clientY);
            e.preventDefault();
        });

        const handlePointerEnd = (e) => {
            if (e.pointerType === 'mouse' || e.pointerId !== this.dragPointerId) {
                return;
            }

            endDrag();
        };

        this.canvas.addEventListener('pointerup', handlePointerEnd);
        this.canvas.addEventListener('pointercancel', handlePointerEnd);

        this.canvas.addEventListener('touchstart', (e) => {
            if (window.PointerEvent) {
                return;
            }

            e.preventDefault();
            this.queueTap(e.touches[0].clientX, e.touches[0].clientY);
            this.startPressed = true;
            beginDrag(e.touches[0].clientY);
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
            if (window.PointerEvent || !this.dragActive) {
                return;
            }

            e.preventDefault();
            moveDrag(e.touches[0].clientY);
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            if (window.PointerEvent) {
                return;
            }

            e.preventDefault();
            endDrag();
        }, { passive: false });
    }

    queueTap(clientX, clientY) {
        if (!this.canvas) return;

        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const logicalWidth = this.canvas.logicalWidth || this.canvas.width;
        const logicalHeight = this.canvas.logicalHeight || this.canvas.height;
        const scaleX = logicalWidth / rect.width;
        const scaleY = logicalHeight / rect.height;

        this.tapQueue.push({
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        });
    }

    updateCanvasTouch(clientY) {
        if (!this.canvas) return;

        const rect = this.canvas.getBoundingClientRect();
        if (!rect.height) return;

        const normalizedY = ((clientY - rect.top) / rect.height - 0.5) * 2;
        this.touchY = Math.max(-1, Math.min(1, normalizedY));
    }

    updateJoystick(touchClientY, knob, area) {
        const rect = area.getBoundingClientRect();
        const centerY = rect.height / 2;
        const relativeY = touchClientY - rect.top - centerY;
        const maxDistance = rect.height / 2 - 20;
        const clampedY = Math.max(-maxDistance, Math.min(maxDistance, relativeY));

        this.touchY = clampedY / maxDistance;
        knob.style.top = `${centerY + clampedY}px`;
        knob.style.transform = 'translateX(-50%)';
    }

    resetJoystick() {
        if (!this.joystickKnob) return;

        this.joystickKnob.style.top = '50%';
        this.joystickKnob.style.transform = 'translate(-50%, -50%)';
    }

    getMoveAxis() {
        let axis = 0;

        if (this.keys['ArrowUp'] || this.keys['KeyW']) {
            axis -= 1;
        }

        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            axis += 1;
        }

        if (Math.abs(this.touchY) > Math.abs(axis)) {
            axis = this.touchY;
        }

        return Math.max(-1, Math.min(1, axis));
    }

    isFire() {
        return Boolean(this.keys['Space'] || this.firePressed);
    }

    isPause() {
        return Boolean(this.keys['Escape'] || this.keys['KeyP']);
    }

    consumeStartPress() {
        const wasPressed = this.startPressed;
        this.startPressed = false;
        return wasPressed;
    }

    consumeConfirm() {
        const wasPressed = this.confirmPressed;
        this.confirmPressed = false;
        return wasPressed;
    }

    consumeMenuPrev() {
        const wasPressed = this.menuPrevPressed;
        this.menuPrevPressed = false;
        return wasPressed;
    }

    consumeMenuNext() {
        const wasPressed = this.menuNextPressed;
        this.menuNextPressed = false;
        return wasPressed;
    }

    consumeNumberSelection() {
        const selection = this.numberSelection;
        this.numberSelection = null;
        return selection;
    }

    consumeTap() {
        return this.tapQueue.shift() || null;
    }

    resetPause() {
        this.keys['Escape'] = false;
        this.keys['KeyP'] = false;
    }

    clearTransient() {
        this.startPressed = false;
        this.confirmPressed = false;
        this.menuPrevPressed = false;
        this.menuNextPressed = false;
        this.numberSelection = null;
        this.tapQueue.length = 0;
    }

    resetAll() {
        this.keys = Object.create(null);
        this.touchActive = false;
        this.dragActive = false;
        this.dragPointerId = null;
        this.touchY = 0;
        this.firePressed = false;
        this.clearTransient();
        this.resetJoystick();
    }
}
