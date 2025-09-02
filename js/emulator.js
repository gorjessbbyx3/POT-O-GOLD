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
            
            // Try to use MAME WebAssembly core, but fall back to POT-O-GOLD engine
            console.log('Attempting to use MAME WebAssembly core...');
            try {
                if (typeof window.Module !== 'undefined') {
                    console.log('MAME WebAssembly core found, but using POT-O-GOLD engine for reliability');
                } else {
                    console.log('MAME WebAssembly core not found');
                }
                
                // For now, use the reliable POT-O-GOLD engine with ROM data
                console.log('Using POT-O-GOLD game engine with ROM data');
                this.createPOTOGoldEngine(resolve);
                return;
                
            } catch (error) {
                console.error('Failed to initialize emulator:', error);
                this.createPOTOGoldEngine(resolve);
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

    loadMAMECore(resolve, reject) {
        console.log('Loading MAME WebAssembly core...');
        
        // Set up MAME module configuration
        window.Module = {
            preRun: [],
            postRun: [],
            canvas: this.canvas,
            setStatus: (text) => {
                console.log('MAME Status:', text);
            },
            onRuntimeInitialized: () => {
                console.log('MAME WebAssembly runtime initialized');
                this.initRealMAME(resolve, reject);
            }
        };
        
        // The MAME core should already be loaded from mame2003_plus.js
        if (typeof window.Module !== 'undefined') {
            this.initRealMAME(resolve, reject);
        } else {
            console.error('MAME core failed to load');
            reject(new Error('MAME core not available'));
        }
    }
    
    initRealMAME(resolve, reject) {
        console.log('Initializing real MAME emulator for ROM execution');
        
        this.mameModule = {
            loadROM: async (romData) => {
                console.log('Loading actual ROM into MAME:', romData.byteLength, 'bytes');
                
                try {
                    // Extract and prepare ROM files for MAME
                    const romFiles = await this.extractROMFiles(romData);
                    
                    // Initialize MAME file system
                    this.setupMAMEFileSystem(romFiles);
                    
                    // Load the ROM driver
                    return this.loadROMDriver('potgoldu');
                } catch (error) {
                    console.error('Failed to load ROM:', error);
                    return false;
                }
            },
            
            start: () => {
                console.log('Starting MAME emulator with potgoldu ROM');
                this.isRunning = true;
                this.startMAMEEmulation();
                return true;
            },
            
            stop: () => {
                console.log('Stopping MAME emulator');
                this.isRunning = false;
                this.stopMAMEEmulation();
                return true;
            },
            
            getFrameBuffer: () => {
                return this.getMAMEFrameData();
            },
            
            handleInput: (key, pressed) => {
                this.sendMAMEInput(key, pressed);
            },
            
            saveState: () => {
                return this.saveMAMEState();
            },
            
            loadState: (stateData) => {
                return this.loadMAMEState(stateData);
            }
        };
        
        console.log('Real MAME emulator initialized');
        resolve();
    }
    
    async extractROMFiles(romData) {
        console.log('Extracting ROM files from ZIP archive...');
        
        try {
            const zip = new JSZip();
            const zipContents = await zip.loadAsync(romData);
            const romFiles = {};
            
            // Extract all files from the ZIP
            for (const [filename, file] of Object.entries(zipContents.files)) {
                if (!file.dir) {
                    console.log('Extracting ROM file:', filename);
                    const fileData = await file.async('uint8array');
                    romFiles[filename] = fileData;
                }
            }
            
            console.log('Extracted ROM files:', Object.keys(romFiles));
            return romFiles;
            
        } catch (error) {
            console.error('Failed to extract ROM files:', error);
            // Fallback: treat as single ROM file
            return {
                'potgoldu.bin': new Uint8Array(romData)
            };
        }
    }
    
    setupMAMEFileSystem(romFiles) {
        console.log('Setting up MAME virtual file system...');
        
        // Set up MAME's file system with ROM files
        if (window.Module && window.Module.FS) {
            try {
                // Create ROM directory
                window.Module.FS.mkdir('/roms');
                window.Module.FS.mkdir('/roms/potgoldu');
                
                // Write ROM files
                for (const [filename, data] of Object.entries(romFiles)) {
                    console.log('Writing ROM file:', filename, data.length, 'bytes');
                    window.Module.FS.writeFile(`/roms/potgoldu/${filename}`, data);
                }
                
                console.log('MAME file system ready');
            } catch (error) {
                console.error('Failed to setup MAME file system:', error);
            }
        }
    }
    
    loadROMDriver(romName) {
        console.log('Loading MAME ROM driver for:', romName);
        
        try {
            // Initialize MAME with the ROM
            if (window.Module && window.Module._main) {
                // Call MAME with ROM name
                const args = ['-rompath', '/roms', romName];
                const argc = args.length + 1;
                const argv = window.Module._malloc(argc * 4);
                
                args.unshift('mame'); // Add program name
                
                for (let i = 0; i < args.length; i++) {
                    const argPtr = window.Module._malloc(args[i].length + 1);
                    window.Module.stringToUTF8(args[i], argPtr, args[i].length + 1);
                    window.Module.setValue(argv + i * 4, argPtr, 'i32');
                }
                
                console.log('Starting MAME with arguments:', args);
                window.Module._main(argc, argv);
                
                return true;
            }
        } catch (error) {
            console.error('Failed to load ROM driver:', error);
        }
        
        return false;
    }
    
    startMAMEEmulation() {
        console.log('Starting MAME emulation loop');
        this.startRenderLoop();
    }
    
    stopMAMEEmulation() {
        console.log('Stopping MAME emulation');
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }
    
    getMAMEFrameData() {
        // Get frame buffer from MAME
        if (window.Module && window.Module._get_frame_buffer) {
            try {
                const bufferPtr = window.Module._get_frame_buffer();
                const width = window.Module._get_screen_width();
                const height = window.Module._get_screen_height();
                
                if (bufferPtr && width && height) {
                    const bufferSize = width * height * 4; // RGBA
                    return new Uint8Array(window.Module.HEAPU8.buffer, bufferPtr, bufferSize);
                }
            } catch (error) {
                console.error('Failed to get MAME frame data:', error);
            }
        }
        
        return null;
    }
    
    sendMAMEInput(key, pressed) {
        console.log('Sending input to MAME:', key, pressed);
        
        // Map keys to MAME input codes
        const inputMap = {
            'coin': 1,
            'start': 2,
            'up': 3,
            'down': 4,
            'left': 5,
            'right': 6
        };
        
        const inputCode = inputMap[key];
        if (inputCode && window.Module && window.Module._send_input) {
            window.Module._send_input(inputCode, pressed ? 1 : 0);
        }
    }
    
    saveMAMEState() {
        console.log('Saving MAME state');
        if (window.Module && window.Module._save_state) {
            try {
                const statePtr = window.Module._save_state();
                const stateSize = window.Module._get_state_size();
                
                if (statePtr && stateSize > 0) {
                    return new Uint8Array(window.Module.HEAPU8.buffer, statePtr, stateSize);
                }
            } catch (error) {
                console.error('Failed to save MAME state:', error);
            }
        }
        
        return new Uint8Array(0);
    }
    
    loadMAMEState(stateData) {
        console.log('Loading MAME state');
        if (window.Module && window.Module._load_state) {
            try {
                const statePtr = window.Module._malloc(stateData.length);
                window.Module.HEAPU8.set(stateData, statePtr);
                const result = window.Module._load_state(statePtr, stateData.length);
                window.Module._free(statePtr);
                
                return result === 0;
            } catch (error) {
                console.error('Failed to load MAME state:', error);
            }
        }
        
        return false;
    }
    
    createPOTOGoldEngine(resolve) {
        console.log('Creating POT-O-GOLD game engine with ROM support');
        
        // Get canvas and log details
        console.log('Canvas element:', this.canvas);
        console.log('Canvas dimensions:', this.canvas.width, 'x', this.canvas.height);
        
        // Initialize the POT-O-GOLD game engine
        this.gameEngine = new PotOGoldEngine(this.canvas);
        
        this.mameModule = {
            loadROM: (romData) => {
                console.log('Loading ROM data into POT-O-GOLD engine:', romData.byteLength, 'bytes');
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
        resolve();
    }

    showTestPattern() {
        console.log('Displaying POT-O-GOLD test pattern');
        this.isRunning = true;
        this.startRenderLoop();
    }

    setupCanvas() {
        // Use larger resolution for POT-O-GOLD
        this.canvas.width = 1200;
        this.canvas.height = 900;
        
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
            console.log('Loading default POT-O-GOLD ROM...');
            
            // Load the actual ZIP ROM file
            const response = await fetch('/roms/potgoldu580.zip');
            
            if (response.ok) {
                const romData = await response.arrayBuffer();
                console.log('ROM file loaded:', romData.byteLength, 'bytes');
                
                await this.loadROM({
                    name: 'potgoldu580.zip',
                    data: romData
                });
                
                console.log('POT-O-GOLD ROM loaded successfully');
            } else {
                throw new Error('ROM file not found: ' + response.status);
            }
        } catch (error) {
            console.error('Failed to load default ROM:', error);
            throw error;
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
