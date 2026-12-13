// The playable characters. Shared by the room rules (which run on the host, and in unit
// tests under Node) and the UI, so keep this file free of DOM and Three.js code.
//
// For now a character is a name and a colour. `model` is reserved for a 3D model later
// (e.g. a glTF URL); add fields freely, players only store the character's id.
//
// Colours come from the Okabe-Ito palette (with white in place of its dark blue so every
// swatch reads well on the dark UI): they stay distinguishable with common colour blindness.
export const CHARACTERS = Object.freeze(
  [
    { id: 'ember', name: 'Ember', color: '#d55e00', model: null },
    { id: 'sky', name: 'Sky', color: '#56b4e9', model: null },
    { id: 'jade', name: 'Jade', color: '#009e73', model: null },
    { id: 'sunny', name: 'Sunny', color: '#f0e442', model: null },
    { id: 'orchid', name: 'Orchid', color: '#cc79a7', model: null },
    { id: 'frost', name: 'Frost', color: '#eeeeee', model: null },
  ].map(Object.freeze),
);

export const DEFAULT_CHARACTER = CHARACTERS[0].id;

export function characterById(id) {
  return CHARACTERS.find((c) => c.id === id) ?? null;
}

// Colour for a player object; falls back to its stored colour (or grey) if the id is unknown.
export function playerColor(player) {
  return characterById(player?.character)?.color ?? player?.color ?? '#888888';
}
