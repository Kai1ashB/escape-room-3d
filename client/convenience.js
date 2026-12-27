// Small helpers that make the lobby and the messages easier to use (no page needed, so they're tested)

// Whether a map is for this many players (0: any number)
export const fitsCrew = (info, count) => !count || (count >= info.minPlayers && count <= info.maxPlayers);

// The room code in a pasted invite link, or null if it isn't one
export function codeFromLink(text) {
  const found = /[?&]room=([^&#\s]+)/i.exec(String(text ?? ''));
  return (found && found[1].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)) || null;
}

// How long a message has to stay up to be read, in milliseconds
export const readingTime = (text) => Math.min(9000, 800 + String(text ?? '').length * 45);

// "another 1 seconds": a countdown that got to one
export const oneOf = (text) => String(text ?? '').replace(/(?<![\d.,:])1 (second|minute|hour)s\b/g, '1 $1');
