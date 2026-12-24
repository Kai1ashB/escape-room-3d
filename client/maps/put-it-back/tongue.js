// The language Orrun carved all over his vault (map 29, design/maps/29-put-it-back.md): 27 words, a small grammar, and which sign
// stands for which word. Both the signs and the grammar are different every game. Pure: no DOM, no Three.js.
//
// A thing is { n: 'bird', a: 'big' | 'small' | 'left' | 'right', c: 'one' | 'two' | 'three' | 'five' }, all three optional.
// A sentence is { s, v, o, not }: who, does what, to what. Without v it says what somebody is ("I friend"); without s it's a request.
export const PAGES = [
  ['push', 'pull', 'door'], ['bird', 'fish', 'snail'], ['goat', 'stone', 'I'],
  ['take', 'give', 'spoon'], ['one', 'two', 'three'], ['big', 'small', 'sand'],
  ['left', 'right', 'eat'], ['walk', 'not', 'you'], ['five', 'what', 'friend'],
];
export const WORDS = PAGES.flat();
export const ANIMALS = ['bird', 'fish', 'snail', 'goat'];
export const VALUE = { one: 1, two: 2, three: 3, five: 5 };
export const numberWord = (n) => Object.keys(VALUE).find((k) => VALUE[k] === n) ?? null;

// How the sentences go: where who, does and what stand; whether "not" and the describing words come before or after
export const ORDERS = ['svo', 'sov', 'vso'];
export const GRAMMARS = ORDERS.flatMap((order) => [true, false].flatMap((notFirst) => [true, false].map((descFirst) => ({ order, notFirst, descFirst }))));

export function thing(t, g) {
  if (!t) return [];
  const words = [t.c, t.a, t.n].filter(Boolean);
  return g.descFirst ? words : words.reverse();
}
export function say(x, g) {
  const neg = (w) => (x.not ? (g.notFirst ? ['not', ...w] : [...w, 'not']) : w);
  const s = thing(x.s, g), o = thing(x.o, g);
  if (!x.v) return [...s, ...neg(o)];
  const v = neg([x.v]);
  return [...g.order].flatMap((k) => (k === 's' ? s : k === 'v' ? v : o));
}
// The same in English, for the end card and the notebook once it's all in ink
const A = { one: 'one', two: 'two', three: 'three', five: 'five' };
export function english(x) {
  const t = (y) => (y ? [y.c && A[y.c], y.a, y.n].filter(Boolean).join(' ') : '');
  if (!x.v) return `${t(x.s)}${x.not ? ' not' : ''} ${t(x.o)}`.trim();
  return [t(x.s), x.not && 'not', x.v, t(x.o)].filter(Boolean).join(' ');
}
export const sameWords = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
export const same = (a, b) => a.length === b.length && a.every((w, i) => w === b[i]);
