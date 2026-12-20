// Where everyone is, sent the quick way. Positions are the one message that's sent all the time
// (20 a second from every player), and the only one where a newer one makes the older useless.
// So they travel on their own unordered channel next to the room's reliable one (net.js): a
// lost or slow packet never holds up the ones behind it, or anything else in the room, and a
// late one is simply dropped. The host gathers the moves it relays and sends each guest one
// message a tick with everyone else's latest position, instead of one message per move.
// Pure logic, no networking: unit tested in test/move-relay.test.js.

export const MOVE_CHANNEL = 'moves'; // the PeerJS label of the positions channel
export const RELAY_MS = 25; // how often the host sends out the moves it has gathered (players send theirs every 50)

// Numbers each message so the other side can drop one that arrives after a newer one
export function counter() {
  let n = 0;
  return () => ++n;
}

// Remembers the newest number seen per sender; fresh(from, n) says whether n is newer
export function freshness() {
  const last = new Map();
  return {
    fresh(from, n) {
      if (!Number.isFinite(n)) return true; // unnumbered (an older client): take it
      if (n <= (last.get(from) ?? 0)) return false;
      last.set(from, n);
      return true;
    },
    forget(from) { last.delete(from); },
  };
}

// The host's side: add(player) for each relayed move; flush(guests) returns, for each guest id,
// the one message to send it (everyone's latest position but its own), then starts over
export function createMoveBatcher() {
  const pending = new Map(); // player id -> latest player record
  const seq = counter();
  return {
    add(player) { if (player?.id) pending.set(player.id, player); },
    get size() { return pending.size; },
    flush(guests) {
      const out = new Map();
      if (!pending.size) return out;
      const all = [...pending.values()];
      pending.clear();
      for (const id of guests) {
        const players = all.filter((p) => p.id !== id);
        if (players.length) out.set(id, { t: 'moves', n: seq(), players });
      }
      return out;
    },
    forget(id) { pending.delete(id); },
  };
}

// A guest's side: turns a batch into the plain 'moved' messages the game already handles,
// dropping a batch that arrived after a newer one
export function unbatch(msg, fresh) {
  if (msg?.t !== 'moves' || !Array.isArray(msg.players)) return [msg];
  if (!fresh('host', msg.n)) return [];
  return msg.players.map((player) => ({ t: 'moved', player }));
}
