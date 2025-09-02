/**
 * POT-O-GOLD Multi-Game Casino System
 * Authentic recreation based on Vision Gaming & Technology manual
 * Includes multiple games: Slots, Poker, Keno, Lotto, Bingo, Blackjack
 */

class CasinoPotOGold {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 800;
        this.height = 600;
        this.isRunning = false;
        this.isSpinning = false;
        this.lastTime = 0;
        
        // Game state
        this.credits = 1000;
        this.bet = 5;
        this.minBet = 1;
        this.maxBet = 100;
        this.totalWin = 0;
        this.lastWin = 0;
        
        // Multi-game system state
        this.currentGame = 'MAIN_MENU';
        this.attractMode = false;
        this.attractTimer = 0;
        
        // Available games from the manual
        this.games = {
            'SLOTS': { name: 'Slot Games', enabled: true },
            'POKER': { name: 'Video Poker', enabled: true },
            'KENO': { name: 'TouchEasy Keno', enabled: true },
            'LOTTO': { name: 'Superpick Lotto', enabled: true },
            'BINGO': { name: 'Supergold Bingo', enabled: true },
            'BLACKJACK': { name: 'Black Gold 21', enabled: true }
        };
        
        // Slot machine configuration
        this.reels = [
            { symbols: [], position: 0, targetPosition: 0, spinning: false, speed: 0 },
            { symbols: [], position: 0, targetPosition: 0, spinning: false, speed: 0 },
            { symbols: [], position: 0, targetPosition: 0, spinning: false, speed: 0 },
            { symbols: [], position: 0, targetPosition: 0, spinning: false, speed: 0 },
            { symbols: [], position: 0, targetPosition: 0, spinning: false, speed: 0 }
        ];
        
        // Symbol definitions with weights and payouts
        this.symbolTypes = {
            'POT': { name: 'Pot of Gold', color: '#FFD700', weight: 5, payout: [0, 0, 50, 200, 1000] },
            'COIN': { name: 'Gold Coin', color: '#FFA500', weight: 8, payout: [0, 0, 25, 100, 500] },
            'CLOVER': { name: 'Four Leaf Clover', color: '#00FF00', weight: 12, payout: [0, 0, 15, 50, 200] },
            'HORSE': { name: 'Horseshoe', color: '#C0C0C0', weight: 15, payout: [0, 0, 10, 25, 100] },
            'HAT': { name: 'Leprechaun Hat', color: '#228B22', weight: 20, payout: [0, 0, 5, 15, 50] },
            'RAINBOW': { name: 'Rainbow', color: '#FF69B4', weight: 25, payout: [0, 0, 3, 10, 25] },
            'SEVEN': { name: 'Lucky Seven', color: '#FF0000', weight: 15, payout: [0, 0, 8, 20, 75] }
        };
        
        // UI Elements - Main Menu
        this.menuButtons = [
            { x: 50, y: 150, width: 200, height: 80, game: 'SLOTS', text: 'SLOT GAMES' },
            { x: 300, y: 150, width: 200, height: 80, game: 'POKER', text: 'VIDEO POKER' },
            { x: 550, y: 150, width: 200, height: 80, game: 'KENO', text: 'TOUCHEASY KENO' },
            { x: 50, y: 280, width: 200, height: 80, game: 'LOTTO', text: 'SUPERPICK LOTTO' },
            { x: 300, y: 280, width: 200, height: 80, game: 'BINGO', text: 'SUPERGOLD BINGO' },
            { x: 550, y: 280, width: 200, height: 80, game: 'BLACKJACK', text: 'BLACK GOLD 21' }
        ];
        
        // Slot game buttons (when in slot mode)
        this.slotButtons = {
            spin: { x: 650, y: 500, width: 120, height: 50, text: 'SPIN' },
            maxBet: { x: 500, y: 500, width: 80, height: 35, text: 'MAX BET' },
            betUp: { x: 450, y: 450, width: 40, height: 30, text: '+' },
            betDown: { x: 400, y: 450, width: 40, height: 30, text: '-' },
            mainMenu: { x: 50, y: 550, width: 100, height: 40, text: 'MAIN MENU' }
        };
        
        this.autoSpin = false;
        this.autoSpinCount = 0;
        this.maxAutoSpins = 10;
        
        // Animation state
        this.winAnimationTime = 0;
        this.winFlash = false;
        this.bonusMode = false;
        this.freeSpins = 0;
        
        this.initializeReels();
        this.setupCanvas();
    }
    
    setupCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx.imageSmoothingEnabled = true;
        
        // Force immediate render to main menu
        this.attractMode = false;
        this.currentGame = 'MAIN_MENU';
    }
    
    initializeReels() {
        // Generate symbol sets for each reel
        const symbolKeys = Object.keys(this.symbolTypes);
        
        this.reels.forEach(reel => {
            reel.symbols = [];
            // Create weighted symbol distribution
            for (let i = 0; i < 20; i++) {
                const randomWeight = Math.random() * 100;
                let accumulatedWeight = 0;
                
                for (const symbolKey of symbolKeys) {
                    accumulatedWeight += this.symbolTypes[symbolKey].weight;
                    if (randomWeight <= accumulatedWeight) {
                        reel.symbols.push(symbolKey);
                        break;
                    }
                }
            }
        });
    }
    
    start() {
        this.isRunning = true;
        this.attractMode = false;
        this.currentGame = 'MAIN_MENU';
        this.gameLoop();
    }
    
    stop() {
        this.isRunning = false;
    }
    
    gameLoop(currentTime = 0) {
        if (!this.isRunning) return;
        
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Handle attract mode
        if (this.attractMode) {
            this.attractTimer += deltaTime;
            if (this.attractTimer > 5) { // 5 second attract cycle
                this.attractTimer = 0;
            }
        }
        
        // Update based on current game
        switch (this.currentGame) {
            case 'SLOTS':
                this.updateSlots(deltaTime);
                break;
            case 'MAIN_MENU':
                // Menu doesn't need updates
                break;
            default:
                // Other games would have their own update logic
                break;
        }
        
        // Update win animation
        if (this.winAnimationTime > 0) {
            this.winAnimationTime -= deltaTime;
            this.winFlash = Math.sin(this.winAnimationTime * 10) > 0;
        }
    }
    
    updateSlots(deltaTime) {
        // Update reel spins (same as before)
        let allReelsStopped = true;
        
        this.reels.forEach((reel, index) => {
            if (reel.spinning) {
                allReelsStopped = false;
                reel.position += reel.speed * deltaTime;
                
                // Gradually slow down reel
                reel.speed *= 0.98;
                
                // Stop reel when it reaches target and speed is low enough
                if (reel.speed < 100 && Math.abs(reel.position - reel.targetPosition) < 50) {
                    reel.position = reel.targetPosition;
                    reel.spinning = false;
                    reel.speed = 0;
                }
            }
        });
        
        // Check if all reels stopped
        if (this.isSpinning && allReelsStopped) {
            this.isSpinning = false;
            this.checkWin();
        }
    }
    
    spin() {
        if (this.isSpinning || this.credits < this.bet) return;
        
        this.credits -= this.bet;
        this.lastWin = 0;
        this.isSpinning = true;
        this.winAnimationTime = 0;
        
        // Start all reels spinning
        this.reels.forEach((reel, index) => {
            reel.spinning = true;
            reel.speed = 300 + Math.random() * 200; // Random speed
            
            // Set random target position
            const randomSymbol = Math.floor(Math.random() * reel.symbols.length);
            reel.targetPosition = randomSymbol * 80; // 80 pixels per symbol
        });
    }
    
    checkWin() {
        const visibleSymbols = this.getVisibleSymbols();
        let totalWin = 0;
        
        // Check each payline (we'll use 5 simple horizontal lines)
        for (let line = 0; line < 3; line++) {
            const lineSymbols = visibleSymbols.map(reel => reel[line]);
            const win = this.calculateLineWin(lineSymbols);
            totalWin += win;
        }
        
        // Check for special combinations
        totalWin += this.checkSpecialCombinations(visibleSymbols);
        
        if (totalWin > 0) {
            this.lastWin = totalWin * this.bet;
            this.credits += this.lastWin;
            this.totalWin += this.lastWin;
            this.winAnimationTime = 3.0; // 3 seconds of win animation
            
            // Check for bonus features
            if (this.hasScatterSymbols(visibleSymbols)) {
                this.triggerFreeSpins();
            }
        }
    }
    
    getVisibleSymbols() {
        return this.reels.map(reel => {
            const symbolIndex = Math.floor(reel.position / 80);
            return [
                reel.symbols[symbolIndex % reel.symbols.length],
                reel.symbols[(symbolIndex + 1) % reel.symbols.length],
                reel.symbols[(symbolIndex + 2) % reel.symbols.length]
            ];
        });
    }
    
    calculateLineWin(lineSymbols) {
        // Count consecutive matching symbols from left
        const firstSymbol = lineSymbols[0];
        let count = 1;
        
        for (let i = 1; i < lineSymbols.length; i++) {
            if (lineSymbols[i] === firstSymbol) {
                count++;
            } else {
                break;
            }
        }
        
        if (count >= 3) {
            const symbolData = this.symbolTypes[firstSymbol];
            return symbolData.payout[count - 1] || 0;
        }
        
        return 0;
    }
    
    checkSpecialCombinations(visibleSymbols) {
        let bonus = 0;
        
        // Full screen POT symbols = mega jackpot
        const allSymbols = visibleSymbols.flat();
        const potCount = allSymbols.filter(s => s === 'POT').length;
        
        if (potCount >= 10) {
            bonus += 5000; // Mega jackpot
        } else if (potCount >= 7) {
            bonus += 1000; // Big win
        }
        
        return bonus;
    }
    
    hasScatterSymbols(visibleSymbols) {
        const allSymbols = visibleSymbols.flat();
        const rainbowCount = allSymbols.filter(s => s === 'RAINBOW').length;
        return rainbowCount >= 3;
    }
    
    triggerFreeSpins() {
        this.freeSpins += 10;
        this.bonusMode = true;
    }
    
    handleTouch(x, y) {
        // Exit attract mode on any touch
        if (this.attractMode) {
            this.attractMode = false;
        }
        
        if (this.currentGame === 'MAIN_MENU') {
            // Check menu button touches
            for (const button of this.menuButtons) {
                if (x >= button.x && x <= button.x + button.width &&
                    y >= button.y && y <= button.y + button.height) {
                    this.selectGame(button.game);
                    break;
                }
            }
        } else if (this.currentGame === 'SLOTS') {
            // Check slot button touches
            for (const [buttonName, button] of Object.entries(this.slotButtons)) {
                if (x >= button.x && x <= button.x + button.width &&
                    y >= button.y && y <= button.y + button.height) {
                    this.handleSlotButtonPress(buttonName);
                    break;
                }
            }
        }
    }
    
    handleKeyInput(key) {
        // Handle keyboard shortcuts
        if (key === 'menu' || key === 'escape') {
            this.currentGame = 'MAIN_MENU';
            this.attractMode = false;
        }
    }
    
    selectGame(gameType) {
        this.currentGame = gameType;
        console.log('Selected game:', gameType);
        
        // Initialize game-specific data if needed
        if (gameType === 'SLOTS') {
            // Slots already initialized
        } else {
            // Other games would be implemented here
            console.log('Game not yet implemented:', gameType);
        }
    }
    
    handleSlotButtonPress(buttonName) {
        switch (buttonName) {
            case 'spin':
                if (!this.isSpinning && this.credits >= this.bet) {
                    this.spin();
                }
                break;
                
            case 'maxBet':
                this.bet = this.maxBet;
                break;
                
            case 'betUp':
                this.bet = Math.min(this.bet + 1, this.maxBet);
                break;
                
            case 'betDown':
                this.bet = Math.max(this.bet - 1, this.minBet);
                break;
                
            case 'mainMenu':
                this.currentGame = 'MAIN_MENU';
                break;
        }
    }
    
    render() {
        // Clear canvas with gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1a0033');
        gradient.addColorStop(0.5, '#330066');
        gradient.addColorStop(1, '#1a0033');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        if (this.attractMode) {
            this.drawAttractMode();
        } else {
            switch (this.currentGame) {
                case 'MAIN_MENU':
                    this.drawMainMenu();
                    break;
                case 'SLOTS':
                    this.drawSlotsGame();
                    break;
                default:
                    this.drawGamePlaceholder();
                    break;
            }
        }
        
        // Draw win effects
        if (this.winAnimationTime > 0) {
            this.drawWinEffects();
        }
    }
    
    drawAttractMode() {
        // Animated attract screen
        const time = this.attractTimer;
        const phase = Math.sin(time * 2) * 0.5 + 0.5;
        
        // Title with animation
        this.ctx.font = 'bold 48px Orbitron, serif';
        this.ctx.fillStyle = `hsl(${time * 60}, 80%, ${50 + phase * 30}%)`;
        this.ctx.shadowColor = this.ctx.fillStyle;
        this.ctx.shadowBlur = 20;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('POT-O-GOLD', this.width / 2, 150);
        this.ctx.fillText('GAMING SYSTEM', this.width / 2, 200);
        
        // Instructions
        this.ctx.font = 'bold 24px Orbitron, serif';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.shadowBlur = 10;
        this.ctx.fillText('TOUCH SCREEN TO BEGIN', this.width / 2, 350);
        
        // Game icons cycling
        const gameNames = Object.keys(this.games);
        const currentGameIndex = Math.floor(time * 2) % gameNames.length;
        this.ctx.font = 'bold 20px Orbitron, serif';
        this.ctx.fillStyle = '#00FF00';
        this.ctx.fillText(`Featured: ${this.games[gameNames[currentGameIndex]].name}`, this.width / 2, 450);
        
        this.ctx.shadowBlur = 0;
    }
    
    drawMainMenu() {
        // Title
        this.ctx.font = 'bold 36px Orbitron, serif';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.shadowColor = '#FFD700';
        this.ctx.shadowBlur = 15;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('POT-O-GOLD GAMING SYSTEM', this.width / 2, 80);
        this.ctx.shadowBlur = 0;
        
        // Game selection buttons
        for (const button of this.menuButtons) {
            this.drawMenuButton(button);
        }
        
        // Credits display
        this.ctx.font = 'bold 24px Orbitron, serif';
        this.ctx.fillStyle = '#00FF00';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`CREDITS: ${this.credits}`, 50, 500);
        
        // Instructions
        this.ctx.font = '18px Orbitron, serif';
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SELECT A GAME TO PLAY', this.width / 2, 550);
    }
    
    drawMenuButton(button) {
        const enabled = this.games[button.game].enabled;
        
        // Button background
        this.ctx.fillStyle = enabled ? '#006600' : '#333';
        this.ctx.fillRect(button.x, button.y, button.width, button.height);
        
        // Button border
        this.ctx.strokeStyle = enabled ? '#00FF00' : '#666';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(button.x, button.y, button.width, button.height);
        
        // Button text
        this.ctx.fillStyle = enabled ? '#FFFFFF' : '#999';
        this.ctx.font = 'bold 16px Orbitron, serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(button.text, button.x + button.width/2, button.y + button.height/2);
    }
    
    drawSlotsGame() {
        // Title
        this.drawTitle();
        
        // Draw slot machine
        this.drawSlotMachine();
        
        // Draw slot UI
        this.drawSlotUI();
    }
    
    drawGamePlaceholder() {
        // Placeholder for other games
        this.ctx.font = 'bold 36px Orbitron, serif';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GAME COMING SOON', this.width / 2, 200);
        
        this.ctx.font = 'bold 24px Orbitron, serif';
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillText(`Current Game: ${this.currentGame}`, this.width / 2, 250);
        
        // Back button
        this.ctx.fillStyle = '#006600';
        this.ctx.fillRect(350, 350, 100, 50);
        this.ctx.strokeStyle = '#00FF00';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(350, 350, 100, 50);
        
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 16px Orbitron, serif';
        this.ctx.fillText('BACK', 400, 380);
    }
    
    drawTitle() {
        this.ctx.font = 'bold 36px Orbitron, serif';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.shadowColor = '#FFD700';
        this.ctx.shadowBlur = 15;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('POT-O-GOLD CASINO', this.width / 2, 50);
        this.ctx.shadowBlur = 0;
    }
    
    drawSlotMachine() {
        // Draw reel backgrounds
        const reelWidth = 120;
        const reelHeight = 240;
        const startX = 50;
        const startY = 100;
        
        // Machine frame
        this.ctx.fillStyle = '#444';
        this.ctx.fillRect(startX - 10, startY - 10, reelWidth * 5 + 20, reelHeight + 20);
        
        this.reels.forEach((reel, index) => {
            const x = startX + index * reelWidth;
            const y = startY;
            
            // Reel background
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(x, y, reelWidth, reelHeight);
            
            // Draw symbols
            this.drawReelSymbols(reel, x, y, reelWidth);
            
            // Reel border
            this.ctx.strokeStyle = '#FFD700';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x, y, reelWidth, reelHeight);
        });
        
        // Draw paylines
        this.drawPaylines(startX, startY, reelWidth * 5, reelHeight);
    }
    
    drawReelSymbols(reel, x, y, width) {
        const symbolHeight = 80;
        const basePosition = reel.position % (reel.symbols.length * symbolHeight);
        
        // Draw symbols visible in the reel window
        for (let i = -1; i < 4; i++) {
            const symbolY = y + i * symbolHeight - basePosition;
            const symbolIndex = Math.floor((basePosition + i * symbolHeight) / symbolHeight);
            const symbol = reel.symbols[((symbolIndex % reel.symbols.length) + reel.symbols.length) % reel.symbols.length];
            
            if (symbolY > y - symbolHeight && symbolY < y + 240) {
                this.drawSymbol(symbol, x + width/2, symbolY + symbolHeight/2, width * 0.8);
            }
        }
    }
    
    drawSymbol(symbolKey, x, y, size) {
        const symbol = this.symbolTypes[symbolKey];
        
        this.ctx.fillStyle = symbol.color;
        this.ctx.font = `bold ${size/4}px Orbitron, serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // Draw symbol background
        this.ctx.beginPath();
        this.ctx.arc(x, y, size/3, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fill();
        
        // Draw symbol text/icon
        this.ctx.fillStyle = symbol.color;
        this.ctx.shadowColor = symbol.color;
        this.ctx.shadowBlur = 5;
        
        switch (symbolKey) {
            case 'POT':
                this.ctx.fillText('🏆', x, y);
                break;
            case 'COIN':
                this.ctx.fillText('🪙', x, y);
                break;
            case 'CLOVER':
                this.ctx.fillText('🍀', x, y);
                break;
            case 'HORSE':
                this.ctx.fillText('🐎', x, y);
                break;
            case 'HAT':
                this.ctx.fillText('🎩', x, y);
                break;
            case 'RAINBOW':
                this.ctx.fillText('🌈', x, y);
                break;
            case 'SEVEN':
                this.ctx.fillText('7', x, y);
                break;
        }
        
        this.ctx.shadowBlur = 0;
    }
    
    drawPaylines(x, y, width, height) {
        this.ctx.strokeStyle = 'rgba(255, 255, 0, 0.3)';
        this.ctx.lineWidth = 2;
        
        // Draw 3 horizontal paylines
        for (let i = 0; i < 3; i++) {
            const lineY = y + 40 + i * 80;
            this.ctx.beginPath();
            this.ctx.moveTo(x, lineY);
            this.ctx.lineTo(x + width, lineY);
            this.ctx.stroke();
        }
    }
    
    drawSlotUI() {
        // Draw info panel
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(50, 380, 700, 120);
        this.ctx.strokeStyle = '#FFD700';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(50, 380, 700, 120);
        
        // Draw credits and bet info
        this.ctx.font = 'bold 24px Orbitron, serif';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText(`CREDITS: ${this.credits}`, 70, 410);
        this.ctx.fillText(`BET: ${this.bet}`, 70, 440);
        this.ctx.fillText(`LAST WIN: ${this.lastWin}`, 70, 470);
        
        // Draw slot buttons
        for (const [buttonName, button] of Object.entries(this.slotButtons)) {
            this.drawButton(button, this.getSlotButtonState(buttonName));
        }
        
        // Draw bonus mode indicator
        if (this.bonusMode || this.freeSpins > 0) {
            this.ctx.fillStyle = '#FF69B4';
            this.ctx.font = 'bold 20px Orbitron, serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`FREE SPINS: ${this.freeSpins}`, 400, 375);
        }
    }
    
    drawButton(button, enabled) {
        // Button background
        this.ctx.fillStyle = enabled ? '#006600' : '#333';
        this.ctx.fillRect(button.x, button.y, button.width, button.height);
        
        // Button border
        this.ctx.strokeStyle = enabled ? '#00FF00' : '#666';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(button.x, button.y, button.width, button.height);
        
        // Button text
        this.ctx.fillStyle = enabled ? '#FFFFFF' : '#999';
        this.ctx.font = 'bold 16px Orbitron, serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(button.text, button.x + button.width/2, button.y + button.height/2);
    }
    
    getSlotButtonState(buttonName) {
        switch (buttonName) {
            case 'spin':
                return !this.isSpinning && this.credits >= this.bet;
            default:
                return true;
        }
    }
    
    drawWinEffects() {
        if (this.winFlash) {
            // Flash effect
            this.ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            
            // Win text
            this.ctx.font = 'bold 48px Orbitron, serif';
            this.ctx.fillStyle = '#FFD700';
            this.ctx.shadowColor = '#FFD700';
            this.ctx.shadowBlur = 20;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`WIN ${this.lastWin}!`, this.width/2, this.height/2);
            this.ctx.shadowBlur = 0;
        }
    }
}