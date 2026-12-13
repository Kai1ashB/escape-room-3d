// Character selection UI: the picker in the lobby and the "Character" section of the pause menu.
// The lobby choice is remembered in localStorage and sent with the join message; in game,
// picking a free character asks the host ({ t: 'choose-character' }), which answers with
// 'character-result' and, on success, broadcasts the new room state.
import { CHARACTERS, DEFAULT_CHARACTER, characterById } from './characters.js';
import { on } from './events.js';
import './characters.css';

const STORAGE_KEY = 'player.character';

// The character this player would like (their saved choice, or the default)
export function preferredCharacter() {
  let id = null;
  try { id = localStorage.getItem(STORAGE_KEY); } catch {}
  return characterById(id) ? id : DEFAULT_CHARACTER;
}

function savePreference(id) {
  try { localStorage.setItem(STORAGE_KEY, id); } catch {}
}

// Builds a radio group of swatches. Native radios give arrow-key navigation, skip disabled
// options, and work with screen readers; the swatch styling lives in characters.css.
function buildPicker(container, groupName, onPick) {
  container.classList.add('char-picker');
  container.innerHTML = '';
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
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = groupName;
    input.value = c.id;
    input.addEventListener('change', () => { if (input.checked) onPick(c.id); });
    const body = document.createElement('span');
    body.className = 'char-body';
    body.innerHTML = '<span class="char-dot"></span><span class="char-name"></span><span class="char-owner"></span>';
    body.querySelector('.char-name').textContent = c.name;
    label.append(input, body);
    grid.append(label);
    inputs.set(c.id, input);
  }
  container.append(legend, grid);
  return inputs;
}

// ---------- Lobby ----------
const lobbyEl = document.getElementById('lobby-character');
const lobbyInputs = lobbyEl ? buildPicker(lobbyEl, 'lobby-character', savePreference) : new Map();
function syncLobby() {
  const input = lobbyInputs.get(preferredCharacter());
  if (input) input.checked = true;
}
syncLobby();

// ---------- Pause menu ----------
const pauseEl = document.getElementById('pause-character');
let session = null;
let state = null;
const pauseInputs = pauseEl
  ? buildPicker(pauseEl, 'pause-character', (id) => session?.send({ t: 'choose-character', character: id }))
  : new Map();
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
    label.title = takenBy ? `${characterById(id).name} is taken by ${takenBy.name}` : characterById(id).name;
    label.querySelector('.char-owner').textContent = takenBy ? takenBy.name : mine ? 'you' : '';
  }
}

on('game-enter', (e) => { session = e.session; state = e.state; syncPause(); });
on('state', (e) => { state = e.state; syncPause(); });
on('character-result', (msg) => {
  if (msg.ok && msg.character) savePreference(msg.character);
  syncPause(); // undo the optimistic check if the host said no
});
on('game-leave', () => { session = null; state = null; syncPause(); syncLobby(); });
