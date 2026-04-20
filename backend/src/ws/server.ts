import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { Match } from '../types/matches.types.js';
import { wsArcjet } from '../arcjet.js';

type WsPayload = {
    type: string;
    data?: unknown;
};

interface ExtWebSocket extends WebSocket {
    isAlive: boolean;
    subscription: Set<number>;
}

const matchSubscribers = new Map<number, Set<ExtWebSocket>>();

function subscribe(matchId: number, socket: ExtWebSocket) {
    if (!matchSubscribers.has(matchId)) {
        matchSubscribers.set(matchId, new Set());
    }
    matchSubscribers.get(matchId)!.add(socket);
    socket.subscription.add(matchId);
}

function unsubscribe(matchId: number, socket: ExtWebSocket) {
    const subscribers = matchSubscribers.get(matchId);
    if (!subscribers) return;

    subscribers.delete(socket);
    socket.subscription.delete(matchId);

    if (subscribers.size === 0) {
        matchSubscribers.delete(matchId);
    }
}

function cleanupSubscriptions(socket: ExtWebSocket) {
    for (const matchId of socket.subscription) {
        const subscribers = matchSubscribers.get(matchId);
        if (subscribers) {
            subscribers.delete(socket);
            if (subscribers.size === 0) matchSubscribers.delete(matchId);
        }
    }
    socket.subscription.clear();
}

function broadcastToMatch(matchId: number, payload: WsPayload) {
    const subscribers = matchSubscribers.get(matchId);
    if (!subscribers || subscribers.size === 0) return;

    const message = JSON.stringify(payload);
    for (const client of subscribers) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

function sendJSON(socket: WebSocket, payload: WsPayload): void {
    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(payload));
    }
}

function broadcastToAll(wss: WebSocketServer, payload: WsPayload): void {
    const message = JSON.stringify(payload);
    for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

function handleMessage(socket: ExtWebSocket, data: any) {
    let message: any;

    try {
        message = JSON.parse(data.toString());
    } catch (e) {
        sendJSON(socket, { type: "error", data: "Unable to parse the data" });
        return;
    }

    if (message?.type === 'subscribe' && Number.isInteger(message.matchId)) {
        subscribe(message.matchId, socket);
        sendJSON(socket, { type: "subscribed", data: message.matchId });
    }

    if (message?.type === 'unsubscribe' && Number.isInteger(message.matchId)) {
        unsubscribe(message.matchId, socket);
        sendJSON(socket, { type: 'unsubscribed', data: message.matchId });
    }
}

export function attachSocket(server: HttpServer) {
    const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 * 1024 });

    wss.on('connection', async (socket: ExtWebSocket, req) => {
        socket.isAlive = true;
        socket.subscription = new Set<number>();

        if (wsArcjet) {
            try {
                const decision = await wsArcjet.protect(req);
                if (decision.isDenied()) {
                    const code = decision.reason.isRateLimit() ? 1013 : 1008;
                    const reason = decision.reason.isRateLimit() ? "Rate limit exceeded" : "Access denied";
                    socket.close(code, reason);
                    return;
                }
            } catch (e) {
                console.error('WS connection error', e);
                socket.close(1011, 'Server security error');
                return;
            }
        }

        socket.on('pong', () => {
            socket.isAlive = true;
        });

        socket.on('message', (data) => {
            handleMessage(socket, data);
        });

        socket.on('error', (err) => {
            console.error('WS Socket Error:', err);
            socket.terminate();
        });

        socket.on('close', () => {
            cleanupSubscriptions(socket);
        });

        sendJSON(socket, { type: 'welcome' });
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

    return {
        broadCastMatchCreated: (match: Match) => broadcastToAll(wss, { type: 'match_created', data: match }),
        broadcastCommentary: (matchId: number, comment: unknown) => broadcastToMatch(matchId, { type: "commentary", data: comment })
    };
}