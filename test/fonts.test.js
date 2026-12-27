// The lettering on a map's painted signs has to be there before they're painted (client/maps/fonts.js):
// every font a map's code paints with is on that map's list, and every font on a list is one the page has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FONTS, LETTERS } from '../client/maps/fonts.js';

const root = new URL('../client/', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const packs = new Set([...read('main.js').matchAll(/@fontsource\/([\w-]+)/g)].map((m) => plain(m[1])));
const own = new Set(readdirSync(new URL('looks/', root)).flatMap((f) => [...read(`looks/${f}`).matchAll(/@font-face \{ font-family: '([^']+)'/g)].map((m) => plain(m[1]))));

// Where a font is named in code: after a size (`700 20px Oswald, …`), or as a quoted name at the start of a list of fonts ('"Outfit", sans-serif')
const named = (code) => new Set([...code.matchAll(/(?:px ["']?|["'`]["']?)([A-Z][A-Za-z0-9 ]{2,24})["']?(?=["'`]?,? ?["']?(?:[A-Z][\w ]+["']?, ?["']?)*(?:sans-serif|serif|monospace|cursive|system-ui))/g)].map((m) => m[1]));

test('every font a map paints with is fetched before it is painted', () => {
  for (const id of readdirSync(new URL('maps/', root), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    if (id === 'guest-star' || id === 'practice') continue; // (these paint theirs again when the letters come)
    const used = new Set(readdirSync(new URL(`maps/${id}/`, root)).filter((f) => f.endsWith('.js')).flatMap((f) => [...named(read(`maps/${id}/${f}`))]));
    const list = new Set(FONTS[id] ?? []), missing = [...used].filter((f) => packs.has(plain(f)) && !list.has(f));
    assert.deepEqual(missing, [], `${id} paints with these, but they aren't on its list in maps/fonts.js`);
    assert.ok(list.size, `${id} has a list`);
  }
});

test('every font on a list exists', () => {
  for (const [id, list] of Object.entries(FONTS)) for (const f of list) assert.ok(packs.has(plain(f)) || own.has(plain(f)), `${id}: ${f}`);
});

test('a font that only has a few characters is asked for by one of them', () => {
  const lists = new Set(Object.values(FONTS).flat()), parts = readdirSync(new URL('looks/', root)).flatMap((f) => [...read(`looks/${f}`).matchAll(/@font-face \{([^}]+)\}/g)].map((m) => m[1])).filter((b) => /unicode-range/.test(b));
  let n = 0; for (const b of parts) { const name = /font-family: '([^']+)'/.exec(b)[1]; if (!lists.has(name)) continue; n++;
    const spans = /unicode-range: ([^;]+)/.exec(b)[1].split(',').map((r) => r.trim().slice(2).split('-').map((h) => parseInt(h, 16))).map(([a, z = a]) => [a, z]);
    assert.ok([...LETTERS].some((c) => spans.some(([a, z]) => c.codePointAt(0) >= a && c.codePointAt(0) <= z)), `${name}: none of its characters are in LETTERS`); }
  assert.ok(n >= 2);
});
