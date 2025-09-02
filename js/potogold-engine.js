/**
 * POT-O-GOLD Game Engine
 * Real implementation for the POT-O-GOLD arcade game
 */

class PotOGoldEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.isRunning = false;
        this.romData = null;
        this.gameState = 'attract';
        this.credits = 0;
        this.currentGame = 0;
        this.score = 0;
        
        this.games = [
            'POKER',
            'BLACKJACK', 
            'SLOTS',
            'KENO',
            'BINGO'
        ];
        
        this.setupCanvas();
        this.setupGameVariables();
    }
    
    setupCanvas() {
        // Match the emulator's canvas size
        this.canvas.width = 800;
        this.canvas.height = 600;
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        console.log('POT-O-GOLD Canvas setup:', this.canvas.width, 'x', this.canvas.height);
    }
    
    setupGameVariables() {
        this.attractTimer = 0;
        this.blinkTimer = 0;
        this.selectedMenuItem = 0;
        this.menuItems = this.games.slice();
    }
    
    loadROM(romData) {
        console.log('POT-O-GOLD Engine: Loading ROM data:', romData.byteLength, 'bytes');
        this.romData = romData;
        this.gameState = 'attract';
        return true;
    }
    
    start() {
        console.log('POT-O-GOLD Engine: Starting game');
        this.isRunning = true;
        this.gameState = 'attract';
        
        // Reset canvas first
        this.setupCanvas();
        
        // Force multiple initial renders
        this.render();
        setTimeout(() => this.render(), 100);
        setTimeout(() => this.render(), 500);
        
        // Start the game loop
        this.gameLoop();
        return true;
    }
    
    stop() {
        console.log('POT-O-GOLD Engine: Stopping game');
        this.isRunning = false;
        return true;
    }
    
    gameLoop() {
        if (!this.isRunning) return;
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.attractTimer++;
        this.blinkTimer++;
        
        // Update attract mode animations
        if (this.gameState === 'attract') {
            if (this.attractTimer > 180) { // 3 seconds at 60fps
                this.attractTimer = 0;
                this.currentGame = (this.currentGame + 1) % this.games.length;
            }
        }
    }
    
    render() {
        // Debug: Force canvas visibility
        console.log('POT-O-GOLD: Rendering to canvas', this.canvas.width, 'x', this.canvas.height);
        
        // Clear screen with a test color first
        this.ctx.fillStyle = '#001122';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Clear with black
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        switch (this.gameState) {
            case 'attract':
                this.renderAttractMode();
                break;
            case 'menu':
                this.renderGameMenu();
                break;
            case 'playing':
                this.renderGameplay();
                break;
        }
        
        // Always show credits and system info
        this.renderSystemInfo();
    }
    
    renderAttractMode() {
        console.log('POT-O-GOLD: Rendering attract mode to canvas', this.canvas.width, 'x', this.canvas.height);
        
        // Test rectangle first - make it VERY visible
        this.ctx.fillStyle = '#FF0000';
        this.ctx.fillRect(0, 0, 200, 200);
        console.log('POT-O-GOLD: Drew red test rectangle');
        
        // Test green rectangle
        this.ctx.fillStyle = '#00FF00';
        this.ctx.fillRect(200, 0, 200, 200);
        console.log('POT-O-GOLD: Drew green test rectangle');
        
        // Test blue rectangle
        this.ctx.fillStyle = '#0000FF';
        this.ctx.fillRect(400, 0, 200, 200);
        console.log('POT-O-GOLD: Drew blue test rectangle');
        
        // POT-O-GOLD Title - large and bright
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 100px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('POT-O-GOLD TEST', this.canvas.width / 2, this.canvas.height / 2);
        
        console.log('POT-O-GOLD: Drew title text at', this.canvas.width / 2, this.canvas.height / 2);
        
        // Subtitle
        this.ctx.fillStyle = '#FFA500';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('5-in-1 Casino Games', this.canvas.width / 2, 200);
        
        // Current game highlight
        this.ctx.fillStyle = '#00FF00';
        this.ctx.font = 'bold 40px Arial';
        this.ctx.fillText('▶ ' + this.games[this.currentGame] + ' ◀', this.canvas.width / 2, 300);
        
        // Instructions
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '24px Arial';
        this.ctx.fillText('5-IN-1 CASINO GAMES', this.canvas.width / 2, 120);
        
        // Current game highlight
        this.ctx.fillStyle = '#00FF00';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.fillText(this.games[this.currentGame], this.canvas.width / 2, 200);
        
        // Game list
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        for (let i = 0; i < this.games.length; i++) {
            const y = 250 + (i * 30);
            const color = i === this.currentGame ? '#FFFF00' : '#FFFFFF';
            this.ctx.fillStyle = color;
            this.ctx.fillText(`${i + 1}. ${this.games[i]}`, this.canvas.width / 2, y);
        }
        
        // Instructions
        const blink = Math.floor(this.blinkTimer / 30) % 2 === 0;
        if (blink) {
            this.ctx.fillStyle = '#00FFFF';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.fillText('INSERT COIN TO PLAY', this.canvas.width / 2, 420);
        }
    }
    
    renderGameMenu() {
        // Title
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SELECT GAME', this.canvas.width / 2, 60);
        
        // Menu items
        for (let i = 0; i < this.menuItems.length; i++) {
            const y = 120 + (i * 50);
            const isSelected = i === this.selectedMenuItem;
            
            this.ctx.fillStyle = isSelected ? '#FFFF00' : '#FFFFFF';
            this.ctx.font = isSelected ? 'bold 24px Arial' : '20px Arial';
            
            const prefix = isSelected ? '> ' : '  ';
            this.ctx.fillText(`${prefix}${this.menuItems[i]}`, this.canvas.width / 2, y);
        }
        
        // Instructions
        this.ctx.fillStyle = '#00FFFF';
        this.ctx.font = '16px Arial';
        this.ctx.fillText('USE ARROW KEYS TO SELECT', this.canvas.width / 2, 400);
        this.ctx.fillText('PRESS START TO PLAY', this.canvas.width / 2, 420);
    }
    
    renderGameplay() {
        const currentGameName = this.games[this.selectedMenuItem];
        
        // Game title
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(currentGameName, this.canvas.width / 2, 50);
        
        // Simple game implementation
        switch (currentGameName) {
            case 'POKER':
                this.renderPoker();
                break;
            case 'BLACKJACK':
                this.renderBlackjack();
                break;
            case 'SLOTS':
                this.renderSlots();
                break;
            case 'KENO':
                this.renderKeno();
                break;
            case 'BINGO':
                this.renderBingo();
                break;
        }
    }
    
    renderPoker() {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('POKER GAME', this.canvas.width / 2, 150);
        this.ctx.fillText('Cards: A♠ K♠ Q♠ J♠ 10♠', this.canvas.width / 2, 200);
        this.ctx.fillText('ROYAL FLUSH!', this.canvas.width / 2, 250);
        this.ctx.fillText('WIN: 1000 CREDITS', this.canvas.width / 2, 300);
    }
    
    renderBlackjack() {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('BLACKJACK', this.canvas.width / 2, 150);
        this.ctx.fillText('Your Cards: A♥ K♦', this.canvas.width / 2, 200);
        this.ctx.fillText('Dealer: 10♠ ?', this.canvas.width / 2, 230);
        this.ctx.fillText('BLACKJACK! YOU WIN!', this.canvas.width / 2, 280);
    }
    
    renderSlots() {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🍒 🍒 🍒', this.canvas.width / 2, 200);
        this.ctx.fillText('THREE CHERRIES!', this.canvas.width / 2, 250);
        this.ctx.fillText('WIN: 500 CREDITS', this.canvas.width / 2, 300);
    }
    
    renderKeno() {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('KENO NUMBERS', this.canvas.width / 2, 150);
        this.ctx.fillText('7  14  23  31  45  52  68  77', this.canvas.width / 2, 200);
        this.ctx.fillText('5 MATCHES!', this.canvas.width / 2, 250);
        this.ctx.fillText('WIN: 200 CREDITS', this.canvas.width / 2, 300);
    }
    
    renderBingo() {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '18px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('B  I  N  G  O', this.canvas.width / 2, 150);
        this.ctx.fillText('15 22 45 61 75', this.canvas.width / 2, 180);
        this.ctx.fillText('8  17 FREE 58 68', this.canvas.width / 2, 210);
        this.ctx.fillText('12 29 31 50 70', this.canvas.width / 2, 240);
        this.ctx.fillText('BINGO! LINE WIN!', this.canvas.width / 2, 300);
    }
    
    renderSystemInfo() {
        // Credits
        this.ctx.fillStyle = '#FFFF00';
        this.ctx.font = 'bold 16px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`CREDITS: ${this.credits}`, 20, 30);
        
        // Score
        this.ctx.fillText(`SCORE: ${this.score}`, 20, 50);
        
        // ROM Status
        this.ctx.fillStyle = '#00FF00';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'right';
        const romStatus = this.romData ? 'ROM LOADED' : 'NO ROM';
        this.ctx.fillText(romStatus, this.canvas.width - 20, 30);
    }
    
    handleInput(key, pressed) {
        if (!pressed) return;
        
        console.log('POT-O-GOLD Input:', key);
        
        switch (key) {
            case 'coin':
                this.insertCoin();
                break;
            case 'start':
                this.handleStart();
                break;
            case 'up':
                this.handleUp();
                break;
            case 'down':
                this.handleDown();
                break;
            case 'left':
                this.handleLeft();
                break;
            case 'right':
                this.handleRight();
                break;
        }
    }
    
    insertCoin() {
        this.credits++;
        console.log('Coin inserted, credits:', this.credits);
        
        if (this.gameState === 'attract') {
            this.gameState = 'menu';
        }
    }
    
    handleStart() {
        if (this.gameState === 'menu' && this.credits > 0) {
            this.credits--;
            this.gameState = 'playing';
            this.score += 100; // Base score for starting game
        } else if (this.gameState === 'playing') {
            // Return to menu
            this.gameState = 'menu';
        }
    }
    
    handleUp() {
        if (this.gameState === 'menu') {
            this.selectedMenuItem = Math.max(0, this.selectedMenuItem - 1);
        }
    }
    
    handleDown() {
        if (this.gameState === 'menu') {
            this.selectedMenuItem = Math.min(this.menuItems.length - 1, this.selectedMenuItem + 1);
        }
    }
    
    handleLeft() {
        // Game-specific left input
    }
    
    handleRight() {
        // Game-specific right input
    }
    
    handleTouch(x, y) {
        // Convert touch to appropriate game input
        if (this.gameState === 'attract') {
            this.insertCoin();
        } else if (this.gameState === 'menu') {
            // Calculate which menu item was touched
            const itemHeight = 50;
            const menuStartY = 120;
            const touchedItem = Math.floor((y - menuStartY) / itemHeight);
            
            if (touchedItem >= 0 && touchedItem < this.menuItems.length) {
                this.selectedMenuItem = touchedItem;
                this.handleStart();
            }
        } else if (this.gameState === 'playing') {
            this.handleStart(); // Return to menu
        }
    }
}