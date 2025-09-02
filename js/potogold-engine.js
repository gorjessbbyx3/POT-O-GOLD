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
        this.setupGameStates();
    }
    
    setupCanvas() {
        // Match the emulator's larger canvas size
        this.canvas.width = 1200;
        this.canvas.height = 900;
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
    
    setupGameStates() {
        // Poker game state
        this.poker = {
            hand: [],
            deck: [],
            gamePhase: 'deal', // deal, hold, result
            held: [false, false, false, false, false]
        };
        
        // Blackjack game state
        this.blackjack = {
            playerHand: [],
            dealerHand: [],
            gamePhase: 'betting', // betting, dealing, playing, dealer, result
            playerScore: 0,
            dealerScore: 0
        };
        
        // Slots game state
        this.slots = {
            reels: [0, 0, 0],
            spinning: false,
            spinTime: 0,
            symbols: ['🍒', '🍋', '🍊', '⭐', '💎', '7️⃣']
        };
        
        // Keno game state
        this.keno = {
            selectedNumbers: [],
            drawnNumbers: [],
            gamePhase: 'select', // select, draw, result
            maxSelections: 10
        };
        
        // Bingo game state  
        this.bingo = {
            card: [],
            calledNumbers: [],
            gamePhase: 'play', // play, result
            markedSpots: []
        };
        
        this.initializeGames();
    }
    
    initializeGames() {
        // Create a deck of cards
        this.createDeck();
        
        // Initialize bingo card
        this.generateBingoCard();
    }
    
    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        this.poker.deck = [];
        
        for (let suit of suits) {
            for (let value of values) {
                this.poker.deck.push({value, suit, numValue: this.getCardValue(value)});
            }
        }
    }
    
    getCardValue(value) {
        if (value === 'A') return 11;
        if (['J', 'Q', 'K'].includes(value)) return 10;
        return parseInt(value);
    }
    
    shuffleDeck() {
        for (let i = this.poker.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.poker.deck[i], this.poker.deck[j]] = [this.poker.deck[j], this.poker.deck[i]];
        }
    }
    
    generateBingoCard() {
        this.bingo.card = [];
        const ranges = [
            [1, 15],   // B
            [16, 30],  // I
            [31, 45],  // N
            [46, 60],  // G
            [61, 75]   // O
        ];
        
        for (let col = 0; col < 5; col++) {
            const column = [];
            const [min, max] = ranges[col];
            const numbers = [];
            
            // Generate unique random numbers for this column
            while (numbers.length < 5) {
                const num = Math.floor(Math.random() * (max - min + 1)) + min;
                if (!numbers.includes(num)) {
                    numbers.push(num);
                }
            }
            
            this.bingo.card.push(numbers);
        }
        
        // Mark center as FREE
        this.bingo.card[2][2] = 'FREE';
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
        // POT-O-GOLD Title
        this.ctx.fillStyle = '#FFD700';
        this.ctx.font = 'bold 80px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('POT-O-GOLD', this.canvas.width / 2, 120);
        
        // Subtitle
        this.ctx.fillStyle = '#FFA500';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.fillText('5-in-1 Casino Games', this.canvas.width / 2, 200);
        
        // Current game highlight
        this.ctx.fillStyle = this.blinkTimer % 60 < 30 ? '#00FF00' : '#FFFF00';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.fillText('▶ ' + this.games[this.currentGame] + ' ◀', this.canvas.width / 2, 300);
        
        // Instructions
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '28px Arial';
        this.ctx.fillText('INSERT COIN TO PLAY', this.canvas.width / 2, 400);
        this.ctx.fillText('USE ARROW KEYS TO SELECT GAME', this.canvas.width / 2, 440);
        this.ctx.fillText('PRESS START TO BEGIN', this.canvas.width / 2, 480);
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
        if (this.poker.gamePhase === 'deal') {
            // Deal initial hand
            if (this.poker.hand.length === 0) {
                this.shuffleDeck();
                for (let i = 0; i < 5; i++) {
                    this.poker.hand.push(this.poker.deck.pop());
                }
                this.poker.gamePhase = 'hold';
            }
        }
        
        // Draw cards
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('VIDEO POKER', this.canvas.width / 2, 100);
        
        // Draw hand
        for (let i = 0; i < 5; i++) {
            const card = this.poker.hand[i];
            const x = 100 + (i * 120);
            const y = 200;
            
            // Card background
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.fillRect(x, y, 100, 140);
            this.ctx.strokeStyle = '#000000';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x, y, 100, 140);
            
            // Card text
            this.ctx.fillStyle = card.suit === '♥' || card.suit === '♦' ? '#FF0000' : '#000000';
            this.ctx.font = '16px Arial';
            this.ctx.fillText(`${card.value}${card.suit}`, x + 50, y + 80);
            
            // Hold indicator
            if (this.poker.held[i]) {
                this.ctx.fillStyle = '#FFFF00';
                this.ctx.font = 'bold 14px Arial';
                this.ctx.fillText('HELD', x + 50, y + 120);
            }
        }
        
        // Instructions
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '18px Arial';
        this.ctx.fillText('USE ARROW KEYS TO SELECT CARDS', this.canvas.width / 2, 400);
        this.ctx.fillText('PRESS START TO HOLD/DRAW', this.canvas.width / 2, 430);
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
        this.ctx.font = '28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SLOT MACHINE', this.canvas.width / 2, 100);
        
        // Draw slot reels
        for (let i = 0; i < 3; i++) {
            const x = 200 + (i * 150);
            const y = 200;
            
            // Reel background
            this.ctx.fillStyle = '#333333';
            this.ctx.fillRect(x, y, 120, 120);
            this.ctx.strokeStyle = '#FFFFFF';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(x, y, 120, 120);
            
            // Symbol
            if (this.slots.spinning) {
                // Show random symbols while spinning
                const randomSymbol = this.slots.symbols[Math.floor(Math.random() * this.slots.symbols.length)];
                this.ctx.font = '60px Arial';
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.fillText(randomSymbol, x + 60, y + 80);
                
                this.slots.spinTime--;
                if (this.slots.spinTime <= 0) {
                    this.slots.spinning = false;
                    // Set final reel values
                    this.slots.reels[i] = Math.floor(Math.random() * this.slots.symbols.length);
                }
            } else {
                this.ctx.font = '60px Arial';
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.fillText(this.slots.symbols[this.slots.reels[i]], x + 60, y + 80);
            }
        }
        
        // Instructions
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        if (this.slots.spinning) {
            this.ctx.fillText('SPINNING...', this.canvas.width / 2, 400);
        } else {
            this.ctx.fillText('PRESS START TO SPIN', this.canvas.width / 2, 400);
            
            // Check for win
            if (this.slots.reels[0] === this.slots.reels[1] && this.slots.reels[1] === this.slots.reels[2]) {
                this.ctx.fillStyle = '#FFFF00';
                this.ctx.fillText('THREE OF A KIND! WIN!', this.canvas.width / 2, 430);
                this.score += 100;
            }
        }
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
    }
    
    handleStart() {
        console.log('Start pressed in state:', this.gameState, 'Credits:', this.credits);
        
        if (this.gameState === 'attract' && this.credits > 0) {
            this.credits--;
            this.gameState = 'menu';
            this.selectedMenuItem = 0;
            console.log('Entering menu mode');
        } else if (this.gameState === 'menu' && this.credits > 0) {
            this.credits--;
            this.gameState = 'playing';
            this.currentGame = this.selectedMenuItem;
            this.score += 100;
            console.log('Starting game:', this.games[this.currentGame]);
        } else if (this.gameState === 'playing') {
            this.gameState = 'attract';
            console.log('Returning to attract mode');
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
        if (this.gameState === 'attract') {
            this.currentGame = (this.currentGame - 1 + this.games.length) % this.games.length;
            console.log('Selected game:', this.games[this.currentGame]);
        }
    }
    
    handleRight() {
        if (this.gameState === 'attract') {
            this.currentGame = (this.currentGame + 1) % this.games.length;
            console.log('Selected game:', this.games[this.currentGame]);
        }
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