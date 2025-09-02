/**
 * MAME WebAssembly Emulator Interface
 * Manages the MAME core and game execution
 */

class MAMEEmulator {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.mameModule = null;
        this.isRunning = false;
        this.currentROM = null;
        this.frameBuffer = null;
        this.animationFrame = null;
        this.eventListeners = {};
        
        // MAME configuration
        this.config = {
            sampleRate: 44100,
            frameRate: 60,
            width: 320,
            height: 240
        };
    }

    async init() {
        console.log('Initializing MAME emulator...');
        
        try {
            // Initialize MAME WebAssembly module
            await this.initMAMECore();
            
            // Setup canvas
            this.setupCanvas();
            
            // Setup frame buffer
            this.setupFrameBuffer();
            
            console.log('MAME emulator initialized');
            
        } catch (error) {
            console.error('Failed to initialize MAME emulator:', error);
            throw error;
        }
    }

    async initMAMECore() {
        return new Promise((resolve, reject) => {
            // Check if MAME module is available
            if (typeof Module === 'undefined' || typeof Module !== 'object') {
                // Fallback: Create a mock MAME module for demonstration
                console.warn('MAME WebAssembly core not found, using fallback renderer');
                this.createFallbackRenderer();
                resolve();
                return;
            }

            // Check if Module is already initialized
            if (Module._wasmReady || (Module.loadROM && Module.start)) {
                // Module is ready, use it directly
                this.mameModule = Module;
                console.log('MAME WebAssembly core already loaded');
                resolve();
                return;
            }

            // Wait for Module to initialize
            const originalOnReady = Module.onRuntimeInitialized;
            Module.onRuntimeInitialized = () => {
                // Call original callback if it exists
                if (originalOnReady) {
                    originalOnReady();
                }
                
                this.mameModule = Module;
                console.log('MAME WebAssembly core loaded');
                resolve();
            };

            // Set up error handling
            const originalOnAbort = Module.onAbort;
            Module.onAbort = (error) => {
                // Call original callback if it exists
                if (originalOnAbort) {
                    originalOnAbort(error);
                }
                
                console.error('MAME WebAssembly core failed to load:', error);
                console.warn('Falling back to mock renderer');
                this.createFallbackRenderer();
                resolve(); // Don't reject, use fallback instead
            };

            // If Module has runtime initialization function, call it
            if (typeof Module.onRuntimeInitialized === 'function') {
                Module.onRuntimeInitialized();
            }
        });
    }

    createFallbackRenderer() {
        // Create a simple fallback renderer for demonstration
        console.log('Creating fallback MAME renderer');
        
        // Initialize POT-O-GOLD game
        this.potOGoldGame = new PotOGoldGame(this.canvas);
        
        this.mameModule = {
            // Mock MAME functions that integrate with our game
            loadROM: (romData) => {
                console.log('Mock: Loading POT-O-GOLD ROM with', romData.byteLength, 'bytes');
                return true;
            },
            
            start: () => {
                console.log('Mock: Starting POT-O-GOLD game');
                this.potOGoldGame.start();
                return true;
            },
            
            stop: () => {
                console.log('Mock: Stopping POT-O-GOLD game');
                this.potOGoldGame.stop();
                return true;
            },
            
            getFrameBuffer: () => {
                // The game renders directly to canvas, so we don't need frame buffer
                return new Uint8Array(this.config.width * this.config.height * 4);
            },
            
            handleInput: (key, pressed) => {
                console.log('Mock: Input', key, pressed ? 'pressed' : 'released');
                // Forward input to game if needed
                if (this.potOGoldGame && pressed) {
                    // Handle keyboard input for movement
                    if (key === 'up') this.potOGoldGame.input.targetY -= 30;
                    if (key === 'down') this.potOGoldGame.input.targetY += 30;
                    if (key === 'left') this.potOGoldGame.input.targetX -= 30;
                    if (key === 'right') this.potOGoldGame.input.targetX += 30;
                    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
                        this.potOGoldGame.input.moving = true;
                    }
                }
            },
            
            handleTouch: (x, y, pressed) => {
                if (this.potOGoldGame && pressed) {
                    this.potOGoldGame.handleTouch(x, y);
                }
            },
            
            saveState: () => {
                console.log('Mock: Saving POT-O-GOLD state');
                return new Uint8Array([1, 2, 3, 4]); // Mock state data
            },
            
            loadState: (stateData) => {
                console.log('Mock: Loading POT-O-GOLD state with', stateData.byteLength, 'bytes');
                return true;
            }
        };
        
        console.log('Fallback MAME renderer created successfully');
    }

    showTestPattern() {
        console.log('Displaying POT-O-GOLD test pattern');
        this.isRunning = true;
        this.startRenderLoop();
    }

    setupCanvas() {
        // Use larger resolution for POT-O-GOLD
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // Set CSS size for display scaling
        this.canvas.style.width = '100%';
        this.canvas.style.height = 'auto';
        
        // Enable image smoothing for modern graphics
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.webkitImageSmoothingEnabled = true;
        this.ctx.mozImageSmoothingEnabled = true;
        this.ctx.msImageSmoothingEnabled = true;
    }

    setupFrameBuffer() {
        this.frameBuffer = this.ctx.createImageData(this.config.width, this.config.height);
    }

    async loadROM(romData) {
        console.log('Loading ROM:', romData.name);
        
        try {
            // Extract ROM from archive if needed
            const extractedROM = await this.extractROM(romData);
            
            // Load ROM into MAME
            const success = this.mameModule.loadROM(extractedROM.data);
            
            if (success) {
                this.currentROM = extractedROM;
                this.emit('romLoaded', extractedROM);
                console.log('ROM loaded successfully');
            } else {
                throw new Error('Failed to load ROM into MAME core');
            }
            
        } catch (error) {
            console.error('Failed to load ROM:', error);
            this.emit('error', error.message);
            throw error;
        }
    }

    async extractROM(romData) {
        // For this demo, we'll assume the ROM data is already extracted
        // In a real implementation, you would use a library like JSZip to extract archives
        
        console.log('Extracting ROM archive...');
        
        // Mock extraction - in reality, you'd parse the ZIP/7z/RAR file
        return {
            name: romData.name.replace(/\.(zip|7z|rar)$/i, ''),
            data: romData.data,
            type: this.detectROMType(romData.name)
        };
    }

    detectROMType(filename) {
        const name = filename.toLowerCase();
        
        if (name.includes('potgold') || name.includes('pot-o-gold') || name.includes('potgoldu')) {
            return 'potgoldu';
        }
        
        // Add more ROM type detection as needed
        return 'unknown';
    }

    start() {
        if (!this.currentROM) {
            console.log('No ROM loaded, starting with test pattern');
            this.currentROM = { name: 'POT-O-GOLD Demo' };
        }

        console.log('Starting game:', this.currentROM.name);
        
        try {
            const success = this.mameModule.start();
            
            if (success) {
                this.isRunning = true;
                this.startRenderLoop();
                this.emit('gameStarted', this.currentROM.name);
                console.log('Game started');
            } else {
                throw new Error('Failed to start game');
            }
            
        } catch (error) {
            console.error('Failed to start game:', error);
            this.emit('error', error.message);
            throw error;
        }
    }

    stop() {
        if (!this.isRunning) return;

        console.log('Stopping game');
        
        this.isRunning = false;
        
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
        
        this.mameModule.stop();
        this.clearCanvas();
        this.emit('gameStopped');
        
        console.log('Game stopped');
    }

    startRenderLoop() {
        const render = () => {
            if (!this.isRunning) return;
            
            try {
                // Get frame data from MAME
                const frameData = this.mameModule.getFrameBuffer();
                
                if (frameData) {
                    this.renderFrame(frameData);
                }
                
                this.animationFrame = requestAnimationFrame(render);
                
            } catch (error) {
                console.error('Render loop error:', error);
                this.stop();
            }
        };
        
        render();
    }

    renderFrame(frameData) {
        // Copy frame data to canvas
        if (frameData.length === this.frameBuffer.data.length) {
            this.frameBuffer.data.set(frameData);
        } else {
            // Convert frame data if format doesn't match
            this.convertFrameData(frameData, this.frameBuffer.data);
        }
        
        // Draw to canvas
        this.ctx.putImageData(this.frameBuffer, 0, 0);
    }

    convertFrameData(source, target) {
        // Convert different pixel formats to RGBA
        // This is a simplified conversion - real implementation would handle various formats
        
        if (source.length === target.length) {
            target.set(source);
            return;
        }
        
        // Assume RGB to RGBA conversion
        if (source.length * 4 === target.length * 3) {
            for (let i = 0, j = 0; i < source.length; i += 3, j += 4) {
                target[j] = source[i];         // R
                target[j + 1] = source[i + 1]; // G
                target[j + 2] = source[i + 2]; // B
                target[j + 3] = 255;          // A
            }
        }
    }

    clearCanvas() {
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    handleInput(key, pressed) {
        if (this.isRunning && this.mameModule) {
            this.mameModule.handleInput(key, pressed);
        }
    }

    handleTouch(touchData) {
        if (this.isRunning && this.mameModule && this.mameModule.handleTouch) {
            console.log('Touch input at coordinates:', touchData.x, touchData.y, touchData.pressed);
            
            // Forward touch to the game with proper coordinates
            this.mameModule.handleTouch(touchData.x, touchData.y, touchData.pressed);
        }
    }

    saveState() {
        if (!this.isRunning) {
            throw new Error('No game running');
        }

        try {
            const stateData = this.mameModule.saveState();
            
            // Save to localStorage
            const stateKey = `mame_state_${this.currentROM.name}`;
            localStorage.setItem(stateKey, JSON.stringify({
                timestamp: Date.now(),
                data: Array.from(stateData) // Convert to array for JSON storage
            }));
            
            console.log('State saved');
            return true;
            
        } catch (error) {
            console.error('Failed to save state:', error);
            throw error;
        }
    }

    loadState() {
        if (!this.currentROM) {
            throw new Error('No ROM loaded');
        }

        try {
            const stateKey = `mame_state_${this.currentROM.name}`;
            const savedState = localStorage.getItem(stateKey);
            
            if (!savedState) {
                throw new Error('No saved state found');
            }
            
            const stateInfo = JSON.parse(savedState);
            const stateData = new Uint8Array(stateInfo.data);
            
            const success = this.mameModule.loadState(stateData);
            
            if (success) {
                console.log('State loaded');
                return true;
            } else {
                throw new Error('Failed to load state');
            }
            
        } catch (error) {
            console.error('Failed to load state:', error);
            throw error;
        }
    }

    // Event system
    on(event, callback) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(callback);
    }

    emit(event, data) {
        if (this.eventListeners[event]) {
            this.eventListeners[event].forEach(callback => callback(data));
        }
    }
}
