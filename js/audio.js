/**
 * Arcade Audio System
 * Manages Web Audio API for game sound output
 */

class ArcadeAudio {
    constructor() {
        this.audioContext = null;
        this.gainNode = null;
        this.analyser = null;
        this.isInitialized = false;
        this.isMuted = false;
        this.volume = 0.7;
        
        // Audio buffer for MAME output
        this.audioBuffer = null;
        this.audioSource = null;
        this.sampleRate = 44100;
        this.bufferSize = 1024;
        
        // Sound effect samples
        this.soundEffects = new Map();
        
        this.eventListeners = {};
    }

    async init() {
        console.log('Initializing audio system...');
        
        try {
            // Create audio context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Resume context if suspended (required by browsers)
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }
            
            // Create gain node for volume control
            this.gainNode = this.audioContext.createGain();
            this.gainNode.gain.value = this.volume;
            this.gainNode.connect(this.audioContext.destination);
            
            // Create analyser for visualization
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.connect(this.gainNode);
            
            // Load sound effects
            await this.loadSoundEffects();
            
            this.isInitialized = true;
            console.log('Audio system initialized');
            
        } catch (error) {
            console.error('Failed to initialize audio system:', error);
            throw error;
        }
    }

    async loadSoundEffects() {
        console.log('Loading sound effects...');
        
        // Load common arcade sound effects
        const soundEffects = {
            coin: this.generateCoinSound(),
            start: this.generateStartSound(),
            select: this.generateSelectSound(),
            error: this.generateErrorSound()
        };
        
        for (const [name, generator] of Object.entries(soundEffects)) {
            try {
                const buffer = await generator;
                this.soundEffects.set(name, buffer);
                console.log(`Loaded sound effect: ${name}`);
            } catch (error) {
                console.warn(`Failed to load sound effect ${name}:`, error);
            }
        }
    }

    async generateCoinSound() {
        // Generate a classic arcade coin insert sound
        const duration = 0.3;
        const buffer = this.audioContext.createBuffer(1, duration * this.sampleRate, this.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < data.length; i++) {
            const time = i / this.sampleRate;
            const frequency = 800 + Math.sin(time * 100) * 200;
            const envelope = Math.exp(-time * 8);
            data[i] = Math.sin(frequency * time * Math.PI * 2) * envelope * 0.3;
        }
        
        return buffer;
    }

    async generateStartSound() {
        // Generate a game start sound
        const duration = 0.5;
        const buffer = this.audioContext.createBuffer(1, duration * this.sampleRate, this.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < data.length; i++) {
            const time = i / this.sampleRate;
            const frequency = 220 + time * 440;
            const envelope = Math.exp(-time * 3);
            data[i] = Math.sin(frequency * time * Math.PI * 2) * envelope * 0.2;
        }
        
        return buffer;
    }

    async generateSelectSound() {
        // Generate a selection/menu sound
        const duration = 0.1;
        const buffer = this.audioContext.createBuffer(1, duration * this.sampleRate, this.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < data.length; i++) {
            const time = i / this.sampleRate;
            const frequency = 1000;
            const envelope = Math.exp(-time * 20);
            data[i] = Math.sin(frequency * time * Math.PI * 2) * envelope * 0.15;
        }
        
        return buffer;
    }

    async generateErrorSound() {
        // Generate an error sound
        const duration = 0.2;
        const buffer = this.audioContext.createBuffer(1, duration * this.sampleRate, this.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < data.length; i++) {
            const time = i / this.sampleRate;
            const frequency = 150 + Math.sin(time * 50) * 50;
            const envelope = Math.exp(-time * 10);
            data[i] = Math.sin(frequency * time * Math.PI * 2) * envelope * 0.25;
        }
        
        return buffer;
    }

    playSoundEffect(name) {
        if (!this.isInitialized || this.isMuted) return;
        
        const buffer = this.soundEffects.get(name);
        if (!buffer) {
            console.warn(`Sound effect not found: ${name}`);
            return;
        }
        
        try {
            const source = this.audioContext.createBufferSource();
            source.buffer = buffer;
            source.connect(this.gainNode);
            source.start();
            
        } catch (error) {
            console.warn(`Failed to play sound effect ${name}:`, error);
        }
    }

    // Handle audio data from MAME emulator
    processAudioData(audioData) {
        if (!this.isInitialized || this.isMuted) return;
        
        try {
            // Convert audio data to Web Audio format
            const buffer = this.audioContext.createBuffer(
                1, // mono
                audioData.length,
                this.sampleRate
            );
            
            const channelData = buffer.getChannelData(0);
            
            // Convert audio data format if needed
            if (audioData instanceof Int16Array) {
                // Convert 16-bit PCM to float
                for (let i = 0; i < audioData.length; i++) {
                    channelData[i] = audioData[i] / 32768.0;
                }
            } else if (audioData instanceof Float32Array) {
                channelData.set(audioData);
            } else {
                console.warn('Unsupported audio data format');
                return;
            }
            
            // Play the audio buffer
            const source = this.audioContext.createBufferSource();
            source.buffer = buffer;
            source.connect(this.analyser);
            source.start();
            
        } catch (error) {
            console.warn('Failed to process audio data:', error);
        }
    }

    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
        
        if (this.gainNode) {
            this.gainNode.gain.setValueAtTime(this.volume, this.audioContext.currentTime);
        }
        
        this.emit('volumeChanged', this.volume);
    }

    getVolume() {
        return this.volume;
    }

    setMuted(muted) {
        this.isMuted = muted;
        
        if (this.gainNode) {
            const targetVolume = muted ? 0 : this.volume;
            this.gainNode.gain.setValueAtTime(targetVolume, this.audioContext.currentTime);
        }
        
        this.emit('muteChanged', this.isMuted);
    }

    isMuted() {
        return this.isMuted;
    }

    // Get audio visualization data
    getVisualizationData() {
        if (!this.analyser) return null;
        
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        this.analyser.getByteFrequencyData(dataArray);
        
        return dataArray;
    }

    // Create audio visualizer
    createVisualizer(canvas) {
        if (!canvas || !this.analyser) return null;
        
        const ctx = canvas.getContext('2d');
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const draw = () => {
            this.analyser.getByteFrequencyData(dataArray);
            
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const barWidth = (canvas.width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;
            
            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * canvas.height;
                
                const r = barHeight + 25 * (i / bufferLength);
                const g = 250 * (i / bufferLength);
                const b = 50;
                
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                
                x += barWidth + 1;
            }
            
            requestAnimationFrame(draw);
        };
        
        draw();
        return { stop: () => {} }; // Return control object
    }

    // Resume audio context (required for user interaction)
    async resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
            console.log('Audio context resumed');
        }
    }

    // Suspend audio context
    async suspend() {
        if (this.audioContext && this.audioContext.state === 'running') {
            await this.audioContext.suspend();
            console.log('Audio context suspended');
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

// Auto-resume audio on user interaction
document.addEventListener('click', async () => {
    if (window.mameArcade && window.mameArcade.audio) {
        await window.mameArcade.audio.resume();
    }
}, { once: true });

// Play sound effects for UI interactions
document.addEventListener('DOMContentLoaded', () => {
    // Add sound effects to buttons
    document.querySelectorAll('.arcade-button, .system-button').forEach(button => {
        button.addEventListener('click', () => {
            if (window.mameArcade && window.mameArcade.audio) {
                window.mameArcade.audio.playSoundEffect('select');
            }
        });
    });
    
    // Coin sound for coin button
    const coinButton = document.getElementById('btn-coin');
    if (coinButton) {
        coinButton.addEventListener('click', () => {
            if (window.mameArcade && window.mameArcade.audio) {
                window.mameArcade.audio.playSoundEffect('coin');
            }
        });
    }
    
    // Start sound for start button
    const startButton = document.getElementById('btn-start');
    if (startButton) {
        startButton.addEventListener('click', () => {
            if (window.mameArcade && window.mameArcade.audio) {
                window.mameArcade.audio.playSoundEffect('start');
            }
        });
    }
});
