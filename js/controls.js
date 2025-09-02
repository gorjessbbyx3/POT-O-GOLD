/**
 * Arcade Controls Manager
 * Handles keyboard input and joystick simulation
 */

class ArcadeControls {
    constructor() {
        this.keyMappings = {
            // Arrow keys / WASD for joystick
            'ArrowUp': 'up',
            'ArrowDown': 'down', 
            'ArrowLeft': 'left',
            'ArrowRight': 'right',
            'KeyW': 'up',
            'KeyS': 'down',
            'KeyA': 'left',
            'KeyD': 'right',
            
            // Action buttons
            'Space': 'fire',
            'KeyZ': 'jump',
            'KeyX': 'action',
            
            // System controls
            'Digit1': 'start',
            'Digit2': 'start2',
            'Digit5': 'coin',
            'Digit6': 'coin2',
            'KeyR': 'reset',
            'KeyP': 'pause',
            'Escape': 'menu'
        };
        
        this.pressedKeys = new Set();
        this.eventListeners = {};
        this.joystickElement = null;
        this.joystickHandle = null;
        this.joystickActive = false;
        this.joystickCenter = { x: 0, y: 0 };
        
        // Touch support
        this.touchSupported = 'ontouchstart' in window;
        this.currentTouch = null;
    }

    init() {
        console.log('Initializing arcade controls...');
        
        // Setup keyboard events
        this.setupKeyboardEvents();
        
        // Setup visual joystick
        this.setupJoystick();
        
        // Setup button events
        this.setupButtons();
        
        // Setup visual feedback
        this.setupVisualFeedback();
        
        console.log('Arcade controls initialized');
    }

    setupKeyboardEvents() {
        document.addEventListener('keydown', (e) => {
            e.preventDefault();
            this.handleKeyEvent(e.code, true);
        });

        document.addEventListener('keyup', (e) => {
            e.preventDefault();
            this.handleKeyEvent(e.code, false);
        });

        // Prevent context menu on right click
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    setupJoystick() {
        this.joystickElement = document.getElementById('joystick');
        this.joystickHandle = this.joystickElement.querySelector('.joystick-handle');
        
        if (!this.joystickElement || !this.joystickHandle) return;

        const rect = this.joystickElement.getBoundingClientRect();
        this.joystickCenter = {
            x: rect.width / 2,
            y: rect.height / 2
        };

        // Mouse events
        this.joystickElement.addEventListener('mousedown', (e) => {
            this.startJoystickInteraction(e);
        });

        document.addEventListener('mousemove', (e) => {
            this.updateJoystickInteraction(e);
        });

        document.addEventListener('mouseup', () => {
            this.endJoystickInteraction();
        });

        // Touch events
        if (this.touchSupported) {
            this.joystickElement.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.startJoystickInteraction(e.touches[0]);
            });

            document.addEventListener('touchmove', (e) => {
                e.preventDefault();
                if (this.joystickActive) {
                    this.updateJoystickInteraction(e.touches[0]);
                }
            });

            document.addEventListener('touchend', () => {
                this.endJoystickInteraction();
            });
        }
    }

    startJoystickInteraction(pointer) {
        this.joystickActive = true;
        this.joystickElement.classList.add('active');
        this.updateJoystickPosition(pointer);
    }

    updateJoystickInteraction(pointer) {
        if (!this.joystickActive) return;
        this.updateJoystickPosition(pointer);
    }

    endJoystickInteraction() {
        if (!this.joystickActive) return;
        
        this.joystickActive = false;
        this.joystickElement.classList.remove('active');
        
        // Reset handle position
        this.joystickHandle.style.transform = 'translate(-50%, -50%)';
        
        // Clear direction indicators
        document.querySelectorAll('.direction').forEach(dir => {
            dir.classList.remove('active');
        });
        
        // Release all direction keys
        ['up', 'down', 'left', 'right'].forEach(direction => {
            if (this.pressedKeys.has(direction)) {
                this.pressedKeys.delete(direction);
                this.emit('keyPress', direction, false);
            }
        });
    }

    updateJoystickPosition(pointer) {
        const rect = this.joystickElement.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        let deltaX = pointer.clientX - centerX;
        let deltaY = pointer.clientY - centerY;
        
        // Limit to joystick radius
        const maxRadius = rect.width / 2 - 20; // Account for handle size
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        if (distance > maxRadius) {
            deltaX = (deltaX / distance) * maxRadius;
            deltaY = (deltaY / distance) * maxRadius;
        }
        
        // Update handle position
        this.joystickHandle.style.transform = 
            `translate(${deltaX - rect.width/2}px, ${deltaY - rect.height/2}px)`;
        
        // Determine directions
        const deadzone = 15;
        const directions = {
            up: deltaY < -deadzone,
            down: deltaY > deadzone,
            left: deltaX < -deadzone,
            right: deltaX > deadzone
        };
        
        // Update direction indicators and emit events
        Object.entries(directions).forEach(([direction, active]) => {
            const indicator = document.querySelector(`.direction.${direction}`);
            const wasPressed = this.pressedKeys.has(direction);
            
            if (active && !wasPressed) {
                this.pressedKeys.add(direction);
                indicator?.classList.add('active');
                this.emit('keyPress', direction, true);
            } else if (!active && wasPressed) {
                this.pressedKeys.delete(direction);
                indicator?.classList.remove('active');
                this.emit('keyPress', direction, false);
            }
        });
    }

    setupButtons() {
        // Action buttons
        document.querySelectorAll('.arcade-button').forEach(button => {
            const key = button.dataset.key;
            if (key) {
                this.setupButtonEvents(button, key);
            }
        });

        // System buttons
        document.querySelectorAll('.system-button').forEach(button => {
            const key = button.dataset.key;
            if (key) {
                this.setupButtonEvents(button, key);
            }
        });
    }

    setupButtonEvents(button, keyCode) {
        // Mouse events
        button.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.handleKeyEvent(keyCode, true);
        });

        button.addEventListener('mouseup', (e) => {
            e.preventDefault();
            this.handleKeyEvent(keyCode, false);
        });

        button.addEventListener('mouseleave', (e) => {
            e.preventDefault();
            this.handleKeyEvent(keyCode, false);
        });

        // Touch events
        if (this.touchSupported) {
            button.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.handleKeyEvent(keyCode, true);
            });

            button.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.handleKeyEvent(keyCode, false);
            });

            button.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                this.handleKeyEvent(keyCode, false);
            });
        }
    }

    setupVisualFeedback() {
        // Add visual feedback for key presses
        document.addEventListener('keydown', (e) => {
            this.updateVisualFeedback(e.code, true);
        });

        document.addEventListener('keyup', (e) => {
            this.updateVisualFeedback(e.code, false);
        });
    }

    updateVisualFeedback(keyCode, pressed) {
        const button = document.querySelector(`[data-key="${keyCode}"]`);
        if (button) {
            if (pressed) {
                button.classList.add('pressed');
            } else {
                button.classList.remove('pressed');
            }
        }

        // Update direction indicators for keyboard
        const mapping = this.keyMappings[keyCode];
        if (['up', 'down', 'left', 'right'].includes(mapping)) {
            const indicator = document.querySelector(`.direction.${mapping}`);
            if (indicator) {
                if (pressed) {
                    indicator.classList.add('active');
                } else {
                    indicator.classList.remove('active');
                }
            }
        }
    }

    handleKeyEvent(keyCode, pressed) {
        const mapping = this.keyMappings[keyCode];
        if (!mapping) return;

        const wasPressed = this.pressedKeys.has(mapping);
        
        if (pressed && !wasPressed) {
            this.pressedKeys.add(mapping);
            this.emit('keyPress', mapping, true);
        } else if (!pressed && wasPressed) {
            this.pressedKeys.delete(mapping);
            this.emit('keyPress', mapping, false);
        }
    }

    // Get current control state
    getState() {
        return {
            up: this.pressedKeys.has('up'),
            down: this.pressedKeys.has('down'),
            left: this.pressedKeys.has('left'),
            right: this.pressedKeys.has('right'),
            fire: this.pressedKeys.has('fire'),
            jump: this.pressedKeys.has('jump'),
            action: this.pressedKeys.has('action'),
            start: this.pressedKeys.has('start'),
            coin: this.pressedKeys.has('coin'),
            reset: this.pressedKeys.has('reset'),
            pause: this.pressedKeys.has('pause')
        };
    }

    // Convert control state to MAME input format
    getMAMEInputs() {
        const state = this.getState();
        
        return {
            // Player 1 inputs
            'P1_UP': state.up,
            'P1_DOWN': state.down,
            'P1_LEFT': state.left,
            'P1_RIGHT': state.right,
            'P1_BUTTON1': state.fire,
            'P1_BUTTON2': state.jump,
            'P1_BUTTON3': state.action,
            'P1_START': state.start,
            
            // System inputs
            'COIN1': state.coin,
            'RESET': state.reset,
            'PAUSE': state.pause
        };
    }

    // Event system
    on(event, callback) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(callback);
    }

    emit(event, ...args) {
        if (this.eventListeners[event]) {
            this.eventListeners[event].forEach(callback => callback(...args));
        }
    }
}

// Add CSS for pressed button state
const controlsStyle = document.createElement('style');
controlsStyle.textContent = `
    .arcade-button.pressed,
    .system-button.pressed {
        transform: translateY(3px) !important;
        box-shadow: 0 2px 0 rgba(0, 0, 0, 0.3) !important;
    }
    
    .joystick.active {
        box-shadow: 
            inset 0 0 15px rgba(0, 0, 0, 0.8),
            0 0 20px rgba(0, 255, 255, 0.6) !important;
    }
`;
document.head.appendChild(controlsStyle);
