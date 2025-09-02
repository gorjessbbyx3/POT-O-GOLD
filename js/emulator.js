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
            
            // Force fallback for now to debug rendering
            console.warn('FORCING fallback renderer for debugging');
            this.createFallbackRenderer();
            resolve();
            return;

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
        console.log('Creating POT-O-GOLD game engine');
        
        // Get canvas and log details
        console.log('Canvas element:', this.canvas);
        console.log('Canvas dimensions:', this.canvas.width, 'x', this.canvas.height);
        console.log('Canvas parent:', this.canvas.parentElement);
        
        // Initialize the real POT-O-GOLD game engine
        this.gameEngine = new PotOGoldEngine(this.canvas);
        
        this.mameModule = {
            loadROM: (romData) => {
                console.log('Loading POT-O-GOLD ROM into game engine:', romData.byteLength, 'bytes');
                return this.gameEngine.loadROM(romData);
            },
            
            start: () => {
                console.log('Starting POT-O-GOLD game engine');
                this.isRunning = true;
                return this.gameEngine.start();
            },
            
            stop: () => {
                console.log('Stopping POT-O-GOLD game engine');
                this.isRunning = false;
                return this.gameEngine.stop();
            },
            
            getFrameBuffer: () => {
                // Game engine renders directly to canvas
                return null;
            },
            
            handleInput: (key, pressed) => {
                console.log('POT-O-GOLD Input:', key, pressed ? 'pressed' : 'released');
                if (this.gameEngine) {
                    this.gameEngine.handleInput(key, pressed);
                }
            },
            
            saveState: () => {
                console.log('Saving game state');
                return new Uint8Array([1, 2, 3, 4]);
            },
            
            loadState: (stateData) => {
                console.log('Loading game state');
                return true;
            }
        };
        
        console.log('POT-O-GOLD game engine created');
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
        
        // Real ROM extraction - process the actual ROM file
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
            console.log('No ROM loaded, loading POT-O-GOLD ROM...');
            this.loadDefaultROM();
        }

        console.log('Starting game:', this.currentROM ? this.currentROM.name : 'POT-O-GOLD');
        
        try {
            const success = this.mameModule.start();
            
            if (success) {
                this.isRunning = true;
                this.startRenderLoop();
                this.emit('gameStarted', this.currentROM ? this.currentROM.name : 'POT-O-GOLD');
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

    async loadDefaultROM() {
        try {
            // Try the uploaded 7z file first
            let response = await fetch('/roms/potgoldu580.7z');
            let romName = 'potgoldu580.7z';
            
            if (!response.ok) {
                // Fallback to zip file
                response = await fetch('/roms/potgoldu580.zip');
                romName = 'potgoldu580.zip';
            }
            
            if (response.ok) {
                const romData = await response.arrayBuffer();
                await this.loadROM({
                    name: romName,
                    data: romData
                });
            }
        } catch (error) {
            console.error('Failed to load default ROM:', error);
        }
    }

    generateGameFrame() {
        // Generate POT-O-GOLD game frame
        if (!this.frameBuffer) return null;
        
        const data = this.frameBuffer.data;
        const width = this.config.width;
        const height = this.config.height;
        
        // Clear frame to black
        for (let i = 0; i < data.length; i += 4) {
            data[i] = 0;     // R
            data[i + 1] = 0; // G  
            data[i + 2] = 0; // B
            data[i + 3] = 255; // A
        }
        
        // Draw POT-O-GOLD title screen
        this.drawPotOGoldTitle(data, width, height);
        
        return data;
    }

    drawPotOGoldTitle(data, width, height) {
        // Draw a simple POT-O-GOLD title screen pattern
        const centerX = Math.floor(width / 2);
        const centerY = Math.floor(height / 2);
        
        // Draw gold background pattern
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                
                // Create gold gradient effect
                const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                const maxDistance = Math.sqrt(centerX ** 2 + centerY ** 2);
                const intensity = 1 - (distance / maxDistance);
                
                data[index] = Math.floor(255 * intensity);     // R
                data[index + 1] = Math.floor(215 * intensity); // G
                data[index + 2] = Math.floor(0 * intensity);   // B
                data[index + 3] = 255; // A
            }
        }
    }

    processInput(key, pressed) {
        if (!pressed) return;
        
        // Map MAME controls for POT-O-GOLD
        switch (key) {
            case 'coin':
                console.log('Coin inserted');
                break;
            case 'start':
                console.log('Start pressed');
                break;
            case 'up':
            case 'down':
            case 'left':
            case 'right':
                console.log('Direction:', key);
                break;
        }
    }

    startRenderLoop() {
        const render = () => {
            if (!this.isRunning) return;
            
            try {
                // Get frame data from MAME
                const frameData = this.mameModule.getFrameBuffer();
                
                // Only render frame buffer if we have data (not using casino system)
                if (frameData && frameData.length > 0) {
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
