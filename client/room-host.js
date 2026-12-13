// The authoritative game for one room. It runs in the host player's browser and
// knows nothing about networking: `send` and `broadcast` are supplied by the transport.
import { createRoom, addPlayer, removePlayer, movePlayer, interact, snapshot, chooseCharacter, chooseAccessory } from './rooms.js';
import { characterById } from './characters.js';

const MAX_CHAT = 200;

const cleanId = (v) => (typeof v === 'string' ? v.slice(0, 32) : null);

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
        const player = addPlayer(room, id, msg.name, msg.character, msg.accessory);
        if (!player) return this.send(id, { t: 'rejected', reason: 'room-full' });
        const welcome = { t: 'welcome', you: player, state: snapshot(room) };
        // Tell the player when they didn't get the character they asked for
        if (msg.character != null && msg.character !== player.character) {
          welcome.characterFallback = { requested: cleanId(msg.character), reason: characterById(msg.character) ? 'taken' : 'unknown' };
        }
        this.send(id, welcome);
        this.broadcast({ t: 'joined', player }, id);
        this.broadcast({ t: 'state', state: snapshot(room) }, id);
        return;
      }
      case 'move': {
        const player = movePlayer(room, id, msg.position, msg.rotationY, msg.crouching);
        if (player) this.broadcast({ t: 'moved', player }, id);
        return;
      }
      case 'interact': {
        const result = interact(room, id, msg.action, msg.payload);
        this.send(id, { t: 'result', reqId: msg.reqId, result });
        if (result.ok) this.broadcast({ t: 'state', state: snapshot(room) });
        return;
      }
      case 'choose-character': {
        const player = room.players.get(id);
        const before = player.character;
        const result = chooseCharacter(room, id, msg.character);
        this.send(id, { t: 'character-result', character: cleanId(msg.character), ...result });
        if (result.ok && player.character !== before) this.broadcast({ t: 'state', state: snapshot(room) });
        return;
      }
      case 'choose-accessory': {
        const player = room.players.get(id);
        const before = player.accessory;
        if (chooseAccessory(room, id, msg.accessory).ok && player.accessory !== before) this.broadcast({ t: 'state', state: snapshot(room) });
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
