// The lettering a map paints on its signs, notes and screens. It's fetched along with the map, before the first picture is
// painted: a picture painted too early shows a stand-in letter (wider, often: words run off the plate), and only on the
// screens that were still waiting for the font. (The page's own text needs none of this: it changes by itself.)
export const FONTS = {
  'golden-hour': ['Quicksand', 'Righteous'],
  'player-two': ['Press Start 2P'],
  'drawn-in': ['Architects Daughter', 'IBM Plex Mono'],
  'paper-moon': ['Patrick Hand', 'Fraunces'],
  'hollow-pine': ['Cinzel', 'Alegreya'],
  'ink-and-tide': ['Shippori Mincho'],
  'small-hours': ['Fredoka', 'Patrick Hand'],
  nightbloom: ['Federant', 'EB Garamond'],
  'dead-heat': ['Oswald', 'Special Elite'],
  'the-vanishing-act': ['Limelight', 'Josefin Sans', 'Poiret One'],
  'many-hands': ['Metamorphous', 'Marcellus'],
  songlight: ['Syne', 'Nunito', 'IBM Plex Mono', 'Patrick Hand'],
  'vital-signs': ['Lexend', 'Oswald', 'Righteous', 'IBM Plex Mono', 'Patrick Hand', 'Comic Neue'],
  kapow: ['Bangers', 'Comic Neue'],
  'red-eye': ['Barlow Condensed', 'Oswald'],
  'tray-tables-up': ['Outfit'],
  'aisle-nine': ['Rubik', 'Courier Prime', 'Comic Neue'],
  'sixteen-sunrises': ['Space Grotesk', 'Space Mono'],
  'slug-crossing': ['National Park'],
  'worst-in-show': ['Chango', 'Baloo 2'],
  'wing-it': ['Young Serif', 'Karla', 'Caveat'],
  'take-with-tea': ['Fell Quotes', 'IM Fell English', 'IM Fell English SC'],
  afterimage: ['Chakra Petch', 'Tilt Neon'],
  'the-long-time-out': ['Graduate', 'Archivo', 'Courier Prime', 'Patrick Hand'],
  'back-by-noon': ['Cabin', 'Yellowtail', 'IM Fell English SC', 'Righteous', 'Outfit'],
  'sealed-move': ['DM Serif Display', 'Libre Baskerville'],
  'one-credit-short': ['Permanent Marker', 'Atkinson Hyperlegible', 'Courier Prime', 'IM Fell English SC'],
  'put-it-back': ['Stardos Stencil', 'Zilla Slab'],
  'not-my-fault': ['Survey Dot', 'Bitter', 'Overpass'],
  'sign-here': ['Tilt Neon', 'Chakra Petch'],
  'olive-has-the-keys': ['Syne', 'Nunito'],
  'next-stop-sunrise': ['Limelight', 'Josefin Sans'],
};

// (a font comes in pieces, one for each alphabet, or for a single character: these are in the ones that get used)
export const LETTERS = 'Aa1"é·•–—’“”→×°½✓';

// Resolves when they're there, or after a while without them: a slow line shouldn't keep anybody out (the pictures are
// painted again when the letters do arrive)
export function fetchFonts(id, patience = 4000) {
  const all = globalThis.document?.fonts, wanted = new Set(FONTS[id] ?? []); if (!all || !wanted.size) return Promise.resolve();
  const kinds = new Set(); for (const f of all) { const name = f.family.replace(/["']/g, ''); if (wanted.has(name)) kinds.add(`${f.style} ${f.weight} 16px "${name}"`); }
  return Promise.race([Promise.allSettled([...kinds].map((k) => all.load(k, LETTERS))), new Promise((go) => setTimeout(go, patience))]);
}
