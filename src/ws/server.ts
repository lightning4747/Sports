import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { Match } from '../types/matches.types.js';

type WsPayload = {
    type: string;
    data?: unknown;
};
interface ExtWebSocket extends WebSocket {
    isAlive: boolean;
}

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

    wss.on('connection', (socket: ExtWebSocket) => {
        socket.isAlive = true;

        socket.on('pong', () => {
            socket.isAlive = true;
        });

        sendJSON(socket, { type: 'welcome' });
        socket.on('error', console.error);
    });

    const interval = setInterval(() => {
        wss.clients.forEach((client) => {
            const ws = client as ExtWebSocket;

            if (ws.isAlive === false) {
                return ws.terminate();
            }

            ws.isAlive = false;
            ws.ping(); 
        });
    }, 30000);

    wss.on('close', () => clearInterval(interval));

    function broadCastMatchCreated(match: Match): void {
        broadcast(wss, { type: 'match_created', data: match });
    }

    return { broadCastMatchCreated };
}