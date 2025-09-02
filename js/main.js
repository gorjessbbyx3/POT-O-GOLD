/**
 * Main application controller
 * Initializes and coordinates all emulator components
 */

class MAMEArcade {
    constructor() {
        this.emulator = null;
        this.controls = null;
        this.romLoader = null;
        this.audio = null;
        this.isInitialized = false;
        
        this.elements = {
            canvas: document.getElementById('gameCanvas'),
            loadingScreen: document.getElementById('loadingScreen'),
            welcomeScreen: document.getElementById('welcomeScreen'),
            gameTitle: document.getElementById('gameTitle'),
            gameStatus: document.getElementById('gameStatus'),
            loadingProgress: document.getElementById('loadingProgress')
        };
        
        this.init();
    }

    async init() {
        console.log('Initializing MAME Arcade...');
        
        try {
            // Show loading screen
            this.showLoadingScreen();
            this.updateLoadingProgress(10, 'Loading Audio System...');
            
            // Initialize audio system
            this.audio = new ArcadeAudio();
            await this.audio.init();
            
            this.updateLoadingProgress(25, 'Loading Controls...');
            
            // Initialize controls
            this.controls = new ArcadeControls();
            this.controls.init();
            
            this.updateLoadingProgress(40, 'Loading ROM Manager...');
            
            // Initialize ROM loader
            this.romLoader = new ROMLoader();
            this.romLoader.init();
            
            this.updateLoadingProgress(60, 'Loading MAME Core...');
            
            // Initialize emulator
            this.emulator = new MAMEEmulator(this.elements.canvas);
            try {
                await this.emulator.init();
            } catch (error) {
                console.warn('MAME emulator initialization failed, continuing with fallback:', error);
                // Continue anyway - the emulator should have fallback functionality
            }
            
            this.updateLoadingProgress(80, 'Setting up Event Handlers...');
            
            // Setup event handlers
            this.setupEventHandlers();
            
            this.updateLoadingProgress(90, 'Checking for Default ROM...');
            
            // Check for potgoldu580.zip in roms folder
            await this.checkForDefaultROM();
            
            this.updateLoadingProgress(100, 'Ready!');
            
            // Hide loading screen after short delay
            setTimeout(() => {
                this.hideLoadingScreen();
                this.showWelcomeScreen();
                this.updateGameStatus('Ready - Drop a ROM file to start!');
            }, 1000);
            
            this.isInitialized = true;
            console.log('MAME Arcade initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize MAME Arcade:', error);
            this.updateGameStatus('Initialization failed: ' + error.message);
        }
    }

    setupEventHandlers() {
        // ROM loading events
        this.romLoader.on('romLoaded', (romData) => {
            this.onROMLoaded(romData);
        });
        
        this.romLoader.on('romSelected', (romName) => {
            this.onROMSelected(romName);
        });
        
        // Control events
        this.controls.on('keyPress', (key, pressed) => {
            if (this.emulator && this.emulator.isRunning) {
                this.emulator.handleInput(key, pressed);
            }
        });
        
        // Canvas touch events
        this.controls.on('canvasTouch', (touchData) => {
            if (this.emulator && this.emulator.isRunning) {
                this.emulator.handleTouch(touchData);
            }
        });
        
        // Emulator events
        if (this.emulator) {
            this.emulator.on('gameStarted', (gameName) => {
                this.updateGameTitle(gameName);
                this.updateGameStatus('Running');
                this.hideWelcomeScreen();
            });
            
            this.emulator.on('gameStopped', () => {
                this.updateGameTitle('No Game Loaded');
                this.updateGameStatus('Stopped');
                this.showWelcomeScreen();
            });
            
            this.emulator.on('error', (error) => {
                this.updateGameStatus('Error: ' + error);
            });
        }
        
        // Settings panel
        this.setupSettingsPanel();
        
        // Fullscreen handling
        document.addEventListener('fullscreenchange', () => {
            this.handleFullscreenChange();
        });
    }

    setupSettingsPanel() {
        const settingsToggle = document.getElementById('settingsToggle');
        const settingsContent = document.getElementById('settingsContent');
        const volumeSlider = document.getElementById('volumeSlider');
        const volumeValue = document.getElementById('volumeValue');
        const muteAudio = document.getElementById('muteAudio');
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        const scanlines = document.getElementById('scanlines');
        const saveStateBtn = document.getElementById('saveStateBtn');
        const loadStateBtn = document.getElementById('loadStateBtn');

        // Settings panel toggle
        settingsToggle.addEventListener('click', () => {
            settingsContent.classList.toggle('show');
        });

        // Volume control
        volumeSlider.addEventListener('input', (e) => {
            const volume = parseInt(e.target.value);
            volumeValue.textContent = volume + '%';
            if (this.audio) {
                this.audio.setVolume(volume / 100);
            }
        });

        // Mute toggle
        muteAudio.addEventListener('change', (e) => {
            if (this.audio) {
                this.audio.setMuted(e.target.checked);
            }
        });

        // Fullscreen toggle
        fullscreenBtn.addEventListener('click', () => {
            this.toggleFullscreen();
        });

        // Scanlines toggle
        scanlines.addEventListener('change', (e) => {
            const canvas = this.elements.canvas;
            if (e.target.checked) {
                canvas.parentElement.classList.add('scanlines');
            } else {
                canvas.parentElement.classList.remove('scanlines');
            }
        });

        // Save state
        saveStateBtn.addEventListener('click', () => {
            if (this.emulator && this.emulator.isRunning) {
                this.emulator.saveState();
                this.showNotification('State saved!');
            }
        });

        // Load state
        loadStateBtn.addEventListener('click', () => {
            if (this.emulator && this.emulator.isRunning) {
                this.emulator.loadState();
                this.showNotification('State loaded!');
            }
        });
    }

    async checkForDefaultROM() {
        try {
            const response = await fetch('/roms/potgoldu580.zip');
            if (response.ok) {
                const romData = await response.arrayBuffer();
                console.log('Found default POT-O-GOLD ROM');
                this.romLoader.addROM('potgoldu580.zip', romData);
                // Auto-load the default ROM
                setTimeout(() => {
                    this.onROMSelected('potgoldu580.zip');
                }, 1500);
            }
        } catch (error) {
            console.log('No default ROM found - user will need to provide one');
        }
    }

    onROMLoaded(romData) {
        console.log('ROM loaded:', romData.name);
        this.updateGameStatus(`ROM loaded: ${romData.name}`);
    }

    async onROMSelected(romName) {
        if (!this.emulator) {
            console.error('Emulator not initialized');
            return;
        }

        this.updateGameStatus('Starting game...');
        
        try {
            const romData = this.romLoader.getROM(romName);
            if (romData) {
                await this.emulator.loadROM(romData);
                this.emulator.start();
            }
        } catch (error) {
            console.error('Failed to start game:', error);
            this.updateGameStatus('Failed to start game: ' + error.message);
        }
    }

    showLoadingScreen() {
        this.elements.loadingScreen.style.display = 'flex';
        this.elements.welcomeScreen.style.display = 'none';
    }

    hideLoadingScreen() {
        this.elements.loadingScreen.style.display = 'none';
    }

    showWelcomeScreen() {
        this.elements.welcomeScreen.style.display = 'flex';
    }

    hideWelcomeScreen() {
        this.elements.welcomeScreen.style.display = 'none';
    }

    updateLoadingProgress(percent, message) {
        this.elements.loadingProgress.style.width = percent + '%';
        const loadingText = this.elements.loadingScreen.querySelector('p');
        if (loadingText) {
            loadingText.textContent = message;
        }
    }

    updateGameTitle(title) {
        this.elements.gameTitle.textContent = title;
    }

    updateGameStatus(status) {
        this.elements.gameStatus.textContent = status;
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error('Error attempting to enable fullscreen:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }

    handleFullscreenChange() {
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        const icon = fullscreenBtn.querySelector('i');
        
        if (document.fullscreenElement) {
            icon.className = 'fas fa-compress';
            fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i> Exit Fullscreen';
        } else {
            icon.className = 'fas fa-expand';
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i> Fullscreen';
        }
    }

    showNotification(message) {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: linear-gradient(145deg, #00ffff, #0088ff);
            color: #000;
            padding: 10px 20px;
            border-radius: 8px;
            font-family: 'Orbitron', monospace;
            font-weight: bold;
            z-index: 10000;
            animation: slideDown 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideUp 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 2000);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Add CSS animations for notifications
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideDown {
            from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
            to { transform: translateX(-50%) translateY(0); opacity: 1; }
        }
        @keyframes slideUp {
            from { transform: translateX(-50%) translateY(0); opacity: 1; }
            to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    
    // Start the application
    window.mameArcade = new MAMEArcade();
});
