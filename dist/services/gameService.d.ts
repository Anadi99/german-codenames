import { Room, Player, Team, Role, Clue } from '../types';
export declare class GameService {
    private rooms;
    private playerRooms;
    createRoom(playerId: string, roomName: string, playerName: string, isPrivate: boolean, password?: string): Promise<{
        room: Room;
        player: Player;
    }>;
    joinRoom(playerId: string, roomId: string, playerName: string, password?: string): Promise<{
        room: Room;
        player: Player;
    }>;
    selectTeam(playerId: string, team: Team): Promise<Room>;
    selectRole(playerId: string, role: Role): Promise<Room>;
    startGame(playerId: string): Promise<Room>;
    sendClue(playerId: string, word: string, number: number): Promise<{
        room: Room;
        clue: Clue;
    }>;
    pickCard(playerId: string, cardPosition: number, explanation: string): Promise<Room>;
    confirmGuess(playerId: string, cardPosition: number): Promise<Room>;
    endTurn(playerId: string): Promise<Room>;
    restartGame(playerId: string): Promise<Room>;
    leaveRoom(playerId: string): Promise<Room | null>;
    handleDisconnect(playerId: string): Promise<Room | null>;
    private getPlayerRoom;
    private switchTurn;
    getRoomById(roomId: string): Room | undefined;
    getPlayerRoomById(playerId: string): Room | undefined;
    getAllRooms(): Room[];
    cleanupInactiveRooms(maxInactiveMinutes?: number): void;
}
//# sourceMappingURL=gameService.d.ts.map