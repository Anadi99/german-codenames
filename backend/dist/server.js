"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.gameService = exports.io = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const gameService_1 = require("./services/gameService");
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true
    }
});
exports.io = io;
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true
}));
app.use(express_1.default.json());
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
const gameService = new gameService_1.GameService();
exports.gameService = gameService;
io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);
    socket.on('create-room', async (data) => {
        try {
            const { room, player } = await gameService.createRoom(socket.id, data.roomName, data.playerName, data.isPrivate, data.password);
            await socket.join(room.id);
            socket.emit('room-created', {
                roomId: room.id,
                gameState: room.gameState
            });
            socket.to(room.id).emit('player-joined', { player });
        }
        catch (error) {
            socket.emit('room-error', {
                message: error instanceof Error ? error.message : 'Failed to create room'
            });
        }
    });
    socket.on('join-room', async (data) => {
        try {
            const { room, player } = await gameService.joinRoom(socket.id, data.roomId, data.playerName, data.password);
            await socket.join(room.id);
            socket.emit('room-joined', { gameState: room.gameState });
            socket.to(room.id).emit('player-joined', { player });
        }
        catch (error) {
            socket.emit('room-error', {
                message: error instanceof Error ? error.message : 'Failed to join room'
            });
        }
    });
    socket.on('select-team', async (data) => {
        try {
            const room = await gameService.selectTeam(socket.id, data.team);
            const player = room.gameState.players[socket.id];
            if (player) {
                io.to(room.id).emit('player-updated', { player });
                io.to(room.id).emit('game-state-updated', { gameState: room.gameState });
            }
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to select team'
            });
        }
    });
    socket.on('select-role', async (data) => {
        try {
            const room = await gameService.selectRole(socket.id, data.role);
            const player = room.gameState.players[socket.id];
            if (player) {
                io.to(room.id).emit('player-updated', { player });
                io.to(room.id).emit('game-state-updated', { gameState: room.gameState });
            }
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to select role'
            });
        }
    });
    socket.on('start-game', async () => {
        try {
            const room = await gameService.startGame(socket.id);
            io.to(room.id).emit('game-started', { gameState: room.gameState });
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to start game'
            });
        }
    });
    socket.on('send-clue', async (data) => {
        try {
            const { room, clue } = await gameService.sendClue(socket.id, data.word, data.number);
            io.to(room.id).emit('clue-sent', { clue, gameState: room.gameState });
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to send clue'
            });
        }
    });
    socket.on('pick-card', async (data) => {
        try {
            const room = await gameService.pickCard(socket.id, data.cardPosition, data.explanation);
            io.to(room.id).emit('card-picked', {
                cardPosition: data.cardPosition,
                explanation: data.explanation,
                gameState: room.gameState
            });
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to pick card'
            });
        }
    });
    socket.on('confirm-guess', async (data) => {
        try {
            const room = await gameService.confirmGuess(socket.id, data.cardPosition);
            io.to(room.id).emit('card-revealed', {
                cardPosition: data.cardPosition,
                gameState: room.gameState
            });
            if (room.gameState.winner || room.gameState.phase === 'ended') {
                io.to(room.id).emit('game-ended', {
                    winner: room.gameState.winner,
                    gameState: room.gameState
                });
            }
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to confirm guess'
            });
        }
    });
    socket.on('end-turn', async () => {
        try {
            const room = await gameService.endTurn(socket.id);
            io.to(room.id).emit('turn-ended', { gameState: room.gameState });
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to end turn'
            });
        }
    });
    socket.on('restart-game', async () => {
        try {
            const room = await gameService.restartGame(socket.id);
            io.to(room.id).emit('game-started', { gameState: room.gameState });
        }
        catch (error) {
            socket.emit('validation-error', {
                message: error instanceof Error ? error.message : 'Failed to restart game'
            });
        }
    });
    socket.on('leave-room', async () => {
        try {
            const room = await gameService.leaveRoom(socket.id);
            if (room) {
                socket.leave(room.id);
                socket.to(room.id).emit('player-left', { playerId: socket.id });
            }
        }
        catch (error) {
            console.error('Error leaving room:', error);
        }
    });
    socket.on('disconnect', async () => {
        console.log(`Player disconnected: ${socket.id}`);
        try {
            const room = await gameService.handleDisconnect(socket.id);
            if (room) {
                socket.to(room.id).emit('player-left', { playerId: socket.id });
            }
        }
        catch (error) {
            console.error('Error handling disconnect:', error);
        }
    });
});
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
process.on('SIGTERM', () => {
    console.log('Received SIGTERM, shutting down gracefully');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});
//# sourceMappingURL=server.js.map