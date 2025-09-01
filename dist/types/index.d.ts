export interface VocabWord {
    id: string;
    word_de: string;
    word_en: string;
    level: 'A1' | 'A2' | 'B1';
    category: string;
}
export type Team = 'red' | 'blue';
export type Role = 'spymaster' | 'operative';
export type CardType = 'red' | 'blue' | 'neutral' | 'assassin';
export type GamePhase = 'lobby' | 'role-selection' | 'playing' | 'ended';
export type TurnPhase = 'clue' | 'guess' | 'validate';
export interface Card {
    id: string;
    word: VocabWord;
    type: CardType;
    revealed: boolean;
    position: number;
}
export interface Player {
    id: string;
    name: string;
    team: Team | null;
    role: Role | null;
    isConnected: boolean;
    joinedAt: Date;
}
export interface Clue {
    word: string;
    number: number;
    spymasterId: string;
    remainingGuesses: number;
}
export interface GameState {
    id: string;
    phase: GamePhase;
    players: {
        [playerId: string]: Player;
    };
    cards: Card[];
    currentTeam: Team;
    currentClue: Clue | null;
    turnPhase: TurnPhase;
    redCardsRemaining: number;
    blueCardsRemaining: number;
    winner: Team | null;
    createdAt: Date;
    lastActivity: Date;
    pendingCardPosition: number | null;
    pendingExplanation: string | null;
}
export interface Room {
    id: string;
    name: string;
    hostId: string;
    gameState: GameState;
    maxPlayers: number;
    isPrivate: boolean;
    password?: string;
}
export interface SocketEvents {
    'create-room': (data: {
        roomName: string;
        playerName: string;
        isPrivate: boolean;
        password?: string;
    }) => void;
    'join-room': (data: {
        roomId: string;
        playerName: string;
        password?: string;
    }) => void;
    'leave-room': () => void;
    'select-team': (data: {
        team: Team;
    }) => void;
    'select-role': (data: {
        role: Role;
    }) => void;
    'start-game': () => void;
    'send-clue': (data: {
        word: string;
        number: number;
    }) => void;
    'pick-card': (data: {
        cardPosition: number;
        explanation: string;
    }) => void;
    'confirm-guess': (data: {
        cardPosition: number;
    }) => void;
    'end-turn': () => void;
    'restart-game': () => void;
    'room-created': (data: {
        roomId: string;
        gameState: GameState;
    }) => void;
    'room-joined': (data: {
        gameState: GameState;
    }) => void;
    'room-error': (data: {
        message: string;
    }) => void;
    'player-joined': (data: {
        player: Player;
    }) => void;
    'player-left': (data: {
        playerId: string;
    }) => void;
    'player-updated': (data: {
        player: Player;
    }) => void;
    'game-started': (data: {
        gameState: GameState;
    }) => void;
    'clue-sent': (data: {
        clue: Clue;
        gameState: GameState;
    }) => void;
    'card-picked': (data: {
        cardPosition: number;
        explanation: string;
        gameState: GameState;
    }) => void;
    'card-revealed': (data: {
        cardPosition: number;
        gameState: GameState;
    }) => void;
    'turn-ended': (data: {
        gameState: GameState;
    }) => void;
    'game-ended': (data: {
        winner: Team | null;
        gameState: GameState;
    }) => void;
    'game-state-updated': (data: {
        gameState: GameState;
    }) => void;
    'validation-error': (data: {
        message: string;
    }) => void;
}
export interface ValidationChallenge {
    type: 'translation' | 'sentence';
    word: VocabWord;
    userInput: string;
}
export interface GameSummary {
    duration: number;
    winner: Team | null;
    totalCards: number;
    cardsRevealed: number;
    vocabularyLearned: VocabWord[];
    teamStats: {
        red: {
            cardsRevealed: number;
            correctGuesses: number;
        };
        blue: {
            cardsRevealed: number;
            correctGuesses: number;
        };
    };
}
export interface GameError {
    code: string;
    message: string;
    details?: any;
}
export type Timestamp = string;
export type PlayerId = string;
export type RoomId = string;
//# sourceMappingURL=index.d.ts.map