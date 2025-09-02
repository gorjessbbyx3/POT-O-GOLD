/**
 * POT-O-GOLD Game Engine
 * Authentic recreation of the classic 1982 arcade game
 */

class PotOGoldGame {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 800;
        this.height = 600;
        this.isRunning = false;
        this.lastTime = 0;
        
        // Game state
        this.level = 1;
        this.score = 0;
        this.lives = 3;
        this.potValue = 100;
        
        // Irish location names for levels
        this.locations = [
            "Dublin Forest", "Cork Woods", "Galway Grove", "Killarney Glade",
            "Limerick Forest", "Waterford Woods", "Drogheda Grove", "Dundalk Glade",
            "Sligo Forest", "Athlone Woods", "Tralee Grove", "Ennis Glade"
        ];
        
        // Game objects
        this.player = {
            x: 100,
            y: 300,
            width: 20,
            height: 20,
            speed: 150,
            color: '#0088ff'
        };
        
        this.leprechaun = {
            x: 600,
            y: 200,
            width: 25,
            height: 25,
            speed: 80,
            color: '#00ff00',
            direction: 1,
            lastAction: 0
        };
        
        this.pot = {
            x: 400,
            y: 150,
            width: 30,
            height: 30,
            color: '#ffd700',
            glowPhase: 0
        };
        
        this.trees = [];
        this.initializeTrees();
        
        // Input handling
        this.input = {
            targetX: this.player.x,
            targetY: this.player.y,
            moving: false
        };
        
        this.setupCanvas();
    }
    
    setupCanvas() {
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx.imageSmoothingEnabled = false;
    }
    
    initializeTrees() {
        this.trees = [];
        // Generate random trees across the forest
        for (let i = 0; i < 25; i++) {
            this.trees.push({
                x: 50 + Math.random() * (this.width - 100),
                y: 50 + Math.random() * (this.height - 100),
                width: 25,
                height: 25,
                color: '#8B4513', // Brown (untouched)
                value: 0,
                touched: false,
                glowPhase: Math.random() * Math.PI * 2
            });
        }
    }
    
    start() {
        this.isRunning = true;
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
        // Update player movement toward touch target
        if (this.input.moving) {
            const dx = this.input.targetX - this.player.x;
            const dy = this.input.targetY - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                this.player.x += (dx / distance) * this.player.speed * deltaTime;
                this.player.y += (dy / distance) * this.player.speed * deltaTime;
            } else {
                this.input.moving = false;
            }
        }
        
        // Update Leprechaun AI
        this.updateLeprechaun(deltaTime);
        
        // Update pot glow effect
        this.pot.glowPhase += deltaTime * 3;
        
        // Update tree glow effects
        this.trees.forEach(tree => {
            tree.glowPhase += deltaTime * 2;
        });
        
        // Check collisions
        this.checkCollisions();
    }
    
    updateLeprechaun(deltaTime) {
        const leprechaun = this.leprechaun;
        const time = Date.now() / 1000;
        
        // Leprechaun AI: sometimes chase player, sometimes go to pot, sometimes random
        if (time - leprechaun.lastAction > 2) {
            leprechaun.lastAction = time;
            const action = Math.random();
            
            if (action < 0.4) {
                // Chase player
                leprechaun.targetX = this.player.x;
                leprechaun.targetY = this.player.y;
            } else if (action < 0.7) {
                // Go to pot
                leprechaun.targetX = this.pot.x;
                leprechaun.targetY = this.pot.y;
            } else {
                // Random movement
                leprechaun.targetX = 50 + Math.random() * (this.width - 100);
                leprechaun.targetY = 50 + Math.random() * (this.height - 100);
            }
        }
        
        // Move toward target
        if (leprechaun.targetX !== undefined) {
            const dx = leprechaun.targetX - leprechaun.x;
            const dy = leprechaun.targetY - leprechaun.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                leprechaun.x += (dx / distance) * leprechaun.speed * deltaTime;
                leprechaun.y += (dy / distance) * leprechaun.speed * deltaTime;
            }
        }
        
        // Leprechaun removes tree bonuses when near them
        this.trees.forEach(tree => {
            const dx = tree.x - leprechaun.x;
            const dy = tree.y - leprechaun.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 40 && tree.touched) {
                tree.color = '#8B4513';
                tree.value = 0;
                tree.touched = false;
                this.potValue = Math.max(100, this.potValue - 10);
            }
        });
    }
    
    checkCollisions() {
        // Check player-pot collision
        if (this.checkCollision(this.player, this.pot)) {
            this.collectPot();
        }
        
        // Check player-leprechaun collision
        if (this.checkCollision(this.player, this.leprechaun)) {
            this.loseLife();
        }
        
        // Check leprechaun-pot collision
        if (this.checkCollision(this.leprechaun, this.pot)) {
            this.movePot();
        }
    }
    
    checkCollision(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }
    
    handleTouch(x, y) {
        // Convert canvas coordinates
        const rect = this.canvas.getBoundingClientRect();
        const gameX = ((x - rect.left) / rect.width) * this.width;
        const gameY = ((y - rect.top) / rect.height) * this.height;
        
        // Check if touching a tree
        let touchedTree = false;
        this.trees.forEach(tree => {
            const dx = gameX - (tree.x + tree.width / 2);
            const dy = gameY - (tree.y + tree.height / 2);
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 30) {
                this.touchTree(tree);
                touchedTree = true;
            }
        });
        
        // If not touching a tree, move player
        if (!touchedTree) {
            this.input.targetX = gameX - this.player.width / 2;
            this.input.targetY = gameY - this.player.height / 2;
            this.input.moving = true;
        }
    }
    
    touchTree(tree) {
        if (!tree.touched) {
            tree.touched = true;
            // Cycle through colors: brown -> green -> blue -> red -> gold
            const colors = ['#228B22', '#4169E1', '#DC143C', '#FFD700'];
            const values = [10, 20, 50, 100];
            const colorIndex = Math.floor(Math.random() * colors.length);
            
            tree.color = colors[colorIndex];
            tree.value = values[colorIndex];
            this.potValue += tree.value;
            this.score += tree.value;
        }
    }
    
    collectPot() {
        this.score += this.potValue;
        this.level++;
        this.potValue = 100;
        
        // Reset level
        this.initializeTrees();
        this.movePot();
        
        // Reset positions
        this.player.x = 100;
        this.player.y = 300;
        this.leprechaun.x = 600;
        this.leprechaun.y = 200;
    }
    
    movePot() {
        this.pot.x = 50 + Math.random() * (this.width - 100);
        this.pot.y = 50 + Math.random() * (this.height - 100);
    }
    
    loseLife() {
        this.lives--;
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // Reset positions
            this.player.x = 100;
            this.player.y = 300;
            this.leprechaun.x = 600;
            this.leprechaun.y = 200;
        }
    }
    
    gameOver() {
        this.isRunning = false;
        // You could add a game over screen here
        console.log('Game Over! Final Score:', this.score);
    }
    
    render() {
        // Clear canvas with forest background
        this.ctx.fillStyle = '#1a4d1a';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw background pattern
        this.drawForestBackground();
        
        // Draw trees
        this.trees.forEach(tree => this.drawTree(tree));
        
        // Draw pot of gold with glow effect
        this.drawPot();
        
        // Draw player
        this.drawPlayer();
        
        // Draw leprechaun
        this.drawLeprechaun();
        
        // Draw UI
        this.drawUI();
    }
    
    drawForestBackground() {
        // Draw simple grass pattern
        this.ctx.fillStyle = '#2d5a2d';
        for (let x = 0; x < this.width; x += 20) {
            for (let y = 0; y < this.height; y += 20) {
                if ((x + y) % 40 === 0) {
                    this.ctx.fillRect(x, y, 10, 10);
                }
            }
        }
    }
    
    drawTree(tree) {
        // Draw tree shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(tree.x + 2, tree.y + 2, tree.width, tree.height);
        
        // Draw tree with glow if touched
        if (tree.touched) {
            const glow = Math.sin(tree.glowPhase) * 0.3 + 0.7;
            this.ctx.shadowColor = tree.color;
            this.ctx.shadowBlur = 10 * glow;
        }
        
        this.ctx.fillStyle = tree.color;
        this.ctx.fillRect(tree.x, tree.y, tree.width, tree.height);
        
        // Draw tree trunk
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(tree.x + tree.width/3, tree.y + tree.height - 5, tree.width/3, 8);
        
        this.ctx.shadowBlur = 0;
    }
    
    drawPot() {
        const glow = Math.sin(this.pot.glowPhase) * 0.5 + 1;
        
        // Draw pot glow
        this.ctx.shadowColor = '#FFD700';
        this.ctx.shadowBlur = 15 * glow;
        
        // Draw pot
        this.ctx.fillStyle = this.pot.color;
        this.ctx.fillRect(this.pot.x, this.pot.y, this.pot.width, this.pot.height);
        
        // Draw pot details
        this.ctx.fillStyle = '#FFA500';
        this.ctx.fillRect(this.pot.x + 5, this.pot.y + 5, this.pot.width - 10, this.pot.height - 10);
        
        this.ctx.shadowBlur = 0;
    }
    
    drawPlayer() {
        // Draw player shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(this.player.x + 2, this.player.y + 2, this.player.width, this.player.height);
        
        // Draw player
        this.ctx.fillStyle = this.player.color;
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Draw simple details
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(this.player.x + 5, this.player.y + 3, 3, 3);
        this.ctx.fillRect(this.player.x + 12, this.player.y + 3, 3, 3);
    }
    
    drawLeprechaun() {
        // Draw leprechaun shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(this.leprechaun.x + 2, this.leprechaun.y + 2, this.leprechaun.width, this.leprechaun.height);
        
        // Draw leprechaun with slight glow
        this.ctx.shadowColor = '#00FF00';
        this.ctx.shadowBlur = 5;
        
        this.ctx.fillStyle = this.leprechaun.color;
        this.ctx.fillRect(this.leprechaun.x, this.leprechaun.y, this.leprechaun.width, this.leprechaun.height);
        
        // Draw hat
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(this.leprechaun.x + 5, this.leprechaun.y - 5, 15, 8);
        
        this.ctx.shadowBlur = 0;
    }
    
    drawUI() {
        // Set UI font
        this.ctx.font = '20px Orbitron, monospace';
        this.ctx.fillStyle = '#FFD700';
        this.ctx.shadowColor = '#FFD700';
        this.ctx.shadowBlur = 5;
        
        // Draw score
        this.ctx.fillText(`Score: ${this.score}`, 20, 30);
        
        // Draw lives
        this.ctx.fillText(`Lives: ${this.lives}`, 20, 60);
        
        // Draw pot value
        this.ctx.fillText(`Pot Value: ${this.potValue}`, 20, 90);
        
        // Draw level and location
        const location = this.locations[(this.level - 1) % this.locations.length];
        this.ctx.fillText(`Level ${this.level}: ${location}`, 20, this.height - 20);
        
        // Draw instructions
        this.ctx.font = '16px Orbitron, monospace';
        this.ctx.fillStyle = '#00FFFF';
        this.ctx.fillText('Touch trees to change colors • Avoid the Leprechaun • Get the pot!', 200, 30);
        
        this.ctx.shadowBlur = 0;
    }
}