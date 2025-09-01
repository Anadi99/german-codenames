import { v4 as uuidv4 } from 'uuid';
import {
  Room,
  GameState,
  Player,
  Card,
  Team,
  Role,
  VocabWord,
  CardType,
  Clue,
  GamePhase,
  TurnPhase
} from '../types';
import { generateBoard } from '../utils/boardGenerator';
import vocabData from '../data/vocab.json';

export class GameService {
  private rooms: Map<string, Room> = new Map();
  private playerRooms: Map<string, string> = new Map(); // playerId -> roomId

  async createRoom(
    playerId: string,
    roomName: string,
    playerName: string,
    isPrivate: boolean,
    password?: string
  ): Promise<{ room: Room; player: Player }> {
    const roomId = uuidv4();
    const now = new Date();

    const player: Player = {
      id: playerId,
      name: playerName,
      team: null,
      role: null,
      isConnected: true,
      joinedAt: now
    };

    const gameState: GameState = {
      id: uuidv4(),
      phase: 'lobby',
      players: { [playerId]: player },
      cards: [],
      currentTeam: 'red',
      currentClue: null,
      turnPhase: 'clue',
      redCardsRemaining: 0,
      blueCardsRemaining: 0,
      winner: null,
      createdAt: now,
      lastActivity: now,
      pendingCardPosition: null,
      pendingExplanation: null
    };

    const room: Room = {
      id: roomId,
      name: roomName,
      hostId: playerId,
      gameState,
      maxPlayers: 10,
      isPrivate,
      ...(password && { password })
    };

    this.rooms.set(roomId, room);
    this.playerRooms.set(playerId, roomId);

    return { room, player };
  }

  async joinRoom(
    playerId: string,
    roomId: string,
    playerName: string,
    password?: string
  ): Promise<{ room: Room; player: Player }> {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    if (room.isPrivate && room.password !== password) {
      throw new Error('Invalid password');
    }

    const playerCount = Object.keys(room.gameState.players).length;
    if (playerCount >= room.maxPlayers) {
      throw new Error('Room is full');
    }

    const player: Player = {
      id: playerId,
      name: playerName,
      team: null,
      role: null,
      isConnected: true,
      joinedAt: new Date()
    };

    room.gameState.players[playerId] = player;
    room.gameState.lastActivity = new Date();
    this.playerRooms.set(playerId, roomId);

    return { room, player };
  }

  async selectTeam(playerId: string, team: Team): Promise<Room> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player) {
      throw new Error('Player not found');
    }

    if (room.gameState.phase !== 'lobby' && room.gameState.phase !== 'role-selection') {
      throw new Error('Cannot change team during game');
    }

    // Check if team already has a spymaster and player wants to be spymaster
    const teamPlayers = Object.values(room.gameState.players).filter(p => p.team === team);
    const hasSpymaster = teamPlayers.some(p => p.role === 'spymaster');

    player.team = team;
    
    // If team doesn't have a spymaster and no role selected, suggest spymaster
    if (!hasSpymaster && !player.role) {
      player.role = 'spymaster';
    } else if (hasSpymaster && player.role === 'spymaster') {
      // If team already has spymaster, make this player an operative
      player.role = 'operative';
    }

    room.gameState.lastActivity = new Date();
    return room;
  }

  async selectRole(playerId: string, role: Role): Promise<Room> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player || !player.team) {
      throw new Error('Player must select a team first');
    }

    if (room.gameState.phase !== 'lobby' && room.gameState.phase !== 'role-selection') {
      throw new Error('Cannot change role during game');
    }

    // Check if team already has a spymaster
    if (role === 'spymaster') {
      const teamPlayers = Object.values(room.gameState.players).filter(p => 
        p.team === player.team && p.id !== playerId
      );
      const hasSpymaster = teamPlayers.some(p => p.role === 'spymaster');
      
      if (hasSpymaster) {
        throw new Error('Team already has a spymaster');
      }
    }

    player.role = role;
    room.gameState.lastActivity = new Date();
    return room;
  }

  async startGame(playerId: string): Promise<Room> {
    const room = this.getPlayerRoom(playerId);

    if (room.hostId !== playerId) {
      throw new Error('Only the host can start the game');
    }

    // Validate minimum players and roles
    const players = Object.values(room.gameState.players);
    const redTeam = players.filter(p => p.team === 'red');
    const blueTeam = players.filter(p => p.team === 'blue');

    if (redTeam.length === 0 || blueTeam.length === 0) {
      throw new Error('Both teams must have at least one player');
    }

    const redSpymaster = redTeam.find(p => p.role === 'spymaster');
    const blueSpymaster = blueTeam.find(p => p.role === 'spymaster');

    if (!redSpymaster || !blueSpymaster) {
      throw new Error('Both teams must have a spymaster');
    }

    // Generate game board
    const cards = generateBoard(vocabData as VocabWord[]);
    
    room.gameState.cards = cards;
    room.gameState.phase = 'playing';
    room.gameState.currentTeam = 'red'; // Red team starts
    room.gameState.turnPhase = 'clue';
    room.gameState.redCardsRemaining = cards.filter(c => c.type === 'red').length;
    room.gameState.blueCardsRemaining = cards.filter(c => c.type === 'blue').length;
    room.gameState.lastActivity = new Date();

    return room;
  }

  async sendClue(playerId: string, word: string, number: number): Promise<{ room: Room; clue: Clue }> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player) {
      throw new Error('Player not found');
    }

    if (room.gameState.phase !== 'playing') {
      throw new Error('Game is not in progress');
    }

    if (player.team !== room.gameState.currentTeam) {
      throw new Error('Not your team\'s turn');
    }

    if (player.role !== 'spymaster') {
      throw new Error('Only spymasters can send clues');
    }

    if (room.gameState.turnPhase !== 'clue') {
      throw new Error('Not the clue phase');
    }

    if (!word.trim() || number < 1 || number > 9) {
      throw new Error('Invalid clue: word must not be empty and number must be 1-9');
    }

    const clue: Clue = {
      word: word.trim(),
      number,
      spymasterId: playerId,
      remainingGuesses: number + 1 // +1 for bonus guess
    };

    room.gameState.currentClue = clue;
    room.gameState.turnPhase = 'guess';
    room.gameState.lastActivity = new Date();

    return { room, clue };
  }

  async pickCard(playerId: string, cardPosition: number, explanation: string): Promise<Room> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player) {
      throw new Error('Player not found');
    }

    if (room.gameState.phase !== 'playing') {
      throw new Error('Game is not in progress');
    }

    if (player.team !== room.gameState.currentTeam) {
      throw new Error('Not your team\'s turn');
    }

    if (player.role !== 'operative') {
      throw new Error('Only operatives can pick cards');
    }

    if (room.gameState.turnPhase !== 'guess') {
      throw new Error('Not the guess phase');
    }

    if (cardPosition < 0 || cardPosition >= 25) {
      throw new Error('Invalid card position');
    }

    const card = room.gameState.cards[cardPosition];
    if (!card) {
      throw new Error('Card not found');
    }

    if (card.revealed) {
      throw new Error('Card already revealed');
    }

    if (!explanation.trim()) {
      throw new Error('Explanation required');
    }

    // Store pending validation data
    room.gameState.pendingCardPosition = cardPosition;
    room.gameState.pendingExplanation = explanation.trim();
    room.gameState.turnPhase = 'validate';
    room.gameState.lastActivity = new Date();

    return room;
  }

  async confirmGuess(playerId: string, cardPosition: number): Promise<Room> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player) {
      throw new Error('Player not found');
    }

    if (room.gameState.turnPhase !== 'validate') {
      throw new Error('No card to confirm');
    }

    const card = room.gameState.cards[cardPosition];
    if (!card) {
      throw new Error('Card not found');
    }

    // Reveal the card
    card.revealed = true;

    // Handle different card types
    let endTurn = false;
    let gameEnded = false;

    switch (card.type) {
      case 'red':
        room.gameState.redCardsRemaining--;
        if (room.gameState.currentTeam !== 'red') {
          endTurn = true;
        }
        if (room.gameState.redCardsRemaining === 0) {
          room.gameState.winner = 'red';
          gameEnded = true;
        }
        break;

      case 'blue':
        room.gameState.blueCardsRemaining--;
        if (room.gameState.currentTeam !== 'blue') {
          endTurn = true;
        }
        if (room.gameState.blueCardsRemaining === 0) {
          room.gameState.winner = 'blue';
          gameEnded = true;
        }
        break;

      case 'neutral':
        endTurn = true;
        break;

      case 'assassin':
        room.gameState.winner = room.gameState.currentTeam === 'red' ? 'blue' : 'red';
        gameEnded = true;
        break;
    }

    if (gameEnded) {
      room.gameState.phase = 'ended';
    } else if (endTurn) {
      this.switchTurn(room);
    } else {
      // Correct guess, reduce remaining guesses
      if (room.gameState.currentClue) {
        room.gameState.currentClue.remainingGuesses--;
        if (room.gameState.currentClue.remainingGuesses <= 0) {
          this.switchTurn(room);
        } else {
          room.gameState.turnPhase = 'guess';
        }
      }
    }

    room.gameState.lastActivity = new Date();
    return room;
  }

  async endTurn(playerId: string): Promise<Room> {
    const room = this.getPlayerRoom(playerId);
    const player = room.gameState.players[playerId];

    if (!player) {
      throw new Error('Player not found');
    }

    if (player.team !== room.gameState.currentTeam) {
      throw new Error('Not your team\'s turn');
    }

    this.switchTurn(room);
    return room;
  }

  async restartGame(playerId: string): Promise<Room> {
    const room = this.getPlayerRoom(playerId);

    if (room.hostId !== playerId) {
      throw new Error('Only the host can restart the game');
    }

    // Reset game state but keep players
    const cards = generateBoard(vocabData as VocabWord[]);
    
    room.gameState.phase = 'playing';
    room.gameState.cards = cards;
    room.gameState.currentTeam = 'red';
    room.gameState.currentClue = null;
    room.gameState.turnPhase = 'clue';
    room.gameState.redCardsRemaining = cards.filter(c => c.type === 'red').length;
    room.gameState.blueCardsRemaining = cards.filter(c => c.type === 'blue').length;
    room.gameState.winner = null;
    room.gameState.lastActivity = new Date();

    return room;
  }

  async leaveRoom(playerId: string): Promise<Room | null> {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) {
      return null;
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }

    delete room.gameState.players[playerId];
    this.playerRooms.delete(playerId);

    // If host left, assign new host or delete room if empty
    if (room.hostId === playerId) {
      const remainingPlayers = Object.keys(room.gameState.players);
      if (remainingPlayers.length > 0) {
        room.hostId = remainingPlayers[0]!;
      } else {
        this.rooms.delete(roomId);
        return null;
      }
    }

    room.gameState.lastActivity = new Date();
    return room;
  }

  async handleDisconnect(playerId: string): Promise<Room | null> {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) {
      return null;
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }

    const player = room.gameState.players[playerId];
    if (player) {
      player.isConnected = false;
    }

    room.gameState.lastActivity = new Date();
    return room;
  }

  private getPlayerRoom(playerId: string): Room {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) {
      throw new Error('Player not in any room');
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    return room;
  }

  private switchTurn(room: Room): void {
    room.gameState.currentTeam = room.gameState.currentTeam === 'red' ? 'blue' : 'red';
    room.gameState.currentClue = null;
    room.gameState.turnPhase = 'clue';
    room.gameState.pendingCardPosition = null;
    room.gameState.pendingExplanation = null;
  }

  // Utility methods for room management
  getRoomById(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getPlayerRoomById(playerId: string): Room | undefined {
    const roomId = this.playerRooms.get(playerId);
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  // Clean up inactive rooms (could be called periodically)
  cleanupInactiveRooms(maxInactiveMinutes: number = 60): void {
    const cutoff = new Date(Date.now() - maxInactiveMinutes * 60 * 1000);
    
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.gameState.lastActivity < cutoff) {
        // Remove all players from playerRooms map
        for (const playerId of Object.keys(room.gameState.players)) {
          this.playerRooms.delete(playerId);
        }
        this.rooms.delete(roomId);
        console.log(`Cleaned up inactive room: ${roomId}`);
      }
    }
  }
}
