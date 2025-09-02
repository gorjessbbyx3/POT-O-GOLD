/**
 * ROM Loader and File Manager
 * Handles ROM file loading, extraction, and management
 */

class ROMLoader {
    constructor() {
        this.roms = new Map();
        this.eventListeners = {};
        this.supportedFormats = ['.zip', '.7z', '.rar'];
        
        this.elements = {
            dropZone: document.getElementById('dropZone'),
            fileInput: document.getElementById('fileInput'),
            romList: document.getElementById('romList'),
            romEntries: document.getElementById('romEntries')
        };
    }

    init() {
        console.log('Initializing ROM loader...');
        
        this.setupDropZone();
        this.setupFileInput();
        this.loadSavedROMs();
        
        console.log('ROM loader initialized');
    }

    setupDropZone() {
        const dropZone = this.elements.dropZone;
        
        // Drag and drop events
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            if (!dropZone.contains(e.relatedTarget)) {
                dropZone.classList.remove('dragover');
            }
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            
            const files = Array.from(e.dataTransfer.files);
            this.handleFiles(files);
        });

        // Click to browse
        dropZone.addEventListener('click', () => {
            this.elements.fileInput.click();
        });
    }

    setupFileInput() {
        this.elements.fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            this.handleFiles(files);
            e.target.value = ''; // Reset input
        });
    }

    async handleFiles(files) {
        console.log('Processing files:', files.map(f => f.name));
        
        for (const file of files) {
            if (this.isValidROMFile(file)) {
                try {
                    await this.loadROMFile(file);
                } catch (error) {
                    console.error('Failed to load ROM:', file.name, error);
                    this.showError(`Failed to load ${file.name}: ${error.message}`);
                }
            } else {
                this.showError(`Unsupported file format: ${file.name}`);
            }
        }
    }

    isValidROMFile(file) {
        const extension = this.getFileExtension(file.name);
        return this.supportedFormats.includes(extension);
    }

    getFileExtension(filename) {
        return filename.substring(filename.lastIndexOf('.')).toLowerCase();
    }

    async loadROMFile(file) {
        console.log('Loading ROM file:', file.name);
        
        // Read file as ArrayBuffer
        const arrayBuffer = await this.readFileAsArrayBuffer(file);
        
        // Create ROM data object
        const romData = {
            name: file.name,
            size: file.size,
            data: arrayBuffer,
            timestamp: Date.now()
        };
        
        // Add to ROM collection
        this.addROM(romData.name, romData);
        
        // Save to localStorage for persistence
        this.saveROMToStorage(romData);
        
        // Update UI
        this.updateROMList();
        
        // Emit event
        this.emit('romLoaded', romData);
        
        console.log('ROM loaded successfully:', file.name);
    }

    readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                resolve(e.target.result);
            };
            
            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };
            
            reader.readAsArrayBuffer(file);
        });
    }

    addROM(name, romData) {
        this.roms.set(name, romData);
        console.log('ROM added to collection:', name);
    }

    getROM(name) {
        return this.roms.get(name);
    }

    removeROM(name) {
        const removed = this.roms.delete(name);
        if (removed) {
            this.removeROMFromStorage(name);
            this.updateROMList();
            console.log('ROM removed:', name);
        }
        return removed;
    }

    saveROMToStorage(romData) {
        try {
            // Convert ArrayBuffer to base64 for storage
            const base64Data = this.arrayBufferToBase64(romData.data);
            
            const storageData = {
                name: romData.name,
                size: romData.size,
                timestamp: romData.timestamp,
                data: base64Data
            };
            
            localStorage.setItem(`rom_${romData.name}`, JSON.stringify(storageData));
            
        } catch (error) {
            console.warn('Failed to save ROM to localStorage:', error);
            // Storage might be full or disabled
        }
    }

    loadSavedROMs() {
        console.log('Loading saved ROMs from localStorage...');
        
        try {
            const romKeys = Object.keys(localStorage).filter(key => key.startsWith('rom_'));
            
            for (const key of romKeys) {
                try {
                    const storageData = JSON.parse(localStorage.getItem(key));
                    
                    // Convert base64 back to ArrayBuffer
                    const arrayBuffer = this.base64ToArrayBuffer(storageData.data);
                    
                    const romData = {
                        name: storageData.name,
                        size: storageData.size,
                        timestamp: storageData.timestamp,
                        data: arrayBuffer
                    };
                    
                    this.addROM(romData.name, romData);
                    
                } catch (error) {
                    console.warn('Failed to load saved ROM:', key, error);
                    // Remove corrupted entry
                    localStorage.removeItem(key);
                }
            }
            
            this.updateROMList();
            console.log(`Loaded ${this.roms.size} saved ROMs`);
            
        } catch (error) {
            console.warn('Failed to load saved ROMs:', error);
        }
    }

    removeROMFromStorage(name) {
        try {
            localStorage.removeItem(`rom_${name}`);
        } catch (error) {
            console.warn('Failed to remove ROM from localStorage:', error);
        }
    }

    arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    base64ToArrayBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    updateROMList() {
        const container = this.elements.romEntries;
        container.innerHTML = '';
        
        if (this.roms.size === 0) {
            container.innerHTML = '<div class="no-roms">No ROMs loaded</div>';
            return;
        }
        
        this.roms.forEach((romData, name) => {
            const entry = this.createROMEntry(romData);
            container.appendChild(entry);
        });
    }

    createROMEntry(romData) {
        const entry = document.createElement('div');
        entry.className = 'rom-entry';
        
        const sizeText = this.formatFileSize(romData.size);
        const dateText = new Date(romData.timestamp).toLocaleDateString();
        
        entry.innerHTML = `
            <div class="rom-info">
                <div class="rom-name">${romData.name}</div>
                <div class="rom-details">
                    <span class="rom-size">${sizeText}</span>
                    <span class="rom-date">${dateText}</span>
                </div>
            </div>
            <div class="rom-actions">
                <button class="rom-action play-btn" title="Play ROM">
                    <i class="fas fa-play"></i>
                </button>
                <button class="rom-action delete-btn" title="Delete ROM">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        // Add event listeners
        const playBtn = entry.querySelector('.play-btn');
        const deleteBtn = entry.querySelector('.delete-btn');
        
        playBtn.addEventListener('click', () => {
            this.emit('romSelected', romData.name);
        });
        
        deleteBtn.addEventListener('click', () => {
            if (confirm(`Delete ROM "${romData.name}"?`)) {
                this.removeROM(romData.name);
            }
        });
        
        return entry;
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    showError(message) {
        // Create error notification
        const error = document.createElement('div');
        error.className = 'rom-error';
        error.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(145deg, #ff3333, #cc0000);
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            font-family: 'Orbitron', monospace;
            z-index: 10000;
            max-width: 300px;
            box-shadow: 0 0 20px rgba(255, 51, 51, 0.5);
            animation: slideInRight 0.3s ease;
        `;
        
        error.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(error);
        
        // Remove after 5 seconds
        setTimeout(() => {
            error.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (error.parentNode) {
                    document.body.removeChild(error);
                }
            }, 300);
        }, 5000);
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

// Add CSS for ROM loader components
const romLoaderStyle = document.createElement('style');
romLoaderStyle.textContent = `
    .no-roms {
        text-align: center;
        color: #666;
        font-style: italic;
        padding: 20px;
    }
    
    .rom-entry {
        background: rgba(0, 0, 0, 0.3);
        border: 1px solid #555;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 8px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.3s ease;
    }
    
    .rom-entry:hover {
        border-color: #00ffff;
        background: rgba(0, 255, 255, 0.1);
        transform: translateX(5px);
    }
    
    .rom-info {
        flex: 1;
    }
    
    .rom-name {
        color: #fff;
        font-weight: bold;
        margin-bottom: 4px;
    }
    
    .rom-details {
        display: flex;
        gap: 15px;
        font-size: 0.8rem;
        color: #aaa;
        font-family: 'Share Tech Mono', monospace;
    }
    
    .rom-actions {
        display: flex;
        gap: 5px;
    }
    
    .rom-action {
        background: none;
        border: 1px solid #666;
        color: #00ffff;
        padding: 6px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 0.9rem;
        transition: all 0.2s ease;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .rom-action:hover {
        border-color: #00ffff;
        background: rgba(0, 255, 255, 0.2);
        transform: scale(1.1);
    }
    
    .play-btn:hover {
        color: #00ff00;
        border-color: #00ff00;
        background: rgba(0, 255, 0, 0.2);
    }
    
    .delete-btn:hover {
        color: #ff6666;
        border-color: #ff6666;
        background: rgba(255, 102, 102, 0.2);
    }
    
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(romLoaderStyle);
