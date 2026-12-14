// Emotes: little acts a player's blob performs for everyone else (a wave, a dance, ...), with an
// emoji bubble over its head. Pure data, shared by the host (which checks what it relays) and
// the page (keys, the emote bar, the animations in character-models.js).
//
// key: the number key that performs it in play; seconds: how long the act lasts.
export const EMOTES = Object.freeze([
  { id: 'wave', key: '1', name: 'Wave', icon: '👋', seconds: 2.4 },
  { id: 'dance', key: '2', name: 'Dance', icon: '💃', seconds: 4 },
  { id: 'cheer', key: '3', name: 'Cheer', icon: '🎉', seconds: 2.6 },
  { id: 'laugh', key: '4', name: 'Laugh', icon: '😂', seconds: 2.4 },
  { id: 'love', key: '5', name: 'Love', icon: '❤️', seconds: 2.4 },
  { id: 'shrug', key: '6', name: 'Shrug', icon: '🤷', seconds: 2.2 },
  { id: 'thumbs', key: '7', name: 'Nice!', icon: '👍', seconds: 2.2 },
  { id: 'sleep', key: '8', name: 'Snooze', icon: '💤', seconds: 4 },
]);

export const emoteById = (id) => EMOTES.find((e) => e.id === id) ?? null;
export const emoteByKey = (key) => EMOTES.find((e) => e.key === key) ?? null;
// The host relays at most one emote per player this often (ms), so nobody can flood the room
export const EMOTE_GAP = 600;
