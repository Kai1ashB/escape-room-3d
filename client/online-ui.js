// What players see of the best times and the optional accounts (online.js does the talking):
// the best time under a picked map, the account window, and the completed / to do lists.
import { on } from './events.js';
import { ONLINE } from './online-config.js';
import { createOnline } from './online.js';
import { MIN_PASSWORD, fastest, finishedIn, justFinished, namesText, teamNames, timeText } from './online-data.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const PROBLEMS = {
  offline: "Couldn't reach the account server. Check your connection and try again.",
  'bad-username': 'Usernames are 3 to 20 letters, numbers, - or _.',
  'short-password': `Use at least ${MIN_PASSWORD} characters for the password.`,
  EMAIL_EXISTS: 'That username is taken.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes, then try again.',
  USER_DISABLED: 'That account has been turned off.',
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'To be safe, sign out and in again, then delete the account.',
  ...Object.fromEntries(['INVALID_LOGIN_CREDENTIALS', 'EMAIL_NOT_FOUND', 'INVALID_PASSWORD'].map((k) => [k, "That username and password don't match."])),
};
const problem = (err) => PROBLEMS[err.reason] ?? (err.retry ? PROBLEMS.offline : "That didn't work. Try again in a moment.");

// maps: MAPS; listed: the map ids in the lists' order; onFilter(): the lists show other maps now; session(): the room being played, if any;
// debug: test rooms can jump to the end, so their games don't count
export function setupOnline({ maps, listed, onFilter, session, toast, debug }) {
  const config = __ONLINE_LOCAL__ ?? ONLINE; // (a test project on this machine)
  const online = createOnline({ config });
  if (!online.enabled) return { showBest() {}, listed: () => listed };
  const TRACKED = listed.filter((id) => id !== 'practice'); // the Practice Room isn't one to tick off
  const rows = () => document.querySelectorAll('.map-row');

  // ---------- Best times ----------
  // into: 'map-best' (the lobby) or 'new-map-best' (the host's next map)
  function showBest(into, id) {
    const box = $(into);
    box.hidden = !id;
    if (!id || box.dataset.map === id) return;
    box.dataset.map = id;
    const known = online.knownBest(id);
    writeBest(box, known === undefined ? 'Best time: …' : known);
    online.best(id, fastest(maps[id].info)).then(
      (best) => { if (box.dataset.map === id) writeBest(box, best); },
      () => { if (box.dataset.map === id) { if (known === undefined) writeBest(box, "Best time: couldn't load it"); delete box.dataset.map; } }, // asked again at the next click
    );
  }
  function writeBest(box, best) {
    if (typeof best === 'string') return void box.replaceChildren(best);
    if (!best) return void box.replaceChildren("No best time yet. Be the first!");
    box.replaceChildren('Best time ', el('span', { className: 'map-best-time', textContent: timeText(best.ms) }), ` · ${namesText(best.names)}`);
  }
  // The boxes ask again the next time they show a map
  const staleBests = () => { for (const into of ['map-best', 'new-map-best']) delete $(into).dataset.map; };

  // ---------- A game ends ----------
  const endBest = $('end-best');
  on('state', ({ state, prev }) => {
    if (!state.escapedAt) { endBest.hidden = true; return; }
    if (!justFinished(state, prev) || (debug && !__ONLINE_LOCAL__)) return;
    if (TRACKED.includes(state.map)) online.setDone(state.map, true);
    const room = session();
    if (!room?.isHost) return; // the host keeps the room's clock, so the host reports the time
    const { info } = maps[state.map];
    const ms = finishedIn(state, info);
    if (ms === null) return;
    online.submit({ map: state.map, ms, names: teamNames(state.players), hard: state.hard, floor: fastest(info) })
      .then((record) => { if (record && session() === room) room.send({ t: 'record', map: state.map, ms }); });
  });
  // The host says the room set a new best time: it goes on everybody's end card
  on('net:record', ({ map, ms }) => {
    if (!maps[map] || !Number.isFinite(ms)) return;
    if (!session()?.isHost) online.forgetBest(map);
    staleBests();
    endBest.replaceChildren('New best time: ', el('span', { className: 'map-best-time', textContent: timeText(ms) }));
    endBest.hidden = false;
  });
  on('game-leave', staleBests);

  // ---------- Completed and to do, in the map lists ----------
  let filter = 'all';
  const FILTERS = { all: 'All', todo: 'To do', done: 'Completed' };
  const passes = (id) => !online.account || filter === 'all' || (TRACKED.includes(id) && online.isDone(id) === (filter === 'done'));
  for (const box of document.querySelectorAll('.map-filter')) {
    for (const [key, text] of Object.entries(FILTERS)) box.append(el('button', { type: 'button', textContent: text, onclick: () => { filter = key; syncLists(); } }));
    for (const b of box.children) b.setAttribute('role', 'radio');
  }
  function syncLists() {
    for (const box of document.querySelectorAll('.map-filter')) {
      box.hidden = !online.account;
      [...box.children].forEach((b, i) => b.setAttribute('aria-checked', String(Object.keys(FILTERS)[i] === filter)));
    }
    for (const row of rows()) {
      const done = Boolean(online.account) && online.isDone(row.dataset.id);
      row.classList.toggle('done', done);
      row.title = done ? 'Completed' : '';
      row.hidden = !passes(row.dataset.id);
    }
    for (const list of document.querySelectorAll('.map-list')) list.dataset.empty = [...list.querySelectorAll('.map-row')].some((r) => !r.hidden) ? '' : filter === 'done' ? 'Nothing completed yet' : 'All done!';
    onFilter?.();
  }

  // ---------- The account window ----------
  const box = $('account'), opener = $('account-open');
  let deleteArmed = 0;
  const say = (text) => { $('account-status').textContent = text; $('account-status').classList.toggle('error', Boolean(text)); };
  function syncAccount() {
    const who = online.account;
    const count = TRACKED.filter(online.isDone).length;
    opener.hidden = false;
    opener.textContent = who ? 'My maps' : 'Sign in';
    opener.title = who ? `${who.name}: ${count} of ${TRACKED.length} maps completed` : 'Optional: keep track of the maps you\'ve completed';
    $('account-title').textContent = who ? who.name : 'Your account';
    $('account-form').hidden = Boolean(who);
    $('account-home').hidden = !who;
    if (!who) return;
    $('account-count').textContent = `${count} of ${TRACKED.length} completed. Finishing a map ticks it off; you can also do it here.`;
    const list = $('account-maps'), focused = document.activeElement?.dataset?.map, top = list.scrollTop;
    const group = (title, ids) => el('div', { className: 'account-group' }, el('h3', { textContent: `${title} (${ids.length})` }), ...ids.map((id) => {
      const tick = el('input', { type: 'checkbox', checked: online.isDone(id), onchange: () => online.setDone(id, tick.checked) });
      tick.dataset.map = id;
      return el('label', { className: 'check' }, tick, el('span', { textContent: maps[id].info.title }));
    }));
    list.replaceChildren(group('To do', TRACKED.filter((id) => !online.isDone(id))), group('Completed', TRACKED.filter(online.isDone)));
    list.scrollTop = top;
    if (focused) list.querySelector(`[data-map="${focused}"]`)?.focus({ preventScroll: true });
  }
  function openAccount() {
    say('');
    resetDelete();
    $('account-password').value = '';
    box.hidden = false;
    syncAccount();
    (online.account ? $('account-close') : $('account-name')).focus();
    online.refresh().catch(() => {});
  }
  function closeAccount() { box.hidden = true; opener.focus(); }
  async function attempt(work, ...buttons) {
    say('');
    for (const b of buttons) b.disabled = true;
    try { await work(); $('account-password').value = ''; return true; } catch (err) { say(problem(err)); return false; } finally { for (const b of buttons) b.disabled = false; }
  }
  const enter = (how) => attempt(() => online[how]($('account-name').value.trim(), $('account-password').value), $('account-enter'), $('account-create'));
  opener.addEventListener('click', openAccount);
  $('account-close').addEventListener('click', closeAccount);
  box.addEventListener('pointerdown', (e) => { if (e.target === box) closeAccount(); });
  $('account-form').addEventListener('submit', (e) => { e.preventDefault(); enter('signIn'); });
  $('account-create').addEventListener('click', () => enter('signUp'));
  $('account-leave').addEventListener('click', () => { online.signOut(); $('account-name').focus(); });
  function resetDelete() { clearTimeout(deleteArmed); deleteArmed = 0; $('account-delete').textContent = 'Delete account'; }
  $('account-delete').addEventListener('click', async () => {
    if (!deleteArmed) { // it can't be undone, so ask once more
      $('account-delete').textContent = 'Sure? Click again';
      deleteArmed = setTimeout(resetDelete, 4000);
      return;
    }
    resetDelete();
    $('account-delete').disabled = true;
    try { await online.deleteAccount(); toast('Your account is deleted', 4000); } catch (err) { toast(problem(err), 6000); } finally { $('account-delete').disabled = false; }
  });
  // Keys typed here are for this window: in the lobby, Enter would also create a room
  for (const e of [box, opener]) e.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Escape' && !box.hidden) closeAccount();
  });

  online.onChange(() => { syncLists(); syncAccount(); });
  syncLists();
  syncAccount();
  online.start();
  return { showBest, listed: () => listed.filter(passes) };
}
