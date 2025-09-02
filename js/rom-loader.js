/**
 * ROM Loader for POT-O-GOLD MAME Emulator
 * Handles loading and managing ROM files
 */

class ROMLoader {
    constructor(emulator) {
        this.emulator = emulator;
        this.supportedFormats = ['.zip', '.7z'];
        this.setupUI();
    }

    setupUI() {
        // Create ROM loader interface in the welcome screen
        const welcomeScreen = document.getElementById('welcomeScreen');
        if (welcomeScreen) {
            const welcomeContent = welcomeScreen.querySelector('.welcome-content');
            
            // Add ROM loading instructions
            const romInstructions = document.createElement('div');
            romInstructions.className = 'rom-instructions';
            romInstructions.innerHTML = `
                <h3>Load POT-O-GOLD ROM</h3>
                <p>Click here to load the real POT-O-GOLD arcade game</p>
                <button id="loadRomBtn" class="load-rom-btn">Load ROM</button>
                <div class="rom-status" id="romStatus"></div>
            `;
            
            welcomeContent.appendChild(romInstructions);
            
            // Add event listener
            const loadBtn = document.getElementById('loadRomBtn');
            loadBtn.addEventListener('click', () => this.loadPotOGoldROM());
        }
    }

    async loadPotOGoldROM() {
        const statusEl = document.getElementById('romStatus');
        statusEl.textContent = 'Loading ROM...';
        
        try {
            // Try the uploaded 7z file first
            let response = await fetch('/roms/potgoldu580.7z');
            let romName = 'potgoldu580.7z';
            
            if (!response.ok) {
                // Fallback to zip file
                response = await fetch('/roms/potgoldu580.zip');
                romName = 'potgoldu580.zip';
                
                if (!response.ok) {
                    throw new Error('No ROM file found');
                }
            }
            
            const romData = await response.arrayBuffer();
            const romInfo = {
                name: romName,
                data: romData
            };
            
            await this.emulator.loadROM(romInfo);
            this.emulator.start();
            
            statusEl.textContent = `ROM loaded successfully! (${romName})`;
            
            // Hide welcome screen after successful load
            setTimeout(() => {
                document.getElementById('welcomeScreen').style.display = 'none';
            }, 1000);
            
        } catch (error) {
            console.error('ROM loading failed:', error);
            statusEl.textContent = 'Failed to load ROM: ' + error.message;
        }
    }

    isValidROM(filename) {
        const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
        return this.supportedFormats.includes(ext);
    }
}

// CSS for ROM loader
const romLoaderStyle = document.createElement('style');
romLoaderStyle.textContent = `
    .rom-instructions {
        margin-top: 30px;
        text-align: center;
    }
    
    .rom-instructions h3 {
        color: #FFD700;
        margin-bottom: 15px;
        font-size: 1.5rem;
    }
    
    .rom-instructions p {
        color: #00FFFF;
        margin-bottom: 20px;
    }
    
    .load-rom-btn {
        background: linear-gradient(145deg, #FFD700, #FFA500);
        border: none;
        padding: 15px 30px;
        border-radius: 10px;
        color: #000;
        font-family: 'Orbitron', monospace;
        font-weight: bold;
        font-size: 1.1rem;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
    }
    
    .load-rom-btn:hover {
        background: linear-gradient(145deg, #FFFF00, #FFD700);
        transform: scale(1.05);
        box-shadow: 0 0 30px rgba(255, 215, 0, 0.8);
    }
    
    .rom-status {
        margin-top: 15px;
        color: #00FF00;
        font-family: 'Share Tech Mono', monospace;
        font-size: 0.9rem;
    }
`;
document.head.appendChild(romLoaderStyle);