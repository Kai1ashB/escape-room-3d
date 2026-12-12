import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Server } from 'socket.io';
import { createRoom, addPlayer, removePlayer, movePlayer, interact, snapshot } from './rooms.js';

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

const app = express();
app.use(express.static(distDir));
app.get('/health', (_req, res) => res.json({ ok: true }));

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: process.env.CORS_ORIGIN || false } });

const rooms = new Map();

io.on('connection', (socket) => {
  let room = null;

  socket.on('join', ({ code, name } = {}, ack) => {
    const roomCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!roomCode) return ack?.({ ok: false, reason: 'bad-code' });
    if (!rooms.has(roomCode)) rooms.set(roomCode, createRoom(roomCode));
    const target = rooms.get(roomCode);
    const player = addPlayer(target, socket.id, name);
    if (!player) return ack?.({ ok: false, reason: 'room-full' });

    room = target;
    socket.join(roomCode);
    socket.to(roomCode).emit('player-joined', player);
    socket.to(roomCode).emit('puzzle', snapshot(room));
    ack?.({ ok: true, you: player, state: snapshot(room) });
  });

  socket.on('move', ({ position, rotationY } = {}) => {
    if (!room) return;
    const player = movePlayer(room, socket.id, position, rotationY);
    if (player) socket.to(room.code).volatile.emit('player-moved', player);
  });

  socket.on('interact', ({ action, payload } = {}, ack) => {
    if (!room) return ack?.({ ok: false, reason: 'not-in-room' });
    const result = interact(room, socket.id, action, payload);
    ack?.(result);
    if (result.ok) io.to(room.code).emit('puzzle', snapshot(room));
  });

  socket.on('disconnect', () => {
    if (!room) return;
    removePlayer(room, socket.id);
    io.to(room.code).emit('player-left', socket.id);
    io.to(room.code).emit('puzzle', snapshot(room));
    if (room.players.size === 0) rooms.delete(room.code);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Escape room server on http://localhost:${PORT}`);
});
