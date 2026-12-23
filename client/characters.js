// The playable characters. Shared by the room rules (which run on the host, and in unit
// tests under Node) and the UI, so keep this file free of DOM and Three.js code.
//
// A character is a name, a color and a short personality line. Everyone is a blob in their
// color (built in character-models.js); players may add one accessory on top. Add fields
// freely, players only store the character's id (and their accessory's id).
//
// Colors come from the Okabe-Ito palette, plus white: they stay distinguishable with common
// color blindness. Eight characters, one for each player in the biggest rooms.
export const CHARACTERS = Object.freeze(
  [
    { id: 'ember', name: 'Ember', color: '#d55e00', tagline: 'Toasty optimist' },
    { id: 'sky', name: 'Sky', color: '#56b4e9', tagline: 'Daydreamer' },
    { id: 'jade', name: 'Jade', color: '#009e73', tagline: 'Chill thinker' },
    { id: 'sunny', name: 'Sunny', color: '#f0e442', tagline: 'Sunny show-off' },
    { id: 'orchid', name: 'Orchid', color: '#cc79a7', tagline: 'Fancy and fabulous' },
    { id: 'frost', name: 'Frost', color: '#eeeeee', tagline: 'Old-school gentleman' },
    { id: 'honey', name: 'Honey', color: '#e69f00', tagline: 'Sweet but stubborn' },
    { id: 'marine', name: 'Marine', color: '#0072b2', tagline: 'Steady as the tide' },
    { id: 'cocoa', name: 'Cocoa', color: '#8b5a3c', tagline: 'Cozy homebody' },
    { id: 'slate', name: 'Slate', color: '#7d84a8', tagline: 'Quiet strategist' },
  ].map(Object.freeze),
);

export const DEFAULT_CHARACTER = CHARACTERS[0].id;

export function characterById(id) {
  return CHARACTERS.find((c) => c.id === id) ?? null;
}

// Color for a player object; falls back to its stored color (or gray) if the id is unknown.
export function playerColor(player) {
  return characterById(player?.character)?.color ?? plainColor(player?.color);
}
// A color that came from another player's browser: anything that isn't one becomes gray
export const plainColor = (color) => (/^#[0-9a-f]{3,8}$/i.test(color) ? color : '#888888');

// Accessories: a player can wear one (or none) on top of their blob.
export const ACCESSORIES = Object.freeze(
  [
    { id: 'none', name: 'None' },
    { id: 'scarf', name: 'Scarf' },
    { id: 'monocle', name: 'Monocle' },
    { id: 'glasses', name: 'Glasses' },
    { id: 'shades', name: 'Shades' },
    { id: 'bowtie', name: 'Bow tie' },
    { id: 'bandana', name: 'Bandana' },
    { id: 'mustache', name: 'Mustache' },
    { id: 'tophat', name: 'Top hat' },
    { id: 'bow', name: 'Bow' },
    { id: 'flower', name: 'Flower' },
    { id: 'sprout', name: 'Sprout' },
    { id: 'medal', name: 'Medal' },
    { id: 'blush', name: 'Blush' },
  ].map(Object.freeze),
);
export const DEFAULT_ACCESSORY = 'none';

export function accessoryById(id) {
  return ACCESSORIES.find((a) => a.id === id) ?? null;
}

// A known accessory id, or 'none' for anything else
export function sanitizeAccessory(id) {
  return accessoryById(id)?.id ?? DEFAULT_ACCESSORY;
}
