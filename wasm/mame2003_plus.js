/**
 * MAME 2003 Plus WebAssembly Core Loader
 * This file loads and initializes the MAME WebAssembly module
 */

// MAME WebAssembly Module Configuration
var Module = {
    preRun: [],
    postRun: [],
    
    print: function(text) {
        console.log('MAME:', text);
    },
    
    printErr: function(text) {
        console.error('MAME:', text);
    },
    
    canvas: null,
    
    setStatus: function(text) {
        console.log('MAME Status:', text);
    },
    
    totalDependencies: 0,
    
    monitorRunDependencies: function(left) {
        this.totalDependencies = Math.max(this.totalDependencies, left);
        Module.setStatus(left ? 'Preparing... (' + (this.totalDependencies-left) + '/' + this.totalDependencies + ')' : 'All downloads complete.');
    },
    
    // Memory configuration
    INITIAL_MEMORY: 256 * 1024 * 1024, // 256MB
    ALLOW_MEMORY_GROWTH: true,
    
    // File system setup
    preInit: function() {
        // Create necessary directories
        FS.mkdir('/roms');
        FS.mkdir('/saves');
        FS.mkdir('/cfg');
        
        console.log('MAME file system initialized');
    },
    
    // MAME-specific initialization
    onRuntimeInitialized: function() {
        console.log('MAME WebAssembly runtime initialized');
        
        // Initialize MAME subsystems
        if (typeof Module._mame_init === 'function') {
            Module._mame_init();
        }
        
        // Setup ROM handling
        Module.loadROM = function(romData) {
            try {
                // Write ROM data to virtual file system
                const romName = 'game.zip';
                FS.writeFile('/roms/' + romName, new Uint8Array(romData));
                
                // Initialize MAME with ROM
                if (typeof Module._mame_load_rom === 'function') {
                    return Module._mame_load_rom(romName) === 0;
                }
                
                console.log('Mock: ROM loaded -', romData.byteLength, 'bytes');
                return true;
                
            } catch (error) {
                console.error('Failed to load ROM:', error);
                return false;
            }
        };
        
        // Start game execution
        Module.start = function() {
            try {
                if (typeof Module._mame_start === 'function') {
                    return Module._mame_start() === 0;
                }
                
                console.log('Mock: Game started');
                return true;
                
            } catch (error) {
                console.error('Failed to start game:', error);
                return false;
            }
        };
        
        // Stop game execution
        Module.stop = function() {
            try {
                if (typeof Module._mame_stop === 'function') {
                    Module._mame_stop();
                }
                
                console.log('Mock: Game stopped');
                return true;
                
            } catch (error) {
                console.error('Failed to stop game:', error);
                return false;
            }
        };
        
        // Get video frame buffer
        Module.getFrameBuffer = function() {
            try {
                if (typeof Module._mame_get_framebuffer === 'function') {
                    const bufferPtr = Module._mame_get_framebuffer();
                    if (bufferPtr) {
                        const width = Module._mame_get_width();
                        const height = Module._mame_get_height();
                        const bufferSize = width * height * 4; // RGBA
                        
                        return new Uint8Array(Module.HEAPU8.buffer, bufferPtr, bufferSize);
                    }
                }
                
                // Mock frame buffer - create a simple test pattern
                return Module.createMockFrameBuffer();
                
            } catch (error) {
                console.error('Failed to get frame buffer:', error);
                return null;
            }
        };
        
        // Create mock frame buffer for testing
        Module.createMockFrameBuffer = function() {
            const width = 320;
            const height = 240;
            const buffer = new Uint8Array(width * height * 4);
            
            const time = Date.now() * 0.001;
            
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const index = (y * width + x) * 4;
                    
                    // Create animated test pattern
                    const r = Math.sin(x * 0.02 + time) * 127 + 128;
                    const g = Math.sin(y * 0.02 + time * 1.1) * 127 + 128;
                    const b = Math.sin((x + y) * 0.01 + time * 0.8) * 127 + 128;
                    
                    buffer[index] = r;     // Red
                    buffer[index + 1] = g; // Green
                    buffer[index + 2] = b; // Blue
                    buffer[index + 3] = 255; // Alpha
                }
            }
            
            return buffer;
        };
        
        // Handle input
        Module.handleInput = function(key, pressed) {
            try {
                const keyCode = Module.mapKeyToMAME(key);
                
                if (typeof Module._mame_input === 'function') {
                    Module._mame_input(keyCode, pressed ? 1 : 0);
                }
                
                console.log('Mock: Input -', key, pressed ? 'pressed' : 'released');
                
            } catch (error) {
                console.error('Failed to handle input:', error);
            }
        };

        // Handle touch input
        Module.handleTouch = function(x, y, pressed) {
            try {
                if (typeof Module._mame_touch === 'function') {
                    Module._mame_touch(x, y, pressed ? 1 : 0);
                } else {
                    // Fallback: treat as action button
                    const keyCode = Module.mapKeyToMAME('touch');
                    if (typeof Module._mame_input === 'function') {
                        Module._mame_input(keyCode, pressed ? 1 : 0);
                    }
                }
                
                console.log('Mock: Touch -', x, y, pressed ? 'pressed' : 'released');
                
            } catch (error) {
                console.error('Failed to handle touch:', error);
            }
        };
        
        // Map control keys to MAME input codes
        Module.mapKeyToMAME = function(key) {
            const keyMap = {
                'up': 0x01,
                'down': 0x02,
                'left': 0x04,
                'right': 0x08,
                'touch': 0x10,  // Main action for POT-O-GOLD
                'start': 0x80,
                'coin': 0x100,
                'reset': 0x200,
                'pause': 0x400
            };
            
            return keyMap[key] || 0;
        };
        
        // Save state
        Module.saveState = function() {
            try {
                if (typeof Module._mame_save_state === 'function') {
                    const statePtr = Module._mame_save_state();
                    const stateSize = Module._mame_get_state_size();
                    
                    if (statePtr && stateSize > 0) {
                        return new Uint8Array(Module.HEAPU8.buffer, statePtr, stateSize);
                    }
                }
                
                // Mock save state
                const mockState = new Uint8Array(1024);
                for (let i = 0; i < mockState.length; i++) {
                    mockState[i] = Math.random() * 255;
                }
                
                console.log('Mock: State saved');
                return mockState;
                
            } catch (error) {
                console.error('Failed to save state:', error);
                return null;
            }
        };
        
        // Load state
        Module.loadState = function(stateData) {
            try {
                if (typeof Module._mame_load_state === 'function') {
                    const statePtr = Module._malloc(stateData.length);
                    Module.HEAPU8.set(stateData, statePtr);
                    
                    const result = Module._mame_load_state(statePtr, stateData.length);
                    Module._free(statePtr);
                    
                    return result === 0;
                }
                
                console.log('Mock: State loaded -', stateData.length, 'bytes');
                return true;
                
            } catch (error) {
                console.error('Failed to load state:', error);
                return false;
            }
        };
        
        // Get audio samples
        Module.getAudioSamples = function() {
            try {
                if (typeof Module._mame_get_audio === 'function') {
                    const audioPtr = Module._mame_get_audio();
                    const sampleCount = Module._mame_get_audio_samples();
                    
                    if (audioPtr && sampleCount > 0) {
                        return new Float32Array(Module.HEAPF32.buffer, audioPtr, sampleCount);
                    }
                }
                
                // Mock audio - return silence
                return new Float32Array(1024);
                
            } catch (error) {
                console.error('Failed to get audio samples:', error);
                return null;
            }
        };
        
        // Get screen dimensions
        Module.getScreenWidth = function() {
            if (typeof Module._mame_get_width === 'function') {
                return Module._mame_get_width();
            }
            return 320; // Default width
        };
        
        Module.getScreenHeight = function() {
            if (typeof Module._mame_get_height === 'function') {
                return Module._mame_get_height();
            }
            return 240; // Default height
        };
        
        // Trigger ready event
        if (Module.onReady) {
            Module.onReady();
        }
    }
};

// Handle loading errors
Module.onAbort = function(what) {
    console.error('MAME WebAssembly module aborted:', what);
    
    // Create fallback module
    console.log('Creating fallback MAME module...');
    
    // Initialize fallback after short delay
    setTimeout(() => {
        if (Module.onRuntimeInitialized) {
            Module.onRuntimeInitialized();
        }
    }, 100);
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Module;
}

// Initialize file system operations
if (typeof FS === 'undefined') {
    // Mock file system for fallback
    window.FS = {
        mkdir: function(path) {
            console.log('Mock FS: mkdir', path);
        },
        writeFile: function(path, data) {
            console.log('Mock FS: writeFile', path, data.length, 'bytes');
        },
        readFile: function(path) {
            console.log('Mock FS: readFile', path);
            return new Uint8Array(0);
        },
        unlink: function(path) {
            console.log('Mock FS: unlink', path);
        }
    };
}

console.log('MAME WebAssembly loader initialized');
