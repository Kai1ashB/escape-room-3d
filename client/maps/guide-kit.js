// The players' side of what the beginner maps share (Sign Here, Olive Has the Keys, Next Stop, Sunrise): keeping
// the state, saying things in turn, the notebook (B), hints (H), and the little lights that float over whatever
// can be done next (L turns them off and on). A map hands in its words and draws the rest itself.
import * as THREE from 'three';
import { audio } from '../audio.js';
import { softSolids } from '../drop.js';
import { h, btn, small, paper, panels } from './panel-kit.js';

export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const ease = (k) => k * k * (3 - 2 * k);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// words: { notes, hints: [{ id, name }], hintText(p, id, n), reasons, helper: { title, text, sound }, book }
// open(p): the ids that can be hinted at now
export function guide(ctx, { prefix, words, open: openIds, root }) {
  const G = { state: null, last: null, t: 0 };
  const shown = {}, told = {}, P = () => G.state?.puzzle;
  G.P = P;
  G.me = () => ctx.selfId();
  G.now = () => ctx.hostNow?.() ?? Date.now();
  G.eye = () => ctx.camera.position;
  G.nearest = ({ x, z }) => ctx.nearest?.(x, z) ?? ctx.camera.position; // whoever's closest, the same for everybody
  G.names = () => (G.state?.players ?? []).map((pl) => pl.name).join(', ');
  G.nameOf = (id) => G.state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  G.play = (name, where, opts = {}) => audio.play(`${prefix}-${name}`, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  G.say = (text, ms = 6000) => ctx.toast(text, ms);
  // does something again only when what it depends on changed
  G.once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  G.first = (key) => (told[key] ? false : (told[key] = true));
  G.paint = (o, data) => o.userData.tex.userData.redraw(data);
  G.solidChanged = () => ctx.emit?.('colliders-changed');
  G.setSolid = (o, on) => {
    if (o.userData.collider === on && o.visible === on) return;
    if (on && G.state) { o.visible = true; softSolids([o], G.solidChanged); } else { o.userData.collider = on; o.visible = on; }
    G.solidChanged();
  };
  G.ui = panels(ctx, P);

  // Lines one after the other, so none is lost under the next. Only the newest one waits: older ones would be old news
  let turnFree = 0, turn = 0;
  G.tell = (text, ms = 7000, sound = null, where = null) => {
    const at = performance.now(), mine = ++turn; const wait = Math.max(0, turnFree - at);
    setTimeout(() => { if (mine !== turn && wait) return; turnFree = performance.now() + ms - 1000; if (!P() || (P().won && !/^won/.test(sound ?? ''))) return; if (sound) G.play(sound.replace(/^won-/, ''), where, { volume: 0.7 }); G.say(text, ms); }, wait);
  };
  G.hush = () => { turnFree = 0; turn += 1; };

  // act: asks the host; react(action, payload, result, mine) then shows what came of it
  let react = () => {};
  G.onReact = (fn) => { react = fn; };
  G.act = async (action, payload = {}) => { const r = await ctx.request(action, payload); G.reacted(action, payload, r, true); return r; };
  G.reacted = (action, payload, r, mine) => {
    if (!r) return;
    if (!r.ok) { const text = mine && (words.reasons[r.reason] ?? ''); if (text) { G.play('no', null, { volume: 0.45 }); G.say(text, 4200); } react(action, payload, r, mine); return; }
    if (action === 'read' && r.fresh) { G.play('page', null, { volume: 0.4 }); if (mine) G.say('Copied into the notebook (B) for everybody.', 3200); }
    react(action, payload, r, mine);
  };

  // ----- Notes, the notebook, hints -----
  G.openNote = (k, extra = null) => { G.act('read', { note: k }); G.ui.open(words.notes[k].title, (b) => { if (extra) b.append(extra()); b.append(paper(words.text?.(P(), k) ?? words.notes[k].text)); }, { wide: Boolean(extra) }); };
  G.openBook = () => {
    G.play('page', null, { volume: 0.4 });
    G.ui.open('Notebook', (b, p) => {
      const read = Object.keys(p.read);
      if (!read.length) b.append(small('Nothing in here yet. Whatever anybody reads is copied here for everybody.'));
      for (const k of read) b.append(h('div', { class: 'divider', style: 'margin:12px 0 6px', textContent: words.notes[k].title }), paper(words.text?.(p, k) ?? words.notes[k].text));
    }, { wide: true, watch: (p) => p.read });
  };
  const nameOfHint = (id) => words.hints.find((x) => x.id === id).name;
  G.openHints = () => {
    const said = ctx.draft('hints', { id: '', n: 0 }, () => draw());
    let out = null;
    const text = () => { const { id, n } = said.v; return id && n && words.hints.some((x) => x.id === id) ? `${nameOfHint(id)} · ${n} of 3\n${words.hintText(P(), id, n)}` : words.helper.text; };
    const draw = () => { if (out?.isConnected) out.textContent = text(); };
    G.ui.open(words.helper.title, (b, p) => {
      out = h('div', { class: 'screen-text', textContent: text() });
      const ids = openIds(p);
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) { said.set({ id, n: 3 }); return; } G.act('hint', { puzzle: id }).then((r) => { if (r?.ok) { if (words.helper.sound) G.play(words.helper.sound, null, { volume: 0.4 }); said.set({ id, n: r.level }); } }); } } }, nameOfHint(id), h('small', { textContent: used >= 3 ? 'that\'s the answer: press to read it again' : used ? `${used} of 3 · press for a bigger one` : 'press for a small one' })); })));
      const seen = ids.filter((id) => (p.hints[id] ?? 0) > 1);
      if (seen.length) b.append(h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:10px' }, ...seen.flatMap((id) => Array.from({ length: p.hints[id] }, (_, i) => btn(`${nameOfHint(id)} ${i + 1}`, () => said.set({ id, n: i + 1 }))))));
    }, { wide: true, watch: (p) => [p.hints, openIds(p)] });
  };

  // ----- The lights over what can be done next -----
  const pool = [], geo = new THREE.OctahedronGeometry(0.1), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(words.beacon ?? '#ffd23f').multiplyScalar(1.5), toneMapped: false });
  let beacons = true;
  function floats(spots, dt) {
    while (pool.length < spots.length) { const o = new THREE.Mesh(geo, mat); o.scale.set(0.8, 1.35, 0.8); o.raycast = () => {}; o.userData.keep = true; o.k = 0; root.add(o); pool.push(o); }
    pool.forEach((o, i) => {
      const s = beacons ? spots[i] : null, eye = G.eye(), at = s ?? o.at;
      if (s) o.at = s;
      if (!at) { o.visible = false; return; }
      // it steps aside when you're close: by then you've found it
      const d = Math.hypot(eye.x - at[0], eye.z - at[2]);
      o.k = damp(o.k, s ? clamp((d - 1.5) / 1.2) : 0, 7, dt);
      o.visible = o.k > 0.02;
      o.position.set(at[0], at[1] + Math.sin(G.t * 2.4 + i) * 0.06, at[2]);
      o.rotation.y = G.t * 1.6;
      const k = o.k * clamp(d / 9, 1, 2); o.scale.set(0.8 * k, 1.35 * k, 0.8 * k);
    });
  }

  // ----- Frame and keys -----
  G.update = (dt, spots) => { G.t = ctx.time?.(dt) ?? G.t + dt; floats(spots, dt); };
  G.key = (e) => {
    if (!P()) return false;
    if (e.code === 'KeyH') { G.openHints(); return true; }
    if (e.code === 'KeyB') { G.openBook(); return true; }
    if (e.code === 'KeyL') { beacons = !beacons; G.say(beacons ? 'The guide lights are back on.' : 'No more guide lights. L brings them back.', 2600); return true; }
    return false;
  };
  // What's under the crosshair right now (for keys other than E)
  const ray = new THREE.Raycaster(), mid = new THREE.Vector2(0, 0); ray.far = 2.5;
  G.aimed = (interactables) => {
    ray.setFromCamera(mid, ctx.camera);
    for (const { object } of ray.intersectObject(root, true)) { let o = object; while (o && !interactables.includes(o)) o = o.parent; if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; return o ?? null; }
    return null;
  };
  // A new state: draw(p, snap), then changes(before, after) if this isn't the first one
  G.apply = (next, { draw, changes, start }) => {
    const q = G.last;
    G.state = next;
    const p = next.puzzle;
    G.last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && G.first('start')) start?.(p);
    G.ui.refresh();
  };
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) G.redraw?.(P()); }).catch(() => {});
  const time = (s) => { const secs = Math.max(0, Math.round((s.escapedAt - s.startedAt) / 1000)); return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; };
  G.card = (s, { title, first, clean, helped, alone, extra = [] }) => {
    const p = s.puzzle, slips = Object.entries(p.slips);
    return { title, lines: [first, { text: time(s), stat: true }, slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : clean, p.hintCount ? helped(p.hintCount) : alone, ...extra, G.names() ? `Played by ${G.names()}` : ''].filter(Boolean), delay: 13000 };
  };
  return G;
}
