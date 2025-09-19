# Mini Multiplayer Online Role Playing Game

Welcome to the world's simplest multiplayer game, where all you can do is hang out, and walk around!

In order to join the shared game server, build your own web client. Your web client is responsible for:

- Drawing the world map that the avatars walk around on
- Connecting to the game server
- Drawing all avatars on the map
- Sending move commands for your avatar
- Subscribing to the movements of all other players

Your web client will be a simple HTML and CSS file that you will open directly with your browser (no server required).

There is a provided 'world.jpg', but you can use any image that is 2048x2048.

![Animation of game demo](mmorpg.gif)

## WebSocket Messaging Protocol

### Connection

Establishing a websocket connection with the shared game server will give you the ability to send commands to the server, as well as receive messages that the server broadcasts. For example, the server periodically broadcasts an update on player positions that have moved.

- **URL**: `wss://codepath-mmorg.onrender.com`
- **Format**: JSON over WebSocket

### Message Types

#### 1. Join Game

The client should send the "join_game" message to the server upon startup. The server will respond with a unique player id, as well as information for all players, and all available avatar images.

Note: upon joining, it's optional to pass in an avatar. Avatars use 3 frames in each direction to animate walking.

**Client Request:**
```javascript
{
  "action": "join_game",
  "username": "PlayerName",
  "avatar": {
    "name": "my_avatar",
    "frames": {
      "north": ["data:image/png;base64,...", "data:image/png;base64,..."],
      "south": ["data:image/png;base64,...", "data:image/png;base64,..."],
      "east": ["data:image/png;base64,...", "data:image/png;base64,..."]
      // west direction uses flipped east frames
    }
  }
}
```

**Server Response (Success):**
```javascript
{
  "action": "join_game",
  "success": true,
  "playerId": "abc123def",
  "players": {
    "abc123def": {
      "id": "abc123def",
      "x": 2048,
      "y": 2048,
      "avatar": "my_avatar",
      "facing": "south",
      "isMoving": false,
      "username": "PlayerName",
      "animationFrame": 0
    },
    "def456ghi": {
      "id": "def456ghi",
      "x": 1500,
      "y": 3000,
      "avatar": "other_avatar",
      "facing": "north",
      "isMoving": true,
      "username": "OtherPlayer",
      "animationFrame": 2
    }
  },
  "avatars": {
    "my_avatar": {
      "name": "my_avatar",
      "frames": {
        "north": ["data:image/png;base64,...", "data:image/png;base64,..."],
        "south": ["data:image/png;base64,...", "data:image/png;base64,..."],
        "east": ["data:image/png;base64,...", "data:image/png;base64,..."]
      }
    },
    "other_avatar": {
      "name": "other_avatar",
      "frames": {
        "north": ["data:image/png;base64,...", "data:image/png;base64,..."],
        "south": ["data:image/png;base64,...", "data:image/png;base64,..."],
        "east": ["data:image/png;base64,...", "data:image/png;base64,..."]
      }
    }
  }
}
```

#### 2. Movement

**Client Request (Keyboard):**
```javascript
{ "action": "move", "direction": "up" | "down" | "left" | "right" }
```

**Client Request (Click-to-Move):**
```javascript
{ "action": "move", "x": 1500, "y": 2000 }
```

**Client Request (Stop):**
```javascript
{ "action": "stop" }
```

#### 3. Broadcast messages

**Player Joined:**
```javascript
{
  "action": "player_joined",
  "player": {
    "id": "abc123def",
    "x": 2048,
    "y": 2048,
    "avatar": "my_avatar",
    "facing": "south",
    "isMoving": false,
    "username": "PlayerName",
    "animationFrame": 0
  },
  "avatar": {
    "name": "my_avatar",
    "frames": {
      "north": ["data:image/png;base64,...", "data:image/png;base64,..."],
      "south": ["data:image/png;base64,...", "data:image/png;base64,..."],
      "east": ["data:image/png;base64,...", "data:image/png;base64,..."]
    }
  }
}
```

```javascript
{
  "action": "players_moved",
  "players": {
    "player_id_1": {
      "id": "player_id_1",
      "x": 2063,
      "y": 2048,
      "facing": "east",
      "isMoving": true,
      "username": "Player1",
      "animationFrame": 1
    },
    "player_id_2": {
      "id": "player_id_2", 
      "x": 1500,
      "y": 3000,
      "facing": "north",
      "isMoving": true,
      "username": "Player2",
      "animationFrame": 2
    }
  }
}
```

#### 3. Player Disconnect

```javascript
{
  "action": "player_left",
  "playerId": "abc123def"
}
```

### Error Handling

If any message (e.g., "join_game", "move", etc) fails, an error message will be returned with the action name and error message, as below.

`{ "action": "action_name", "success": false, "error": "message" }`

Example errors:
- `"Invalid avatar data"` - Malformed avatar upload
- `"Invalid direction"` - Unknown movement direction
- `"Invalid message format"` - Malformed JSON

### Avatar Rendering

- **West direction**: Flip east frames horizontally for west-facing players
- **Animation frames**: Use `animationFrame` (0-2) to select correct avatar frame

## Enhanced Game Client Features

This implementation includes several enhancements beyond the basic requirements:

### 🎮 **Advanced Movement System**
- **Continuous Movement**: Hold arrow keys for smooth, continuous movement
- **Diagonal Movement**: Support for 8-directional movement (4 cardinal + 4 diagonal)
- **No Rate Limiting**: Sends move commands on every keydown event for responsive control
- **Smart Stop Logic**: Only stops when all movement keys are released

### 🎥 **Smooth Rendering & Animation**
- **60 FPS Animation Loop**: Uses `requestAnimationFrame` for smooth rendering
- **Position Interpolation**: Smoothly interpolates between server position updates
- **Viewport Following**: Camera automatically follows your avatar
- **Performance Optimized**: Only renders visible elements with viewport culling

### 🎄 **Christmas Theme System**
- **Falling Snow**: 50 animated snowflakes with realistic drift and wind effects
- **Christmas Trees**: 5 detailed, realistic Christmas trees in the center of the world
- **Color Filtering**: Subtle red and green tinting for festive atmosphere
- **Realistic Graphics**: Multi-layered trees with ornaments, snow, and shadows

### 🎨 **Enhanced Visual Features**
- **Realistic Christmas Trees**: 
  - 3-layer branch structure with different green shades
  - 6 colorful ornaments with highlights
  - Snow on branches
  - Detailed golden star
  - Ground shadows
- **Smooth Snow Effects**: Continuous snowfall with wind drift
- **Professional Graphics**: High-quality, detailed visual elements

### 🏗️ **Technical Architecture**
- **Modular Design**: Clean separation of concerns with dedicated methods
- **Efficient Rendering**: Viewport culling and image caching
- **Memory Management**: Proper cleanup of intervals and animations
- **Error Handling**: Robust WebSocket connection management
- **Responsive Design**: Handles window resizing gracefully

### 🎯 **Game Features**
- **Avatar Display**: Shows all players with usernames and animations
- **Real-time Updates**: Live position updates from server
- **Smooth Movement**: Interpolated movement between server updates
- **Multiplayer Support**: Handles player join/leave events
- **Cross-platform**: Works in any modern web browser

### 📁 **File Structure**
```
├── index.html          # Main HTML file with canvas
├── style.css           # CSS styling for full-screen display
├── game.js            # Complete game client implementation
├── world.jpg          # 2048x2048 world map image
└── README.md          # This documentation
```

### 🚀 **Getting Started**
1. Open `index.html` in your web browser
2. The game automatically connects to the server
3. Use arrow keys to move around the world
4. Enjoy the Christmas-themed environment with falling snow and decorated trees!

### 🎮 **Controls**
- **Arrow Keys**: Move in 8 directions (up, down, left, right, and diagonals)
- **Hold Keys**: Continuous movement while keys are pressed
- **Release Keys**: Stop movement

### 🎨 **Visual Elements**
- **World Map**: 2048x2048 pixel world displayed at actual size
- **Avatars**: Server-provided avatar images with animation frames
- **Christmas Trees**: 5 realistic trees in the center of the world
- **Snow Effects**: Continuous snowfall across the entire world
- **Color Tinting**: Subtle festive red and green overlay

This enhanced client provides a rich, smooth, and visually appealing multiplayer experience with Christmas theming and advanced movement controls.

