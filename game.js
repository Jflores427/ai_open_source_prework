// Game client for Mini MMORPG
class GameClient {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.worldImage = null;
        this.worldSize = 2048; // World map is 2048x2048 pixels
        
        // Game state
        this.players = {};
        this.avatars = {};
        this.myPlayerId = null;
        this.websocket = null;
        
        // Viewport/camera
        this.viewportX = 0;
        this.viewportY = 0;
        
        // Avatar rendering
        this.avatarSize = 32; // Base avatar size
        this.loadedAvatarImages = {}; // Cache for loaded avatar images
        
        // Movement state
        this.pressedKeys = new Set(); // Track currently pressed keys
        this.movementInterval = null; // Interval for continuous movement
        
        // Smooth rendering
        this.animationId = null; // Animation frame ID
        this.lastRenderTime = 0; // Last render timestamp
        this.interpolatedPlayers = {}; // Interpolated player positions
        this.lastServerUpdate = 0; // Last server update timestamp
        
        // Christmas theming
        this.snowflakes = []; // Array of snowflake objects
        this.christmasTrees = []; // Array of Christmas tree positions
        this.snowTime = 0; // Animation time for snow effects
        this.backgroundAnalysis = null; // Background analysis data
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.loadWorldMap();
        this.connectToServer();
        this.setupKeyboardControls();
        this.setupChristmasTheme();
        this.startAnimationLoop();
    }
    
    setupCanvas() {
        // Set canvas size to fill the browser window
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.centerViewportOnPlayer(); // Re-center viewport on resize
            this.render();
        });
    }
    
    loadWorldMap() {
        this.worldImage = new Image();
        this.worldImage.onload = () => {
            this.render();
        };
        this.worldImage.onerror = () => {
            console.error('Failed to load world map image');
        };
        this.worldImage.src = 'world.jpg';
    }
    
    connectToServer() {
        this.websocket = new WebSocket('wss://codepath-mmorg.onrender.com');
        
        this.websocket.onopen = () => {
            console.log('Connected to game server');
            this.joinGame();
        };
        
        this.websocket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                this.handleServerMessage(message);
            } catch (error) {
                console.error('Error parsing server message:', error);
            }
        };
        
        this.websocket.onclose = () => {
            console.log('Disconnected from game server');
        };
        
        this.websocket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }
    
    joinGame() {
        const joinMessage = {
            action: 'join_game',
            username: 'Josue F.'
        };
        
        this.websocket.send(JSON.stringify(joinMessage));
    }
    
    handleServerMessage(message) {
        switch (message.action) {
            case 'join_game':
                if (message.success) {
                    this.myPlayerId = message.playerId;
                    this.players = message.players;
                    this.avatars = message.avatars;
                    this.loadAvatarImages();
                    this.centerViewportOnPlayer();
                    this.render();
                } else {
                    console.error('Failed to join game:', message.error);
                }
                break;
                
            case 'player_joined':
                this.players[message.player.id] = message.player;
                this.avatars[message.avatar.name] = message.avatar;
                this.loadAvatarImage(message.avatar);
                this.render();
                break;
                
            case 'players_moved':
                this.updatePlayerPositions(message.players);
                break;
                
            case 'player_left':
                delete this.players[message.playerId];
                this.render();
                break;
                
            default:
                console.log('Unknown message type:', message.action);
        }
    }
    
    loadAvatarImages() {
        for (const avatarName in this.avatars) {
            this.loadAvatarImage(this.avatars[avatarName]);
        }
    }
    
    loadAvatarImage(avatar) {
        const avatarName = avatar.name;
        if (this.loadedAvatarImages[avatarName]) return; // Already loaded
        
        this.loadedAvatarImages[avatarName] = {};
        
        // Load frames for each direction
        ['north', 'south', 'east'].forEach(direction => {
            this.loadedAvatarImages[avatarName][direction] = [];
            avatar.frames[direction].forEach((base64Data, frameIndex) => {
                const img = new Image();
                img.onload = () => {
                    this.render(); // Re-render when new images load
                };
                img.src = base64Data;
                this.loadedAvatarImages[avatarName][direction][frameIndex] = img;
            });
        });
    }
    
    centerViewportOnPlayer() {
        if (!this.myPlayerId || !this.players[this.myPlayerId]) return;
        
        const myPlayer = this.players[this.myPlayerId];
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Calculate viewport offset to center player
        this.viewportX = myPlayer.x - centerX;
        this.viewportY = myPlayer.y - centerY;
        
        // Clamp viewport to world boundaries
        this.viewportX = Math.max(0, Math.min(this.viewportX, this.worldSize - this.canvas.width));
        this.viewportY = Math.max(0, Math.min(this.viewportY, this.worldSize - this.canvas.height));
    }
    
    drawWorld() {
        if (!this.worldImage) return;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Calculate visible world area
        const visibleWidth = Math.min(this.canvas.width, this.worldSize - this.viewportX);
        const visibleHeight = Math.min(this.canvas.height, this.worldSize - this.viewportY);
        
        // Draw the visible portion of the world map
        this.ctx.drawImage(
            this.worldImage,
            this.viewportX, this.viewportY, visibleWidth, visibleHeight,  // Source: visible area
            0, 0, visibleWidth, visibleHeight  // Destination: canvas
        );
    }
    
    drawAvatars() {
        for (const playerId in this.players) {
            const player = this.players[playerId];
            this.drawAvatar(player);
        }
    }
    
    drawAvatar(player) {
        const avatarName = player.avatar;
        if (!this.loadedAvatarImages[avatarName]) return;
        
        // Calculate screen position
        const screenX = player.x - this.viewportX;
        const screenY = player.y - this.viewportY;
        
        // Skip if avatar is outside viewport
        if (screenX < -this.avatarSize || screenX > this.canvas.width + this.avatarSize ||
            screenY < -this.avatarSize || screenY > this.canvas.height + this.avatarSize) {
            return;
        }
        
        // Get avatar image
        const direction = player.facing;
        const frameIndex = player.animationFrame || 0;
        let avatarImg;
        
        if (direction === 'west') {
            // Use east frames flipped horizontally for west direction
            avatarImg = this.loadedAvatarImages[avatarName].east[frameIndex];
        } else {
            avatarImg = this.loadedAvatarImages[avatarName][direction][frameIndex];
        }
        
        if (!avatarImg) return;
        
        // Calculate avatar size maintaining aspect ratio
        const aspectRatio = avatarImg.width / avatarImg.height;
        const avatarWidth = this.avatarSize;
        const avatarHeight = this.avatarSize / aspectRatio;
        
        // Draw avatar
        this.ctx.save();
        
        if (direction === 'west') {
            // Flip horizontally for west direction
            this.ctx.scale(-1, 1);
            this.ctx.drawImage(avatarImg, -screenX - avatarWidth/2, screenY - avatarHeight, avatarWidth, avatarHeight);
        } else {
            this.ctx.drawImage(avatarImg, screenX - avatarWidth/2, screenY - avatarHeight, avatarWidth, avatarHeight);
        }
        
        this.ctx.restore();
        
        // Draw username label
        this.drawUsernameLabel(player.username, screenX, screenY - avatarHeight - 5);
    }
    
    drawUsernameLabel(username, x, y) {
        this.ctx.save();
        this.ctx.fillStyle = 'white';
        this.ctx.strokeStyle = 'black';
        this.ctx.lineWidth = 2;
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        
        // Draw text with outline
        this.ctx.strokeText(username, x, y);
        this.ctx.fillText(username, x, y);
        
        this.ctx.restore();
    }
    
    render() {
        this.drawWorld();
        this.drawAvatars();
        this.drawChristmasOverlay();
    }
    
    setupKeyboardControls() {
        document.addEventListener('keydown', (event) => {
            this.handleKeyDown(event);
        });
        
        document.addEventListener('keyup', (event) => {
            this.handleKeyUp(event);
        });
    }
    
    handleKeyDown(event) {
        if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
            return; // Don't handle keys if not connected
        }
        
        const key = event.code;
        const movementKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        
        if (movementKeys.includes(key) && !this.pressedKeys.has(key)) {
            this.pressedKeys.add(key);
            this.startContinuousMovement();
        }
    }
    
    handleKeyUp(event) {
        const key = event.code;
        const movementKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        
        if (movementKeys.includes(key)) {
            this.pressedKeys.delete(key);
            
            // If no movement keys are pressed, stop continuous movement
            const hasMovementKeys = movementKeys.some(moveKey => this.pressedKeys.has(moveKey));
            if (!hasMovementKeys) {
                this.stopContinuousMovement();
            }
        }
    }
    
    sendMoveCommand(key) {
        const directionMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };
        
        const direction = directionMap[key];
        if (direction) {
            const moveMessage = {
                action: 'move',
                direction: direction
            };
            
            this.websocket.send(JSON.stringify(moveMessage));
        }
    }
    
    sendStopCommand() {
        const stopMessage = {
            action: 'stop'
        };
        
        this.websocket.send(JSON.stringify(stopMessage));
    }
    
    startContinuousMovement() {
        // Clear any existing movement interval
        if (this.movementInterval) {
            clearInterval(this.movementInterval);
        }
        
        // Start sending move commands continuously
        this.movementInterval = setInterval(() => {
            if (this.pressedKeys.size > 0) {
                this.sendCurrentMovement();
            }
        }, 50); // Send movement command every 50ms
    }
    
    stopContinuousMovement() {
        if (this.movementInterval) {
            clearInterval(this.movementInterval);
            this.movementInterval = null;
        }
        this.sendStopCommand();
    }
    
    sendCurrentMovement() {
        if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
            return;
        }
        
        // Handle diagonal movement by sending both directions
        const movementKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        const pressedMovementKeys = Array.from(this.pressedKeys).filter(key => movementKeys.includes(key));
        
        if (pressedMovementKeys.length === 1) {
            // Single direction movement
            this.sendMoveCommand(pressedMovementKeys[0]);
        } else if (pressedMovementKeys.length === 2) {
            // Diagonal movement - send both directions
            // The server will handle combining them into diagonal movement
            pressedMovementKeys.forEach(key => {
                this.sendMoveCommand(key);
            });
        }
    }
    
    startAnimationLoop() {
        const animate = (currentTime) => {
            this.animationId = requestAnimationFrame(animate);
            
            // Limit to 60 FPS
            if (currentTime - this.lastRenderTime >= 16.67) {
                this.updateInterpolatedPositions(currentTime);
                this.updateSnowflakes();
                this.render();
                this.lastRenderTime = currentTime;
            }
        };
        
        this.animationId = requestAnimationFrame(animate);
    }
    
    updatePlayerPositions(serverPlayers) {
        const currentTime = performance.now();
        
        // Update server positions and store interpolation data
        for (const playerId in serverPlayers) {
            const serverPlayer = serverPlayers[playerId];
            const currentPlayer = this.players[playerId];
            
            if (currentPlayer) {
                // Store previous position for interpolation
                this.interpolatedPlayers[playerId] = {
                    ...currentPlayer,
                    prevX: currentPlayer.x,
                    prevY: currentPlayer.y,
                    targetX: serverPlayer.x,
                    targetY: serverPlayer.y,
                    startTime: currentTime,
                    duration: 100 // 100ms interpolation duration
                };
            }
            
            // Update the actual player data
            this.players[playerId] = serverPlayer;
        }
        
        this.lastServerUpdate = currentTime;
        
        // Update viewport if our player moved
        if (this.myPlayerId && serverPlayers[this.myPlayerId]) {
            this.centerViewportOnPlayer();
        }
    }
    
    updateInterpolatedPositions(currentTime) {
        for (const playerId in this.interpolatedPlayers) {
            const interpolated = this.interpolatedPlayers[playerId];
            const elapsed = currentTime - interpolated.startTime;
            const progress = Math.min(elapsed / interpolated.duration, 1);
            
            // Smooth interpolation using ease-out
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            // Update interpolated position
            interpolated.x = interpolated.prevX + (interpolated.targetX - interpolated.prevX) * easeProgress;
            interpolated.y = interpolated.prevY + (interpolated.targetY - interpolated.prevY) * easeProgress;
            
            // Remove completed interpolations
            if (progress >= 1) {
                delete this.interpolatedPlayers[playerId];
            }
        }
    }
    
    drawAvatars() {
        for (const playerId in this.players) {
            const player = this.players[playerId];
            
            // Use interpolated position if available, otherwise use server position
            const displayPlayer = this.interpolatedPlayers[playerId] || player;
            
            this.drawAvatar(displayPlayer);
        }
    }
    
    setupChristmasTheme() {
        // Initialize snowflakes
        this.initializeSnowflakes();
        
        // Place Christmas trees in simple, guaranteed locations
        this.placeChristmasTrees();
    }
    
    initializeSnowflakes() {
        this.snowflakes = [];
        for (let i = 0; i < 50; i++) {
            this.snowflakes.push({
                x: Math.random() * this.worldSize,
                y: Math.random() * this.worldSize,
                size: Math.random() * 3 + 1,
                speed: Math.random() * 0.5 + 0.2,
                drift: Math.random() * 0.3 - 0.15
            });
        }
    }
    
    placeChristmasTrees() {
        // Simple, guaranteed Christmas tree placement in the middle of the world
        this.christmasTrees = [
            { x: 1024, y: 1024, size: 40 }, // Center
            { x: 900, y: 900, size: 35 },   // Top-left of center
            { x: 1148, y: 900, size: 45 },  // Top-right of center
            { x: 900, y: 1148, size: 40 },  // Bottom-left of center
            { x: 1148, y: 1148, size: 35 }  // Bottom-right of center
        ];
        
        console.log(`Placed ${this.christmasTrees.length} Christmas trees`);
    }
    
    updateSnowflakes() {
        this.snowTime += 0.01;
        
        this.snowflakes.forEach(snowflake => {
            // Move snowflake down
            snowflake.y += snowflake.speed;
            
            // Add horizontal drift
            snowflake.x += snowflake.drift + Math.sin(this.snowTime + snowflake.x * 0.01) * 0.1;
            
            // Reset if off screen
            if (snowflake.y > this.worldSize) {
                snowflake.y = -10;
                snowflake.x = Math.random() * this.worldSize;
            }
            
            // Keep snowflake within world bounds
            if (snowflake.x < 0) snowflake.x = this.worldSize;
            if (snowflake.x > this.worldSize) snowflake.x = 0;
        });
    }
    
    drawChristmasOverlay() {
        // Draw Christmas color filter
        this.ctx.save();
        this.ctx.globalAlpha = 0.1;
        this.ctx.fillStyle = '#ff6b6b'; // Light red tint
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.globalAlpha = 0.05;
        this.ctx.fillStyle = '#51cf66'; // Light green tint
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();
        
        // Draw snowflakes
        this.drawSnowflakes();
        
        // Draw Christmas trees
        this.drawChristmasTrees();
    }
    
    drawSnowflakes() {
        this.ctx.save();
        this.ctx.fillStyle = 'white';
        
        this.snowflakes.forEach(snowflake => {
            const screenX = snowflake.x - this.viewportX;
            const screenY = snowflake.y - this.viewportY;
            
            // Only draw if in viewport
            if (screenX > -10 && screenX < this.canvas.width + 10 &&
                screenY > -10 && screenY < this.canvas.height + 10) {
                
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, snowflake.size, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
        
        this.ctx.restore();
    }
    
    drawChristmasTrees() {
        this.christmasTrees.forEach(tree => {
            const screenX = tree.x - this.viewportX;
            const screenY = tree.y - this.viewportY;
            
            // Only draw if in viewport
            if (screenX > -tree.size && screenX < this.canvas.width + tree.size &&
                screenY > -tree.size && screenY < this.canvas.height + tree.size) {
                
                this.drawChristmasTree(screenX, screenY, tree.size);
            }
        });
    }
    
    drawChristmasTree(x, y, size) {
        this.ctx.save();
        
        // Tree trunk (more realistic brown)
        this.ctx.fillStyle = '#654321';
        this.ctx.fillRect(x - size * 0.08, y, size * 0.16, size * 0.25);
        
        // Add trunk texture
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(x - size * 0.06, y, size * 0.12, size * 0.2);
        
        // Tree body - multiple layers for realistic look
        // Bottom layer (largest)
        this.ctx.fillStyle = '#0F5132';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size * 0.2);
        this.ctx.lineTo(x - size * 0.5, y);
        this.ctx.lineTo(x + size * 0.5, y);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Middle layer
        this.ctx.fillStyle = '#198754';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size * 0.5);
        this.ctx.lineTo(x - size * 0.4, y - size * 0.2);
        this.ctx.lineTo(x + size * 0.4, y - size * 0.2);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Top layer
        this.ctx.fillStyle = '#20C997';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size * 0.8);
        this.ctx.lineTo(x - size * 0.3, y - size * 0.5);
        this.ctx.lineTo(x + size * 0.3, y - size * 0.5);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Add some snow on branches
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.15, y - size * 0.3, size * 0.03, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(x + size * 0.2, y - size * 0.4, size * 0.025, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(x, y - size * 0.6, size * 0.02, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Christmas lights/ornaments
        const ornaments = [
            { x: -0.25, y: -0.3, color: '#FF0000', size: 0.04 }, // Red
            { x: 0.2, y: -0.4, color: '#FFD700', size: 0.035 },  // Gold
            { x: -0.15, y: -0.5, color: '#FF69B4', size: 0.03 }, // Pink
            { x: 0.25, y: -0.6, color: '#00FF00', size: 0.035 }, // Green
            { x: 0, y: -0.7, color: '#FF4500', size: 0.04 },     // Orange
            { x: -0.2, y: -0.6, color: '#8A2BE2', size: 0.03 }   // Purple
        ];
        
        ornaments.forEach(ornament => {
            this.ctx.fillStyle = ornament.color;
            this.ctx.beginPath();
            this.ctx.arc(x + ornament.x * size, y + ornament.y * size, 
                        ornament.size * size, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Add highlight to ornaments
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.beginPath();
            this.ctx.arc(x + ornament.x * size - ornament.size * size * 0.3, 
                        y + ornament.y * size - ornament.size * size * 0.3, 
                        ornament.size * size * 0.3, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        // Star on top (more detailed)
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        // Outer star
        this.ctx.moveTo(x, y - size - size * 0.15);
        this.ctx.lineTo(x - size * 0.08, y - size - size * 0.05);
        this.ctx.lineTo(x - size * 0.15, y - size);
        this.ctx.lineTo(x - size * 0.05, y - size);
        this.ctx.lineTo(x, y - size + size * 0.05);
        this.ctx.lineTo(x + size * 0.05, y - size);
        this.ctx.lineTo(x + size * 0.15, y - size);
        this.ctx.lineTo(x + size * 0.08, y - size - size * 0.05);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Inner star
        this.ctx.fillStyle = '#FFA500';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size - size * 0.1);
        this.ctx.lineTo(x - size * 0.05, y - size - size * 0.03);
        this.ctx.lineTo(x - size * 0.08, y - size);
        this.ctx.lineTo(x - size * 0.03, y - size);
        this.ctx.lineTo(x, y - size + size * 0.02);
        this.ctx.lineTo(x + size * 0.03, y - size);
        this.ctx.lineTo(x + size * 0.08, y - size);
        this.ctx.lineTo(x + size * 0.05, y - size - size * 0.03);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Add some shadow under the tree
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + size * 0.1, size * 0.3, size * 0.1, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new GameClient();
});
