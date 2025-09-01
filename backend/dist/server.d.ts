import { Server } from 'socket.io';
import { GameService } from './services/gameService';
import { SocketEvents } from './types';
declare const io: Server<SocketEvents, SocketEvents, import("socket.io").DefaultEventsMap, any>;
declare const gameService: GameService;
export { io, gameService };
//# sourceMappingURL=server.d.ts.map