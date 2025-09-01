import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { GameService } from './services/gameService';
import { SocketEvents } from './types';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server<SocketEvents>(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Initialize game service
const gameService = new GameService();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // Create room
  socket.on('create-room', async (data) => {
    try {
      const { room, player } = await gameService.createRoom(
        socket.id,
        data.roomName,
        data.playerName,
        data.isPrivate,
        data.password
      );
      
      await socket.join(room.id);
      socket.emit('room-created', { 
        roomId: room.id, 
        gameState: room.gameState 
      });
      
      // Broadcast player joined to room
      socket.to(room.id).emit('player-joined', { player });
    } catch (error) {
      socket.emit('room-error', { 
        message: error instanceof Error ? error.message : 'Failed to create room' 
      });
    }
  });

  // Join room
  socket.on('join-room', async (data) => {
    try {
      const { room, player } = await gameService.joinRoom(
        socket.id,
        data.roomId,
        data.playerName,
        data.password
      );
      
      await socket.join(room.id);
      socket.emit('room-joined', { gameState: room.gameState });
      
      // Broadcast player joined to room
      socket.to(room.id).emit('player-joined', { player });
    } catch (error) {
      socket.emit('room-error', { 
        message: error instanceof Error ? error.message : 'Failed to join room' 
      });
    }
  });

  // Select team
  socket.on('select-team', async (data) => {
    try {
      const room = await gameService.selectTeam(socket.id, data.team);
      const player = room.gameState.players[socket.id];
      
      if (player) {
        io.to(room.id).emit('player-updated', { player });
        io.to(room.id).emit('game-state-updated', { gameState: room.gameState });
      }
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to select team' 
      });
    }
  });

  // Select role
  socket.on('select-role', async (data) => {
    try {
      const room = await gameService.selectRole(socket.id, data.role);
      const player = room.gameState.players[socket.id];
      
      if (player) {
        io.to(room.id).emit('player-updated', { player });
        io.to(room.id).emit('game-state-updated', { gameState: room.gameState });
      }
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to select role' 
      });
    }
  });

  // Start game
  socket.on('start-game', async () => {
    try {
      const room = await gameService.startGame(socket.id);
      io.to(room.id).emit('game-started', { gameState: room.gameState });
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to start game' 
      });
    }
  });

  // Send clue
  socket.on('send-clue', async (data) => {
    try {
      const { room, clue } = await gameService.sendClue(socket.id, data.word, data.number);
      io.to(room.id).emit('clue-sent', { clue, gameState: room.gameState });
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to send clue' 
      });
    }
  });

  // Pick card (with explanation)
  socket.on('pick-card', async (data) => {
    try {
      const room = await gameService.pickCard(socket.id, data.cardPosition, data.explanation);
      io.to(room.id).emit('card-picked', { 
        cardPosition: data.cardPosition, 
        explanation: data.explanation,
        gameState: room.gameState 
      });
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to pick card' 
      });
    }
  });

  // Confirm guess (reveal card)
  socket.on('confirm-guess', async (data) => {
    try {
      const room = await gameService.confirmGuess(socket.id, data.cardPosition);
      io.to(room.id).emit('card-revealed', { 
        cardPosition: data.cardPosition,
        gameState: room.gameState 
      });
      
      // Check for game end
      if (room.gameState.winner || room.gameState.phase === 'ended') {
        io.to(room.id).emit('game-ended', { 
          winner: room.gameState.winner,
          gameState: room.gameState 
        });
      }
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to confirm guess' 
      });
    }
  });

  // End turn
  socket.on('end-turn', async () => {
    try {
      const room = await gameService.endTurn(socket.id);
      io.to(room.id).emit('turn-ended', { gameState: room.gameState });
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to end turn' 
      });
    }
  });

  // Restart game
  socket.on('restart-game', async () => {
    try {
      const room = await gameService.restartGame(socket.id);
      io.to(room.id).emit('game-started', { gameState: room.gameState });
    } catch (error) {
      socket.emit('validation-error', { 
        message: error instanceof Error ? error.message : 'Failed to restart game' 
      });
    }
  });

  // Leave room
  socket.on('leave-room', async () => {
    try {
      const room = await gameService.leaveRoom(socket.id);
      if (room) {
        socket.leave(room.id);
        socket.to(room.id).emit('player-left', { playerId: socket.id });
      }
    } catch (error) {
      console.error('Error leaving room:', error);
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    console.log(`Player disconnected: ${socket.id}`);
    try {
      const room = await gameService.handleDisconnect(socket.id);
      if (room) {
        socket.to(room.id).emit('player-left', { playerId: socket.id });
      }
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export { io, gameService };
