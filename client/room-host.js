// The authoritative game for one room. It runs in the host player's browser and
// knows nothing about networking: `send` and `broadcast` are supplied by the transport.
import { createRoom, addPlayer, removePlayer, movePlayer, interact, snapshot } from './rooms.js';

const MAX_CHAT = 200;

export class RoomHost {
  constructor(code, { send, broadcast }) {
    this.room = createRoom(code);
    this.send = send; // (playerId, msg)
    this.broadcast = broadcast; // (msg, exceptPlayerId?)
  }

  handle(id, msg) {
    if (!msg || typeof msg !== 'object') return;
    const { room } = this;
    if (msg.t !== 'join' && !room.players.has(id)) return;

    switch (msg.t) {
      case 'join': {
        if (room.players.has(id)) return;
        const player = addPlayer(room, id, msg.name);
        if (!player) return this.send(id, { t: 'rejected', reason: 'room-full' });
        this.send(id, { t: 'welcome', you: player, state: snapshot(room) });
        this.broadcast({ t: 'joined', player }, id);
        this.broadcast({ t: 'state', state: snapshot(room) }, id);
        return;
      }
      case 'move': {
        const player = movePlayer(room, id, msg.position, msg.rotationY);
        if (player) this.broadcast({ t: 'moved', player }, id);
        return;
      }
      case 'interact': {
        const result = interact(room, id, msg.action, msg.payload);
        this.send(id, { t: 'result', reqId: msg.reqId, result });
        if (result.ok) this.broadcast({ t: 'state', state: snapshot(room) });
        return;
      }
      case 'chat': {
        const text = String(msg.text ?? '').trim().slice(0, MAX_CHAT);
        if (!text) return;
        const { name, color } = room.players.get(id);
        this.broadcast({ t: 'chat', id, name, color, text });
        return;
      }
      case 'voice': {
        // Voice chat state (whose mic is on); the audio itself goes directly between players
        this.broadcast({ t: 'voice', id, micOn: msg.micOn === true }, id);
        return;
      }
    }
  }

  leave(id) {
    if (!this.room.players.has(id)) return;
    removePlayer(this.room, id);
    this.broadcast({ t: 'left', id });
    this.broadcast({ t: 'state', state: snapshot(this.room) });
  }
}
