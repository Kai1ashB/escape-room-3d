// Small helpers for a map's close-up panels, shared by the newer maps (Wing It, Take With Tea).
import { roomy } from './kit.js';

// An element: h('div', { class: 'x', on: { click } }, child, 'text', ...)
export function h(name, props = {}, ...kids) {
  const el = document.createElement(name);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
}
export const btn = (label, onClick, cls = '', extra = {}) => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick }, ...extra });
export const small = (text) => h('p', { class: 'note', textContent: text });
export const paper = (text) => h('div', { class: 'paper', textContent: text });
export function canvas(w, ht, draw, vh = 60) {
  const c = h('canvas', { width: w, height: ht, style: `max-width:100%;max-height:${vh}vh;width:auto;height:auto;display:block;margin:0 auto` });
  draw(roomy(c.getContext('2d')), w, ht);
  return c;
}

// Panels that follow the room's state. open(title, build, opts): build(body, state) fills it in.
//   watch(state)  what it shows: when that changes, it's built again (live(state) can update it in place)
//   shut(state)   true: it closes by itself
export function panels(ctx, state) {
  let refresh = null;
  function open(title, build, { wide = false, watch = null, live = null, onKey = null, shut = null, onClose = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; onClose?.(); }, build: (b) => { body = b; build(b, state()); } });
    seen = JSON.stringify(watch?.(state()) ?? null);
    refresh = () => {
      const p = state();
      if (shut?.(p)) { refresh = null; ctx.closePanel(); return; }
      live?.(p);
      if (!watch) return;
      const k = JSON.stringify(watch(p));
      if (k !== seen) { seen = k; const y = body.scrollTop; body.replaceChildren(); build(body, p); body.scrollTop = y; }
    };
  }
  return { open, refresh: () => refresh?.() };
}
