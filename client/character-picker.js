// Character UI: the picker in the lobby and the "Character" section of the pause menu.
// A player picks a character (color) and, optionally, one accessory to wear (a scarf, a
// monocle, ...), with a live preview of their blob.
//
// Both choices are remembered in localStorage and sent with the join message; in game,
// picking a free character asks the host ({ t: 'choose-character' }), which answers with
// 'character-result' and broadcasts the new room state; the accessory is sent with
// { t: 'choose-accessory' } and comes back in the room state.
import { CHARACTERS, DEFAULT_CHARACTER, ACCESSORIES, characterById, accessoryById, sanitizeAccessory } from './characters.js';
import { on } from './events.js';
import { renderCharacterPortraits, STYLE_IDS } from './character-models.js';
import './characters.css';

const STORAGE_KEY = 'player.character';
const ACCESSORY_KEY = 'player.accessory';

// The character this player would like (their saved choice, or the default)
export function preferredCharacter() {
  let id = null;
  try { id = localStorage.getItem(STORAGE_KEY); } catch {}
  return characterById(id) ? id : DEFAULT_CHARACTER;
}
// The accessory this player would like to wear ('none' if they haven't picked one)
export function preferredAccessory() {
  try { return sanitizeAccessory(localStorage.getItem(ACCESSORY_KEY)); } catch { return 'none'; }
}
function savePreference(id) {
  try { localStorage.setItem(STORAGE_KEY, id); } catch {}
}
function saveAccessory(id) {
  try { localStorage.setItem(ACCESSORY_KEY, sanitizeAccessory(id)); } catch {}
}

// The look the page is in (the map being browsed in the lobby, or the one being played): the
// portraits and the preview are drawn in that map's style, as the player will look there
const currentLook = () => document.body.dataset.look || 'lofi';

// Plain portraits of each character, drawn once per look (falls back to the color dot)
const portraits = new Map();
function portraitFor(id, look = currentLook()) {
  if (!portraits.has(look)) portraits.set(look, {});
  const drawn = portraits.get(look);
  if (!(id in drawn)) { try { drawn[id] = renderCharacterPortraits({ style: look, ids: [id] })[id]; } catch { drawn[id] = undefined; } }
  return drawn[id];
}
const previews = new Map(); // look:character:accessory -> the big preview
function previewOf(character, accessory, look = currentLook()) {
  const key = `${look}:${character}:${accessory}`;
  if (!previews.has(key)) {
    let src = null;
    try { src = renderCharacterPortraits({ size: 220, accessory, ids: [character], style: look })[character] ?? null; } catch {}
    if (previews.size > 40) previews.delete(previews.keys().next().value);
    previews.set(key, src);
  }
  return previews.get(key);
}
const portraitImgs = new Set(); // every swatch's portrait, redrawn when the look changes
const styleRenders = new Set(); // every preview's render()

// Builds a radio group of swatches. Native radios give arrow-key navigation, skip disabled
// options, and work with screen readers; the swatch styling lives in characters.css.
function buildPicker(container, groupName, onPick) {
  const legend = document.createElement('div');
  legend.className = 'char-legend';
  legend.id = `${groupName}-label`;
  legend.textContent = 'Character';
  const grid = document.createElement('div');
  grid.className = 'char-grid';
  grid.setAttribute('role', 'radiogroup');
  grid.setAttribute('aria-labelledby', legend.id);

  const inputs = new Map();
  for (const c of CHARACTERS) {
    const label = document.createElement('label');
    label.className = 'char-swatch';
    label.style.setProperty('--char-color', c.color);
    label.dataset.character = c.id;
    label.title = `${c.name}: ${c.tagline}`;
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = groupName;
    input.value = c.id;
    input.addEventListener('change', () => { if (input.checked) onPick(c.id); });
    const body = document.createElement('span');
    body.className = 'char-body';
    body.innerHTML = '<span class="char-dot"></span><span class="char-name"></span><span class="char-owner"></span>';
    body.querySelector('.char-name').textContent = c.name;
    const portrait = portraitFor(c.id);
    if (portrait) {
      const img = document.createElement('img');
      img.className = 'char-portrait'; img.src = portrait; img.alt = ''; img.draggable = false;
      img.dataset.character = c.id;
      portraitImgs.add(img);
      body.querySelector('.char-dot').replaceWith(img);
    }
    label.append(input, body);
    grid.append(label);
    inputs.set(c.id, input);
  }
  container.append(legend, grid);
  return inputs;
}

// Accessory section: a preview of your blob plus a ‹ accessory › cycler.
// get() returns { character, accessory }; set(id) is called with the newly picked accessory.
function buildStyle(container, groupName, get, set) {
  const box = document.createElement('div');
  box.className = 'char-style';
  box.innerHTML = `<img class="char-preview" alt="" draggable="false" /><div class="char-slots"><div class="char-slot"><span class="char-slot-name">Wear</span><button type="button" class="char-cycle" data-dir="-1" aria-label="Previous accessory">‹</button><span class="char-slot-value" id="${groupName}-accessory" aria-live="polite"></span><button type="button" class="char-cycle" data-dir="1" aria-label="Next accessory">›</button></div><div class="char-tagline"></div></div>`;
  for (const b of box.querySelectorAll('.char-cycle')) {
    b.addEventListener('click', () => {
      const i = ACCESSORIES.findIndex((a) => a.id === get().accessory);
      set(ACCESSORIES[(i + Number(b.dataset.dir) + ACCESSORIES.length) % ACCESSORIES.length].id);
    });
  }
  const value = box.querySelector('.char-slot-value');
  const tagline = box.querySelector('.char-tagline');
  container.append(box);

  let lastPreview = '';
  const render = function render() {
    const { character, accessory } = get();
    const c = characterById(character);
    value.textContent = accessoryById(accessory)?.name ?? 'None';
    tagline.textContent = `${c.name}: ${c.tagline}`;
    const key = `${currentLook()}:${character}:${accessory}`;
    if (key !== lastPreview) {
      lastPreview = key;
      const src = previewOf(character, accessory);
      const img = box.querySelector('.char-preview');
      if (src) img.src = src; else img.hidden = true;
    }
  };
  styleRenders.add(render);
  return render;
}

// When the look changes (another map picked in the lobby, or a game starts), redraw the portraits
// and previews in the new map's style. Drawn ones swap straight away; a look not drawn yet waits
// until the page has shown the new look, so picking a map never waits on the portraits, and they're
// drawn one a frame, so they never hold the picture up either.
let redraws = 0;
function redraw() {
  const mine = ++redraws, look = currentLook(), list = [...portraitImgs];
  const step = () => {
    if (mine !== redraws) return; // the look changed again
    while (list.length) {
      const img = list.shift(), fresh = !(img.dataset.character in (portraits.get(look) ?? {})), src = portraitFor(img.dataset.character, look);
      if (src) img.src = src;
      if (fresh) return void requestAnimationFrame(step);
    }
    for (const render of styleRenders) render();
  };
  step();
}
const allDrawn = (look) => CHARACTERS.every((c) => c.id in (portraits.get(look) ?? {}));
let redrawTimer = 0;
new MutationObserver(() => {
  cancelAnimationFrame(redrawTimer);
  if (allDrawn(currentLook())) return redraw();
  redrawTimer = requestAnimationFrame(() => { redrawTimer = requestAnimationFrame(redraw); });
}).observe(document.body, { attributes: true, attributeFilter: ['data-look'] });

// With the lobby up and nothing else going on, draw the portraits in every look ahead of time, one
// by one. Not during a game: drawing one holds the picture up for a moment.
{
  const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 300));
  const lobby = document.getElementById('lobby');
  const jobs = STYLE_IDS.flatMap((look) => [
    ...CHARACTERS.map((c) => () => portraitFor(c.id, look)),
    () => previewOf(preferredCharacter(), preferredAccessory(), look),
  ]);
  const next = () => {
    if (lobby?.hidden) return void setTimeout(next, 3000);
    jobs.shift()?.();
    if (jobs.length) idle(next, { timeout: 4000 });
  };
  setTimeout(() => idle(next, { timeout: 4000 }), 2500);
}

function setup(container, groupName, onPick) {
  container.classList.add('char-picker');
  container.innerHTML = '';
  return buildPicker(container, groupName, onPick);
}

// ---------- Lobby ----------
const lobbyEl = document.getElementById('lobby-character');
let lobbyAccessory = preferredAccessory();
let renderLobbyStyle = () => {};
const lobbyInputs = lobbyEl ? setup(lobbyEl, 'lobby-character', (id) => { savePreference(id); renderLobbyStyle(); }) : new Map();
if (lobbyEl) {
  renderLobbyStyle = buildStyle(lobbyEl, 'lobby-style', () => ({ character: preferredCharacter(), accessory: lobbyAccessory }), (id) => {
    lobbyAccessory = sanitizeAccessory(id);
    saveAccessory(lobbyAccessory);
    renderLobbyStyle();
  });
}
function syncLobby() {
  lobbyAccessory = preferredAccessory();
  const input = lobbyInputs.get(preferredCharacter());
  if (input) input.checked = true;
  renderLobbyStyle();
}
syncLobby();

// ---------- Pause menu ----------
const pauseEl = document.getElementById('pause-character');
let session = null;
let state = null;
const me = () => state?.players.find((p) => p.id === session?.selfId);
const pauseInputs = pauseEl
  ? setup(pauseEl, 'pause-character', (id) => session?.send({ t: 'choose-character', character: id }))
  : new Map();
const renderPauseStyle = pauseEl
  ? buildStyle(pauseEl, 'pause-style', () => ({ character: me()?.character ?? preferredCharacter(), accessory: me()?.accessory ?? 'none' }), (id) => {
      const accessory = sanitizeAccessory(id);
      saveAccessory(accessory);
      const mine = me();
      if (mine) mine.accessory = accessory; // show it straight away; the host's state confirms it
      renderPauseStyle();
      session?.send({ t: 'choose-accessory', accessory });
    })
  : () => {};
if (pauseEl) pauseEl.hidden = true;

// Reflect the room state: my character checked, others' characters disabled with their name
function syncPause() {
  if (!pauseEl) return;
  pauseEl.hidden = !session || !state;
  if (pauseEl.hidden) return;
  const owners = new Map(state.players.map((p) => [p.character, p]));
  for (const [id, input] of pauseInputs) {
    const owner = owners.get(id);
    const mine = owner?.id === session.selfId;
    const takenBy = owner && !mine ? owner : null;
    input.checked = mine;
    input.disabled = Boolean(takenBy);
    const label = input.closest('.char-swatch');
    label.classList.toggle('taken', Boolean(takenBy));
    label.title = takenBy ? `${characterById(id).name} is taken by ${takenBy.name}` : `${characterById(id).name}: ${characterById(id).tagline}`;
    label.querySelector('.char-owner').textContent = takenBy ? takenBy.name : mine ? 'you' : '';
  }
  renderPauseStyle();
}

on('game-enter', (e) => { session = e.session; state = e.state; syncPause(); });
on('state', (e) => { state = e.state; syncPause(); });
on('character-result', (msg) => {
  if (msg.ok && msg.character) savePreference(msg.character);
  syncPause(); // undo the optimistic check if the host said no
});
on('game-leave', () => { session = null; state = null; syncPause(); syncLobby(); });
