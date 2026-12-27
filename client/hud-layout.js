// Keeps the in-game chips off each other, whatever their text, font and window size.
const GAP = 8;

// Boxes are { left, top, right, bottom } in page pixels, or null when the chip isn't shown.
// Returns how far each chip moves from its usual place.
export function hudLayout({ height, edge = 14, label, players, voice, status, holding, help }) {
  const meet = (a, b) => a && b && a.left < b.right + GAP && b.left < a.right + GAP;
  // the status drops below the room name and the mic when it would run into them
  let statusTop = null;
  if (meet(status, label) || meet(status, voice)) {
    statusTop = Math.max(...[label, voice].filter((b) => meet(status, b)).map((b) => b.bottom)) + GAP;
    if (meet(status, players) && statusTop < players.bottom + GAP) statusTop = players.bottom + GAP;
  }
  // messages come in a fifth of the way down, or under the status when that has dropped as far
  const statusEnd = status ? (statusTop ?? edge) + status.bottom - status.top + GAP : 0;
  const toastTop = statusEnd > height * 0.2 ? statusEnd : null;
  // the bottom row: the key help, what you hold above it, and the chat above whatever reaches the left side
  const helpHeight = help ? help.bottom - help.top : 0;
  const holdingBottom = helpHeight ? edge + helpHeight + GAP : null;
  const chat = { left: 16, right: 396 }, fps = { left: 16, right: 110 };
  const over = (a) => (meet(a, help) ? edge + helpHeight + GAP : 0);
  const fpsBottom = Math.max(edge, over(fps));
  let chatBottom = Math.max(edge, over(chat));
  if (meet(chat, holding)) chatBottom = Math.max(chatBottom, (holdingBottom ?? height - holding.bottom) + holding.bottom - holding.top + GAP);
  return { statusTop, toastTop, holdingBottom, fpsBottom, chatBottom };
}

export function watchHud() {
  const $ = (id) => document.getElementById(id), hud = $('hud');
  const box = (el) => { const r = el?.getBoundingClientRect(); return r?.width ? r : null; };
  const set = (name, v, on = hud) => { const s = v === null ? '' : `${Math.round(v)}px`; if (on.style.getPropertyValue(name) !== s) on.style.setProperty(name, s); };
  const place = () => {
    if (hud.hidden) return set('--toast-top', null, $('toast'));
    const mic = $('hud-voice');
    const r = hudLayout({ height: innerHeight, label: box($('room-label')), players: box($('players')), voice: box(mic?.firstElementChild ?? mic), status: box($('map-status')), holding: box($('holding')), help: box($('help')) });
    set('--toast-top', r.toastTop, $('toast')); set('--status-top', r.statusTop); set('--holding-bottom', r.holdingBottom); set('--fps-bottom', r.fpsBottom); set('--chat-bottom', r.chatBottom);
  };
  const watch = new ResizeObserver(place);
  for (const id of ['hud', 'room-label', 'players', 'map-status', 'holding', 'help', 'hud-voice']) if ($(id)) watch.observe($(id));
}
