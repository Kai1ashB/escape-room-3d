// Shared drafts: what players have dialed, typed or picked on something but haven't tried yet.
// Everyone who has the same thing open sees the same values and can change them, live. The host
// keeps the drafts (room-host.js), so somebody who opens the thing later finds it as it was left.
//
// In a map (ctx.draft, see maps/client.js):
//   const d = ctx.draft('safe', { a: 0, b: 0 }, () => draw());   // or a list: ctx.draft('safe', [0, 0, 0], draw)
//   d.v          the values now: { a, b } (or the list)
//   d.set({ a: 4 })          changes some of them, for everybody (a list takes { 2: 5 } or a whole list)
//   d.reset()                back to how it started, for everybody
//   d.bind(input, 'a')       a text box, slider or menu that shows and changes one value
// The start values may be a function, when they follow from the room's state. A value keeps the type it
// started with (null: anything), so nobody can slip in something the map doesn't expect.
// Something in the room that shows a draft all the time reads it with ctx.peek(key, start) and draws itself
// again in the map's drafted(key).
// The last callback given for a key is the one that's called: an open panel draws itself again there.

export const MAX_DRAFTS = 400; // in a room
export const MAX_FIELDS = 200; // in one draft
export const MAX_PATCH = 4000; // characters of JSON
const SEND_MS = 60; // a slider being dragged sends this often at most

const goodName = (s) => typeof s === 'string' && s.length > 0 && s.length <= 80 && !(s in Object.prototype);

// ---------- The host's side ----------
// Takes a player's change in. Returns { key, set } to tell everyone, or null if it isn't one.
export function takeDraft(drafts, msg) {
  const { key, set } = msg ?? {};
  if (!goodName(key) || !set || typeof set !== 'object' || Array.isArray(set)) return null;
  const names = Object.keys(set);
  if (!names.length || !names.every(goodName)) return null;
  let json;
  try { json = JSON.stringify(set); } catch { return null; }
  if (json.length > MAX_PATCH) return null;
  const old = drafts.get(key);
  if (!old && drafts.size >= MAX_DRAFTS) return null;
  const next = { ...old, ...JSON.parse(json) };
  if (Object.keys(next).length > MAX_FIELDS) return null;
  drafts.set(key, next);
  return { key, set: JSON.parse(json) };
}

// ---------- A player's side ----------
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v);
const fits = (v, start) => (kind(start) === 'null' ? v !== undefined : kind(v) === kind(start) && (typeof v !== 'number' || Number.isFinite(v)));

// send({ key, set, n }) passes a change on to the host; changed(key) hears of every change on this screen
export function createDrafts({ send, changed: tell = () => {}, later = (fn, ms) => setTimeout(fn, ms), now = () => Date.now() }) {
  let all = new Map(); // key -> { base: the host's values, mine: name -> { v, n } still on their way, out: not sent yet }
  let seq = 0;
  const hooks = new Map(); // key -> what to call when it changes
  let era = 0; // changes with a new game: what was still waiting to be sent then isn't

  const entry = (key) => {
    if (!all.has(key)) all.set(key, { base: {}, mine: new Map(), out: null, sentAt: -Infinity });
    return all.get(key);
  };
  const changed = (key) => { for (const fn of hooks.get(key) ?? []) { try { fn(); } catch (err) { console.error(err); } } tell(key); };

  function flush(key) {
    const e = all.get(key);
    if (!e?.out) return;
    const set = e.out;
    e.out = null;
    e.sentAt = now();
    const n = ++seq;
    for (const f of Object.keys(set)) if (e.mine.has(f)) e.mine.get(f).n = n;
    send({ key, set, n });
  }
  function change(key, set) {
    const e = entry(key);
    for (const [f, v] of Object.entries(set)) e.mine.set(f, { v, n: Infinity });
    const waiting = Boolean(e.out);
    e.out = { ...e.out, ...set };
    if (waiting) return;
    const wait = e.sentAt + SEND_MS - now();
    if (wait <= 0) flush(key);
    else { const was = era; later(() => { if (was === era) flush(key); }, wait); }
  }

  return {
    // A change the host passed on ({ id, key, set, n }). Your own come back too: until the last one has,
    // you keep seeing what you did, and then what the host has, so everybody ends up with the same.
    receive(msg, selfId) {
      if (!goodName(msg?.key) || !msg.set || typeof msg.set !== 'object') return;
      const e = entry(msg.key);
      let news = false;
      for (const [f, v] of Object.entries(msg.set)) {
        if (!goodName(f)) continue;
        e.base[f] = v;
        const mine = e.mine.get(f);
        if (mine && msg.id === selfId && msg.n >= mine.n) { e.mine.delete(f); news ||= JSON.stringify(mine.v) !== JSON.stringify(v); }
        else if (!mine) news = true;
      }
      if (news) changed(msg.key);
    },
    // Everything there is, when you come in (or nothing, in a new game)
    load(drafts = {}) {
      era++;
      all = new Map();
      hooks.clear();
      for (const [key, set] of Object.entries(drafts)) if (goodName(key) && set && typeof set === 'object') entry(key).base = { ...set };
    },
    // What a draft says now, without taking part in it (something in the room that shows it)
    peek(key, start = {}) {
      const e = all.get(key);
      return Object.fromEntries(Object.keys(start).map((f) => { const v = e?.mine.has(f) ? e.mine.get(f).v : e?.base[f]; return [f, v !== undefined && fits(v, start[f]) ? v : start[f]]; }));
    },
    open(key, start = {}, onChange = null) {
      const startNow = () => (typeof start === 'function' ? start() : start);
      const list = [];
      if (onChange) list.push(onChange);
      hooks.set(key, list);
      const at = (s, f) => {
        const e = all.get(key);
        const v = e?.mine.has(f) ? e.mine.get(f).v : e?.base[f];
        return v !== undefined && fits(v, s[f]) ? v : s[f];
      };
      const d = {
        key,
        get v() {
          const s = startNow();
          return Array.isArray(s) ? s.map((_, i) => at(s, String(i))) : Object.fromEntries(Object.keys(s).map((f) => [f, at(s, f)]));
        },
        set(patch) {
          const s = startNow(), v = d.v, set = {};
          for (const [f, x] of Object.entries(patch)) if (f in s && fits(x, s[f]) && JSON.stringify(x) !== JSON.stringify(v[f])) set[f] = x;
          if (!Object.keys(set).length) return;
          change(key, set);
          changed(key);
        },
        reset() { d.set({ ...startNow() }); },
        // Shows one value in a text box, slider or menu, and shares what you do there
        bind(input, f, { read = (el) => (el.type === 'range' || el.type === 'number' ? Number(el.value) : el.type === 'checkbox' ? el.checked : el.value), show = null } = {}) {
          const draw = () => {
            const v = show ? show(d.v[f]) : d.v[f];
            if (input.type === 'checkbox') { input.checked = Boolean(v); return; }
            const text = String(v ?? '');
            if (input.value === text) return;
            // the caret stays where you were typing
            const typing = input.type === 'text' && globalThis.document?.activeElement === input;
            const [from, to] = typing ? [input.selectionStart, input.selectionEnd] : [];
            input.value = text;
            if (typing) input.setSelectionRange(from, to);
          };
          draw();
          input.addEventListener('input', () => d.set({ [f]: read(input) }));
          list.push(draw);
          return input;
        },
      };
      return d;
    },
  };
}
