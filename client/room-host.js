// The authoritative game for one room. It runs in the host player's browser and
// knows nothing about networking: `send` and `broadcast` are supplied by the transport.
import { createRoom, addPlayer, removePlayer, movePlayer, interact, snapshot, chooseCharacter, chooseAccessory, rulesOf, newGame, markIntro, startClip, endIntro, introOver, introLength, everyoneReady, INTRO_LEAD } from './rooms.js';
import { characterById } from './characters.js';
import { emoteById, EMOTE_GAP } from './emotes-data.js';
import { takeDraft } from './shared-drafts.js';

const MAX_CHAT = 200;

const cleanId = (v) => (typeof v === 'string' ? v.slice(0, 32) : null);

export class RoomHost {
  // map: which map to play (maps/index.js). debug: allow test-only messages ('debug-skip').
  // hard: hard mode (nothing tells you what you can use: no lit crosshair, no prompts)
  // intro: show the maps' intro clips (everyone gets ready first). later(fn, ms): a timer, for the tests
  constructor(code, { send, broadcast, map = 'practice', debug = false, hard = false, intro = false, hostId = 'host', later }) {
    this.room = createRoom(code, map, Date.now(), { intro });
    this.later = later ?? ((fn, ms) => setTimeout(fn, ms).unref?.());
    this.room.hard = Boolean(hard);
    this.debug = debug;
    this.hostId = hostId; // the player who may restart the game or change the map
    this.send = send; // (playerId, msg)
    this.broadcast = broadcast; // (msg, exceptPlayerId?)
    this.lastEmote = new Map(); // player id -> when they last emoted (ms)
    this.drafts = new Map(); // what's dialed or typed somewhere but not tried yet (shared-drafts.js)
    this.now = () => Date.now();
  }

  handle(id, msg) {
    if (!msg || typeof msg !== 'object') return;
    const { room } = this;
    if (msg.t !== 'join' && !room.players.has(id)) return;

    // Still on its way from before a restart: it belongs to a game that's over
    if (msg.game != null && msg.game !== room.game) return;

    switch (msg.t) {
      case 'join': {
        if (room.players.has(id)) return;
        const player = addPlayer(room, id, msg.name, msg.character, msg.accessory);
        if (!player) return this.send(id, { t: 'rejected', reason: 'room-full', max: rulesOf(room).info.maxPlayers });
        const welcome = { t: 'welcome', you: player, state: snapshot(room), drafts: Object.fromEntries(this.drafts) };
        // Tell the player when they didn't get the character they asked for
        if (msg.character != null && msg.character !== player.character) {
          welcome.characterFallback = { requested: cleanId(msg.character), reason: characterById(msg.character) ? 'taken' : 'unknown' };
        }
        this.send(id, welcome);
        this.broadcast({ t: 'joined', player }, id);
        this.broadcast({ t: 'state', state: snapshot(room) }, id);
        return;
      }
      case 'ready': {
        // In the waiting room before a map with an intro: the clip starts once everyone is ready
        if (!markIntro(room, id, 'ready', msg.ready !== false)) return;
        return this.checkIntro();
      }
      case 'start-intro': {
        // The host doesn't wait for the last few (somebody's away from the keyboard)
        if (id === this.hostId) this.playIntro();
        return;
      }
      case 'skip-intro': {
        // Once everybody wants to get on with it, the game begins
        if (!markIntro(room, id, 'skip')) return;
        return this.checkIntro();
      }
      case 'move': {
        if (!introOver(room)) return; // everyone's still in their seats
        const player = movePlayer(room, id, msg.position, msg.rotationY, msg.crouching, { pitch: msg.pitch, flashlight: msg.flashlight });
        if (player) this.broadcast({ t: 'moved', player }, id);
        return;
      }
      case 'clock':
        // What time is it at the host's? (host-clock.js)
        if (Number.isFinite(msg.at)) this.send(id, { t: 'clock', at: msg.at, now: this.now() });
        return;
      case 'interact': {
        const result = interact(room, id, msg.action, msg.payload);
        this.send(id, { t: 'result', reqId: msg.reqId, result });
        if (result.ok || result.changed) {
          // Everyone else hears about it too (a piano note, a cat grumbling), then gets the new state.
          // (A failure that still changed the room, like a spoiled print, says changed: true.)
          this.broadcast({ t: 'acted', id, action: String(msg.action), payload: msg.payload ?? {}, result }, id);
          this.broadcast({ t: 'state', state: snapshot(room) });
        }
        return;
      }
      case 'draft': {
        // Somebody's dialing or typing: everybody sees it (the sender too, so that all agree on who was last)
        const change = takeDraft(this.drafts, msg);
        if (change) this.broadcast({ t: 'draft', id, n: Number(msg.n) || 0, ...change });
        return;
      }
      case 'show': {
        // Something to see or hear that changes nothing in the room (a music box, a drum spun round): the others get it too
        const name = cleanId(msg.name), data = msg.data ?? {};
        if (!name || typeof data !== 'object' || JSON.stringify(data).length > 1000) return;
        this.broadcast({ t: 'show', id, name, data }, id);
        return;
      }
      case 'new-game': {
        // The host starts this map over, or takes the whole room to another one
        if (id !== this.hostId) return;
        const result = newGame(room, msg.map ?? room.map);
        if (!result.ok) return this.send(id, { t: 'new-game-refused', ...result });
        if (typeof msg.hard === 'boolean') room.hard = msg.hard;
        this.drafts.clear();
        this.broadcast({ t: 'new-game', state: snapshot(room) });
        return;
      }
      case 'record': {
        // The game just finished was the fastest anyone has played this map (online-ui.js)
        if (id === this.hostId && Number.isFinite(msg.ms)) this.broadcast({ t: 'record', map: cleanId(msg.map), ms: msg.ms });
        return;
      }
      case 'debug-skip': {
        if (!this.debug || typeof rulesOf(room).skipTo !== 'function') return;
        endIntro(room);
        rulesOf(room).skipTo(room, String(msg.stage));
        this.broadcast({ t: 'state', state: snapshot(room) });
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
      case 'emote': {
        // A wave, a dance...: relayed to everyone (the sender too: their HUD shows it), a few a second at most
        const emote = emoteById(msg.emote);
        if (!emote) return;
        const now = this.now();
        if (now - (this.lastEmote.get(id) ?? -Infinity) < EMOTE_GAP) return;
        this.lastEmote.set(id, now);
        this.broadcast({ t: 'emote', id, emote: emote.id });
        // On a map that watches for them (a judge asking for a wave), an emote can change the room too
        if (introOver(room) && rulesOf(room).onEmote?.(room, id, emote.id, now)) this.broadcast({ t: 'state', state: snapshot(room) });
        return;
      }
      case 'voice': {
        // Voice chat state (whose mic is on); the audio itself goes directly between players
        this.broadcast({ t: 'voice', id, micOn: msg.micOn === true }, id);
        return;
      }
    }
  }

  // Is everyone ready (or done watching)? Tells everybody how it stands.
  checkIntro() {
    const { room } = this;
    if (room.intro?.phase === 'waiting' && everyoneReady(room)) return this.playIntro();
    if (room.intro?.phase === 'clip' && room.players.size && [...room.players.keys()].every((id) => room.intro.skip.includes(id))) endIntro(room);
    this.broadcast({ t: 'state', state: snapshot(room) });
  }

  playIntro() {
    const { room } = this;
    if (!startClip(room, this.now())) return;
    const { game } = room;
    this.broadcast({ t: 'state', state: snapshot(room) });
    this.later(() => {
      if (room.game === game && endIntro(room, this.now())) this.broadcast({ t: 'state', state: snapshot(room) });
    }, INTRO_LEAD + introLength(room));
  }

  leave(id) {
    if (!this.room.players.has(id)) return;
    this.lastEmote.delete(id);
    removePlayer(this.room, id);
    this.broadcast({ t: 'left', id });
    if (introOver(this.room)) this.broadcast({ t: 'state', state: snapshot(this.room) });
    else this.checkIntro();
  }
}
