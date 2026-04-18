import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { Match } from '../types/matches.types.js';

type WsPayload = {
    type: string;
    data?: unknown;
};

function sendJSON(socket: WebSocket, payload: WsPayload): void {
    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(payload));
    }
}

function broadcast(wss: WebSocketServer, payload: WsPayload): void {
    for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(payload));
        }
    }
}

export function attachSocket(server: HttpServer) {
    const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 * 1024 });

    wss.on('connection', (socket: WebSocket) => {
        sendJSON(socket, { type: 'welcome' });
        socket.on('error', console.error);
    });

    function broadCastMatchCreated(match: Match): void {
        broadcast(wss, { type: 'match_created', data: match });
    }

    return { broadCastMatchCreated };
}
