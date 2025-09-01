# German Codenames Backend

Node.js backend server for the German Codenames vocabulary learning game.

## Tech Stack

- **Node.js** with TypeScript
- **Express** web framework
- **Socket.IO** for real-time communication
- **UUID** for unique identifiers
- **CORS** for cross-origin requests

## Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration.

3. **Start development server**:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3001`.

## Building for Production

```bash
npm run build
npm start
```

## Deployment to Render

### Method 1: Render CLI

1. **Install Render CLI** (if available) or use the web dashboard

2. **Create a new Web Service** on Render:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node.js

3. **Set environment variables**:
   - `NODE_ENV`: `production`
   - `FRONTEND_URL`: Your frontend URL (e.g., `https://your-app.vercel.app`)
   - `PORT`: `10000` (or leave empty for Render default)

### Method 2: GitHub Integration

1. **Connect your GitHub repository** to Render
2. **Configure the service**:
   - Environment: Node.js
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Auto-Deploy: Yes

3. **Set environment variables** in Render dashboard

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment mode | `development` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |

## API Endpoints

- `GET /health` - Health check endpoint

## Socket.IO Events

### Client to Server
- `create-room` - Create a new game room
- `join-room` - Join an existing room
- `select-team` - Select team (red/blue)
- `select-role` - Select role (spymaster/operative)
- `start-game` - Start the game (host only)
- `send-clue` - Send a clue (spymaster only)
- `pick-card` - Pick a card with explanation
- `confirm-guess` - Confirm and reveal the selected card
- `end-turn` - End current turn
- `restart-game` - Restart the game (host only)

### Server to Client
- `room-created` - Room successfully created
- `room-joined` - Successfully joined room
- `player-joined` - Another player joined
- `player-left` - Player left the room
- `game-started` - Game has started
- `clue-sent` - Spymaster sent a clue
- `card-picked` - Card selected for validation
- `card-revealed` - Card revealed
- `game-ended` - Game finished
- Various error events

## Project Structure

```
src/
├── services/           # Business logic
│   └── gameService.ts     # Game state management
├── utils/             # Utility functions
│   └── boardGenerator.ts  # Game board creation
└── server.ts          # Main server file
```
