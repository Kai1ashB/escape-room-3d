import * as THREE from 'three';
import './same-look.js'; // (before anything makes a material)
import { giveBacks } from './two-sided.js';
import '@fontsource/righteous';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import '@fontsource/architects-daughter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/patrick-hand';
import '@fontsource/cinzel/700.css';
import '@fontsource/alegreya/400.css';
import '@fontsource/alegreya/400-italic.css';
import '@fontsource/alegreya/700.css';
import '@fontsource/shippori-mincho/500.css';
import '@fontsource/shippori-mincho/700.css';
import '@fontsource/shippori-mincho/800.css';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/federant';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/special-elite';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import '@fontsource/limelight';
import '@fontsource/poiret-one';
import '@fontsource/josefin-sans/500.css';
import '@fontsource/josefin-sans/600.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/metamorphous';
import '@fontsource/marcellus';
import '@fontsource/syne/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/500.css';
import '@fontsource/lexend/600.css';
import '@fontsource/lexend/700.css';
import '@fontsource/bangers';
import '@fontsource/comic-neue/400.css';
import '@fontsource/comic-neue/700.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/700.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import '@fontsource/rubik/800.css';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import './looks/pixel.css';
import './looks/blueprint.css';
import './looks/paper.css';
import './looks/rustic.css';
import './looks/woodblock.css';
import './looks/clay.css';
import './looks/glass.css';
import './looks/noir.css';
import './looks/deco.css';
import './looks/ruins.css';
import './looks/abyss.css';
import './looks/clinic.css';
import './looks/comic.css';
import './looks/cabin.css';
import './looks/crew.css';
import './looks/market.css';
import '@fontsource/grandstander/600.css';
import '@fontsource/grandstander/700.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import './looks/startile.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './looks/orbit.css';
import '@fontsource/national-park/500.css';
import '@fontsource/national-park/600.css';
import '@fontsource/national-park/700.css';
import '@fontsource/national-park/800.css';
import './looks/forest.css';
import '@fontsource/chango/400.css';
import '@fontsource/baloo-2/400.css';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import './looks/sweater.css';
import '@fontsource/young-serif/400.css';
import '@fontsource/karla/500.css';
import '@fontsource/karla/600.css';
import '@fontsource/karla/700.css';
import '@fontsource/caveat/700.css';
import './looks/fieldguide.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import './looks/gaslight.css';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/chakra-petch/700-italic.css';
import '@fontsource/tilt-neon/400.css';
import '@fontsource/graduate/400.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/rubik-glitch/400.css';
import './looks/neon.css';
import './looks/rookie.css';
import '@fontsource/yellowtail/400.css';
import '@fontsource/cabin/500.css';
import '@fontsource/cabin/600.css';
import '@fontsource/cabin/700.css';
import './looks/postcard.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/libre-baskerville/400.css';
import '@fontsource/libre-baskerville/400-italic.css';
import '@fontsource/libre-baskerville/700.css';
import './looks/worldfinal.css';
import '@fontsource/permanent-marker/400.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/stardos-stencil/400.css';
import '@fontsource/stardos-stencil/700.css';
import '@fontsource/zilla-slab/500.css';
import '@fontsource/zilla-slab/600.css';
import '@fontsource/zilla-slab/700.css';
import '@fontsource/bitter/700.css';
import '@fontsource/bitter/800.css';
import '@fontsource/overpass/500.css';
import '@fontsource/overpass/600.css';
import '@fontsource/overpass/700.css';
import '@fontsource/overpass/800.css';
import './looks/homeroom.css';
import './looks/returns.css';
import './looks/survey.css';
import { buildScene } from './scene.js';
import { loadMap, fetchMap } from './maps/client.js';
import { MAPS, MAP_IDS, SEASONS, SEASON_SIZE, seasonOf, sanitizeMap } from './maps/index.js';
import { modelForPlayer } from './character-models.js';
import { LookControls, settings } from './controls.js';
import { hostRoom, joinRoom, nextCode, prepareRoom, codeText, normalizeCode } from './net.js';
import { codeFromLink, fitsCrew, oneOf, readingTime } from './convenience.js';
import { emit, on } from './events.js';
import { MAX_PLAYERS } from './rooms.js';
import { characterById, playerColor, plainColor } from './characters.js';
import { STAND_EYE } from './movement.js';
import { preferredCharacter, preferredAccessory } from './character-picker.js';
import { EMOTES, emoteById, emoteByKey } from './emotes-data.js';
import { createEmoteBubble } from './emote-bubble.js';
import './game-audio.js';
import { audio } from './audio.js';
import { isCrouching, teleport, shift, launch, velocity, grounded, poseOther } from './movement-browser.js';
import { view, createThirdPerson } from './third-person.js';
import { createHeldViews } from './held-view.js';
import { createFlashlights } from './flashlights.js';
import './voice.js';
import { setupOnline } from './online-ui.js';
import { watchHud } from './hud-layout.js';
import { fitPanel } from './panel-fit.js';
import { createDrafts } from './shared-drafts.js';
import { createIntro } from './intro.js';
import { createHostClock, createMapTime, askAfter } from './host-clock.js';

watchHud();

const $ = (id) => document.getElementById(id);
fitPanel(document.querySelector('.map-panel'), $('panel-body'));
fitPanel(document.querySelector('.end-panel'), $('end-body'));
const world = buildScene($('game'));
// Mouths move while someone talks on voice chat
on('voice-speaking', ({ id, speaking }) => others.get(id)?.model.setSpeaking(speaking));
const { renderer, scene, camera } = world;
const DEBUG = new URLSearchParams(location.search).get('debug') === '1';

// ---------- State ----------
let mode = 'lobby'; // lobby | waiting | clip | ready | play | pause | keypad | chat | panel | end | new-map
let session = null;
let roomState = null;
const others = new Map(); // id -> { model, mesh (= model.group, origin at the feet), target: Vector3, yaw }
const pending = new Map(); // reqId -> resolve
let reqSeq = 0;
const keys = new Set();
let map = null; // the map being shown (maps/client.js describes what it offers)
let flashlights = null, flashlightOn = false; // the dark maps' flashlights (flashlights.js) and whether yours is on
const hostClock = createHostClock(), mapTime = createMapTime(); // the host's clock, and what the maps' own movement runs on (host-clock.js)
let inbox = null; // messages that arrive while a map is still loading

const IN_GAME = ['play', 'chat', 'keypad'];
const INTROS = !DEBUG || new URLSearchParams(location.search).has('intro');
const intro = createIntro(camera, renderer);
if (DEBUG) (window.__game ??= {}).intro = intro;
// Where closing the chat leaves you: playing, or still before the game
const home = () => ({ waiting: 'waiting', clip: 'clip' })[roomState?.intro?.phase] ?? 'play';
const controls = new LookControls(camera, renderer.domElement, {
  onLock: () => { if ((mode === 'pause' || mode === 'ready') && home() === 'play') setMode('play'); },
  // Esc, alt-tab, or anything else that frees the mouse opens the pause menu
  onUnlock: () => { if (IN_GAME.includes(mode)) openPause(); },
});

function setMode(next) {
  const prev = mode;
  mode = next;
  controls.enabled = next === 'play';
  document.body.classList.toggle('playing', next === 'play');
  document.body.classList.toggle('panel-open', next === 'panel' || next === 'keypad');
  document.body.classList.toggle('card-open', ['end', 'pause', 'new-map'].includes(next));
  $('pause').hidden = next !== 'pause';
  $('keypad').hidden = next !== 'keypad';
  $('panel').hidden = next !== 'panel';
  $('end-card').hidden = next !== 'end';
  $('new-map').hidden = next !== 'new-map';
  $('waiting').hidden = !(next === 'waiting' || (next === 'chat' && home() === 'waiting'));
  document.body.classList.toggle('waiting', home() === 'waiting' && ['waiting', 'chat', 'pause', 'new-map'].includes(next)); // (nothing of the game shows yet)
  if (next !== 'ready') $('click-start').hidden = true;
  if (prev === 'panel' && next !== 'panel') { const close = panelClose; panelClose = panelLook = panelTried = null; emptyHands(); close?.(); }
  $('chat').classList.toggle('open', next === 'chat');
  $('chat-input').hidden = next !== 'chat';
  if (next === 'chat') $('chat-input').focus();
  else $('chat-input').blur();
  if (next !== 'play') keys.clear();
  if (next !== prev) emit('mode', { mode: next, prev });
}

// First click or key press: browsers only allow audio to start after one
const firstGesture = () => {
  removeEventListener('pointerdown', firstGesture, true);
  removeEventListener('keydown', firstGesture, true);
  emit('gesture');
};
addEventListener('pointerdown', firstGesture, true);
addEventListener('keydown', firstGesture, true);
addEventListener('blur', () => { keys.clear(); letGo(); });

// ---------- Lobby ----------
const nameInput = $('name');
nameInput.value = localStorage.getItem('player.name') || '';
const invitedCode = normalizeCode(new URLSearchParams(location.search).get('room'));
// ?map=<id> picks the map (handy for links and tests); otherwise the last one chosen
let lobbyMap = sanitizeMap(new URLSearchParams(location.search).get('map') || localStorage.getItem('room.map'));
// Hard mode (chosen with the map, for the room you create): nothing points out what you can use
let hardMode = localStorage.getItem('room.hard') === '1';
showLobby(invitedCode);

// The map list: clicking a map (or the arrow keys) chooses it for the next room and shows it.
// Hovering only highlights the row (and fetches the map's picture and fonts ahead), so
// sweeping the mouse down the list costs nothing.
const LOOK_NAMES = { lofi: 'Lo-fi sunset', pixel: 'Pixel', blueprint: 'Blueprint', paper: 'Paper', rustic: 'Rustic', woodblock: 'Woodblock', clay: 'Clay', glass: 'Nouveau glass', noir: 'Film noir', deco: 'Art Deco gilt', ruins: 'Sunlit ruins', abyss: 'Abyssal glow', clinic: 'Atomic clinic', comic: 'Comic pop', cabin: 'Jet cabin', crew: 'Sky crew', market: 'Supermarket', startile: 'Starry tilework', orbit: 'Quiet orbit', forest: 'Old growth', sweater: 'Ugly sweater', fieldguide: 'Field guide', gaslight: 'Gaslight', neon: 'Neon rain', rookie: 'Rookie card', postcard: 'Linen postcard', worldfinal: 'World final', homeroom: 'Homeroom', returns: 'Return to sender', survey: 'Survey sheet' };
const playersText = (info) => (info.minPlayers === info.maxPlayers ? `exactly ${info.minPlayers} players` : info.minPlayers > 1 ? `${info.minPlayers}–${info.maxPlayers} players` : `1–${info.maxPlayers} players`);
function mapRow(id) {
  const { info } = MAPS[id];
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'map-row';
  row.tabIndex = -1;
  row.dataset.id = id;
  row.setAttribute('role', 'option');
  const name = document.createElement('span'); name.className = 'map-row-name'; name.textContent = info.title;
  const meta = document.createElement('span'); meta.className = 'map-row-meta';
  const look = document.createElement('span'); look.className = 'map-row-look'; look.textContent = LOOK_NAMES[info.look] ?? info.look;
  row.append(name, look, meta);
  return row;
}
// The Practice Room tops every list, then the newest map first (the maps' own order is the order they were made in)
const LISTED = ['practice', ...MAP_IDS.filter((id) => id !== 'practice').reverse()];
// Under the Practice Room the maps are in seasons, the newest at the top. A season folds away under its name, and the page
// remembers which ones you left open (at first: the newest)
let openSeasons = new Set([SEASONS.length - 1]);
try { const kept = JSON.parse(localStorage.getItem('room.seasons')); if (Array.isArray(kept)) openSeasons = new Set(kept.filter((n) => SEASONS[n])); } catch {}
function mapSeasons(row) {
  return SEASONS.map((ids, n) => {
    const season = document.createElement('div'); season.className = 'map-season'; season.dataset.season = n; season.setAttribute('role', 'group'); season.setAttribute('aria-label', `Season ${n + 1}`);
    const head = document.createElement('button'); head.type = 'button'; head.className = 'season-head';
    const name = document.createElement('span'); name.className = 'maps-card-title season-name'; name.textContent = `Season ${n + 1}`;
    const count = document.createElement('span'); count.className = 'season-count';
    head.append(name, count); head.addEventListener('click', () => { openSeason(n, !openSeasons.has(n)); if (openSeasons.has(n)) season.scrollIntoView({ block: 'nearest' }); });
    const rows = document.createElement('div'); rows.className = 'season-rows'; rows.append(...[...ids].reverse().map(row));
    season.append(head, rows); return season;
  }).reverse();
}
function openSeason(n, open = true) {
  if (n < 0 || openSeasons.has(n) === open) return;
  if (open) openSeasons.add(n); else openSeasons.delete(n);
  try { localStorage.setItem('room.seasons', JSON.stringify([...openSeasons])); } catch {}
  syncSeasons(); if (open) fitRowNames();
}
// Folds and unfolds, and says how many maps each season has for you: a season with none of them isn't shown
function syncSeasons() {
  for (const season of document.querySelectorAll('.map-season')) {
    const n = Number(season.dataset.season), open = openSeasons.has(n), rows = [...season.querySelectorAll('.map-row')], here = rows.filter((r) => !r.hidden && !r.classList.contains('wrong-crew')).length;
    season.hidden = !here; season.querySelector('.season-rows').hidden = !open; season.querySelector('.season-head').setAttribute('aria-expanded', String(open));
    season.querySelector('.season-count').textContent = here < rows.length ? `${here} of ${rows.length}` : rows.length < SEASON_SIZE ? `${rows.length} so far` : `${rows.length} maps`;
  }
}
$('map-list').append(mapRow('practice'), ...mapSeasons(mapRow));
let online = { showBest() {}, listed: () => LISTED }; // best times and accounts, once the page is set up
const mapRows = () => [...$('map-list').querySelectorAll('.map-row')];
// How many of you there are (0: any number): the list only shows maps for that many players
let crew = Math.min(10, Math.max(0, Math.floor(Number(localStorage.getItem('room.crew'))) || 0));
$('crew').append(...Array.from({ length: 11 }, (_, n) => new Option(n === 0 ? 'Any group' : n === 1 ? 'Just me' : `${n} players`, n)));
const mapsToPick = () => online.listed().filter((id) => fitsCrew(MAPS[id].info, crew));
function filterCrew() {
  $('crew').value = String(crew);
  for (const row of mapRows()) row.classList.toggle('wrong-crew', !fitsCrew(MAPS[row.dataset.id].info, crew));
  syncSeasons();
}
$('crew').addEventListener('change', (e) => {
  crew = Number(e.target.value);
  try { localStorage.setItem('room.crew', String(crew)); } catch {}
  filterCrew();
  const list = mapsToPick();
  if (list.length && !list.includes(lobbyMap)) chooseMap(list.find((id) => id !== 'practice') ?? list[0]);
  $('map-list').querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
});
$('surprise').addEventListener('click', () => {
  const list = mapsToPick().filter((id) => id !== 'practice' && id !== lobbyMap);
  if (list.length) chooseMap(list[Math.floor(Math.random() * list.length)], { scroll: true });
});
// A long map name in a wide font shrinks to fit its row (each look sets its own size; this only
// steps it down, to no less than 70%). Run again when the look or its fonts change.
let fitQueued = false;
function fitRowNames() {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    for (const name of document.querySelectorAll('.map-row-name')) {
      name.style.fontSize = '';
      if (!name.clientWidth) continue;
      const full = parseFloat(getComputedStyle(name).fontSize);
      for (let size = full; name.scrollWidth > name.clientWidth && size > full * 0.7; ) { size -= 0.5; name.style.fontSize = `${size}px`; }
    }
  });
}
document.fonts?.addEventListener?.('loadingdone', fitRowNames);
addEventListener('resize', fitRowNames);
openSeason(seasonOf(lobbyMap)); // the map you picked last is always in sight
filterCrew();
// Hard mode adds a point of difficulty (to 10 at most)
const difficultyOf = (info) => (hardMode ? Math.min(10, info.difficulty + 1) : info.difficulty);
function showLobbyMap(id = lobbyMap) {
  const { info } = MAPS[id];
  $('map-title').textContent = info.title;
  $('map-meta').textContent = `${playersText(info)} · difficulty ${difficultyOf(info)}/10${hardMode ? ' (hard)' : ''}${info.minutes ? ` · ~${info.minutes} min` : ''}`;
  $('hard-mode').checked = hardMode;
  for (const row of mapRows()) row.querySelector('.map-row-meta').textContent = `${playersText(MAPS[row.dataset.id].info)} · ${difficultyOf(MAPS[row.dataset.id].info)}/10`;
  $('map-blurb').textContent = info.blurb ?? '';
  online.showBest('map-best', id);
  for (const row of mapRows()) {
    row.setAttribute('aria-selected', String(row.dataset.id === lobbyMap));
    row.classList.toggle('shown', row.dataset.id === id);
  }
  if (session) return;
  // The page takes the map's look at once; the map itself is only built when a game starts
  document.body.dataset.look = info.look ?? 'lofi';
  fitRowNames();
  showBackdrop(id);
}
$('hard-mode').addEventListener('change', (e) => {
  hardMode = e.target.checked;
  try { localStorage.setItem('room.hard', hardMode ? '1' : '0'); } catch {}
  showLobbyMap();
});
function chooseMap(id, { scroll = false } = {}) {
  lobbyMap = id;
  try { localStorage.setItem('room.map', lobbyMap); } catch {}
  openSeason(seasonOf(id));
  showLobbyMap();
  if (scroll) $('map-list').querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
}
$('map-list').addEventListener('pointerover', (e) => {
  const id = e.target.closest?.('.map-row')?.dataset.id;
  if (id) prefetchMap(id);
});
$('map-list').addEventListener('click', (e) => {
  const row = e.target.closest?.('.map-row');
  if (row && row.dataset.id !== lobbyMap) chooseMap(row.dataset.id);
});
$('map-list').addEventListener('keydown', (e) => {
  const list = mapsToPick(), at = list.indexOf(lobbyMap);
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  if (list.length) chooseMap(list[Math.max(0, Math.min(list.length - 1, to))], { scroll: true });
});

// The lobby's backdrop: a picture of each map's opening view (client/public/lobby/<id>.webp,
// made with scripts/lobby-pictures.cjs), faded in over the last one. Building a map's 3D world
// takes a second or more, so the lobby shows pictures and leaves the building to the game.
const pictures = new Map(); // id -> promise of a decoded <img> (null if there's no picture)
function picture(id) {
  if (!pictures.has(id)) {
    const img = new Image();
    img.alt = '';
    img.src = `./lobby/${id}.webp`;
    pictures.set(id, img.decode().then(() => img, () => null));
  }
  return pictures.get(id);
}
let backdropFor = null;
function showBackdrop(id) {
  backdropFor = id;
  $('lobby-backdrop').hidden = false;
  picture(id).then((img) => {
    if (backdropFor !== id) return;
    const box = $('lobby-backdrop');
    if (box.lastElementChild?.dataset.map === id) return;
    const layer = img ? img.cloneNode() : document.createElement('div'); // no picture: the look's plain backdrop
    layer.dataset.map = id;
    layer.className = 'backdrop-layer';
    layer.addEventListener('animationend', () => { while (box.firstElementChild !== layer) box.firstElementChild.remove(); }, { once: true });
    box.append(layer);
  });
}
// The fonts each look uses (only their Latin letters are fetched ahead)
const LOOK_FONTS = {
  lofi: ['Righteous', 'Quicksand'], pixel: ['Press Start 2P', 'VT323'], blueprint: ['Architects Daughter', 'IBM Plex Mono'],
  paper: ['Fraunces', 'Patrick Hand'], rustic: ['Cinzel', 'Alegreya'], woodblock: ['Shippori Mincho'],
  clay: ['Fredoka'], glass: ['Federant', 'EB Garamond'], noir: ['Special Elite', 'Oswald'], deco: ['Limelight', 'Poiret One', 'Josefin Sans'], ruins: ['Metamorphous', 'Marcellus'], abyss: ['Syne', 'Nunito'], clinic: ['Righteous', 'Lexend', 'Oswald'], comic: ['Bangers', 'Comic Neue'], cabin: ['Barlow Condensed'], crew: ['Outfit'], market: ['Rubik', 'Courier Prime'], startile: ['Grandstander', 'Figtree'], orbit: ['Space Grotesk', 'Space Mono'], forest: ['National Park'], sweater: ['Chango', 'Baloo 2'], fieldguide: ['Young Serif', 'Karla', 'Caveat'], gaslight: ['Fell Quotes', 'IM Fell English', 'IM Fell English SC'], neon: ['Chakra Petch', 'Tilt Neon', 'Rubik Glitch'], rookie: ['Graduate', 'Archivo'], postcard: ['Yellowtail', 'Cabin', 'IM Fell English SC', 'Righteous', 'Outfit'], worldfinal: ['DM Serif Display', 'Libre Baskerville'], homeroom: ['Permanent Marker', 'Atkinson Hyperlegible'], returns: ['Stardos Stencil', 'Zilla Slab'], survey: ['Bitter', 'Overpass'],
};
const fetchedLooks = new Set();
function prefetchMap(id) {
  picture(id);
  const look = MAPS[id].info.look ?? 'lofi';
  if (fetchedLooks.has(look)) return;
  fetchedLooks.add(look);
  for (const family of LOOK_FONTS[look] ?? []) for (const face of latinFaces().get(family) ?? []) if (face.status === 'unloaded') face.load().catch(() => {});
}
// Every font family's faces with the Latin letters. There are a great many faces, so they're gone
// through once, and again only when there are more of them.
const latin = { faces: new Map(), of: -1 };
function latinFaces() {
  if (latin.of === document.fonts.size) return latin.faces;
  latin.of = document.fonts.size;
  latin.faces.clear();
  for (const face of document.fonts) {
    if (!/U\+0+-0*FF\b/i.test(face.unicodeRange) && face.unicodeRange !== 'U+0-10FFFF') continue;
    const family = face.family.replace(/["']/g, '');
    if (!latin.faces.has(family)) latin.faces.set(family, []);
    latin.faces.get(family).push(face);
  }
  return latin.faces;
}
// Once the lobby is up, everything else is fetched quietly in the background, one map at a time (not
// during a game)
{
  const rest = [...MAP_IDS];
  const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 200));
  const next = () => {
    if (mode !== 'lobby') return void setTimeout(next, 3000);
    const id = rest.shift();
    if (id) { prefetchMap(id); picture(id).then(() => idle(next)); }
  };
  setTimeout(() => idle(next), 1500);
}
// ?debug=1: __game.showMap(id) builds the map behind the lobby, as the lobby pictures are taken
if (DEBUG) (window.__game ??= {}).showMap = (id) => { $('lobby-backdrop').hidden = true; return useMap(sanitizeMap(id), { lobby: true }); };

// Loads a map (if it isn't already showing) and puts it in the scene. A fresh copy each
// game, so nothing from the last one lingers.
let loading = null;
async function useMap(id, { lobby = false, fresh = false } = {}) {
  if (map && map.id === id && !fresh) return map;
  const want = (loading = id + (fresh ? ':fresh' : ''));
  const next = await loadMap(id, mapContext);
  if (loading !== want) { next.dispose?.(); return map; } // another map was picked meanwhile
  giveBacks(next.root); // posters, signs and notes show a back instead of vanishing from behind
  world.mount(next);
  map = next;
  // Dark maps hand out flashlights (flashlights.js): yours starts on
  flashlights?.dispose();
  flashlights = map.flashlights ? createFlashlights(map.root, map.flashlights) : null;
  flashlightOn = Boolean(flashlights);
  // The map's look themes the whole page and the other players' models
  document.body.dataset.look = map.look;
  for (const p of roomState?.players ?? []) { const o = others.get(p.id); if (o && o.look !== lookKey(p)) swapModel(o, p); }
  if (DEBUG) (window.__game ??= {}).map = map;
  $('help').innerHTML = `${map.help ?? DEFAULT_HELP} · G emotes`;
  if (lobby && map.lobbyView) {
    camera.position.fromArray(map.lobbyView.position);
    camera.lookAt(...map.lobbyView.lookAt);
    // the look controls set the camera's angles every frame: start them from this view
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    controls.yaw = e.y; controls.pitch = e.x;
  }
  emit('map-changed', { map });
  return map;
}
const DEFAULT_HELP = $('help').innerHTML;
// Back in the lobby: the map is taken down (the lobby shows its picture)
function dropMap() {
  loading = null;
  world.mount(null);
  map = null;
  flashlights?.dispose();
  flashlights = null;
  flashlightOn = false;
  if (DEBUG) window.__game.map = null;
  emit('map-changed', { map: null });
}

function showLobby(code, status = '', isError = false) {
  $('lobby').hidden = false;
  $('hud').hidden = true;
  $('toast').textContent = '';
  const invited = Boolean(code) && !status;
  $('join-invite').hidden = !invited;
  $('join-normal').hidden = invited;
  $('map-picker').hidden = invited; // a guest plays whatever the host chose
  $('invite-code').textContent = codeText(code || '');
  $('code').value = code || '';
  setStatus(status, isError);
  prepareRoom(invited ? code : '');
  (nameInput.value ? (invited ? $('join-invited') : $('create')) : nameInput).focus();
}

function setStatus(text, isError = false) {
  const el = $('lobby-status');
  el.textContent = text;
  el.classList.toggle('error', isError);
}

function playerName() {
  const name = nameInput.value.trim() || 'Player';
  localStorage.setItem('player.name', name);
  return name;
}

// A guest asks the host what time it is, a few times to begin with and then now and again (host-clock.js)
function askTheTime(mine, n = 0) {
  setTimeout(() => {
    if (session !== mine) return;
    mine.send({ t: 'clock', at: Date.now() });
    askTheTime(mine, n + 1);
  }, askAfter(n));
}

let busy = false;
async function start(kind, code) {
  if (busy) return;
  busy = true;
  document.querySelectorAll('#lobby button').forEach((b) => (b.disabled = true));
  try {
    if (kind === 'host') {
      for (let attempt = 0; ; attempt++) {
        code = nextCode();
        setStatus('Creating room…');
        try {
          session = await hostRoom(code, { map: lobbyMap, debug: DEBUG, hard: hardMode, intro: INTROS });
          break;
        } catch (err) {
          if (err.type !== 'unavailable-id' || attempt >= 3) throw err;
        }
      }
    } else {
      code = normalizeCode(code);
      if (!code) throw new Error('no-code');
      setStatus(`Connecting to room ${codeText(code)}…`);
      session = await joinRoom(code);
    }
    inbox = null;
    hostClock.reset();
    // (the host's clock is read as a message comes in: it may have to wait for the map to load)
    session.onMessage((msg) => {
      if (msg.t === 'clock') return hostClock.answer(msg.at, msg.now);
      hostClock.hear(msg.state?.now);
      onMessage(msg);
    });
    if (!session.isHost) askTheTime(session);
    session.send({ t: 'join', name: playerName(), character: preferredCharacter(), accessory: preferredAccessory() });
  } catch (err) {
    session = null;
    showLobby(code, errorText(err, code), true);
  } finally {
    busy = false;
    document.querySelectorAll('#lobby button').forEach((b) => (b.disabled = false));
  }
}

function errorText(err, code) {
  switch (err.message === 'no-room' || err.message === 'timeout' || err.message === 'no-code' ? err.message : err.type) {
    case 'no-code': return 'Type a room code first.';
    case 'no-room': return `There's no room ${codeText(code)} right now. Check the code, or ask your friend to create a new one.`;
    case 'timeout': return `Couldn't connect to room ${codeText(code)}. The host may have left, or a network is blocking the connection.`;
    case 'browser-incompatible': return "This browser can't do peer-to-peer connections. Try Chrome, Edge or Firefox.";
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed': return "Couldn't reach the matchmaking server. Check your internet connection and try again.";
    default: return `Something went wrong: ${err.message || err.type || err}`;
  }
}

$('create').addEventListener('click', () => start('host'));
$('join').addEventListener('click', () => start('join', $('code').value));
$('join-invited').addEventListener('click', () => start('join', invitedCode));
// Pasting a whole invite link works too
$('code').addEventListener('paste', (e) => {
  const code = codeFromLink(e.clipboardData?.getData('text'));
  if (!code) return;
  e.preventDefault();
  e.target.value = code;
});
$('code').addEventListener('input', (e) => { e.target.value = normalizeCode(e.target.value); });

// ---------- Messages from the room ----------
function onMessage(msg) {
  // While the room's map loads, keep everything else for afterward
  if (inbox && msg.t !== 'host-left') return void inbox.push(msg);
  switch (msg.t) {
    case 'welcome': return enterGame(msg);
    case 'new-game': return restartGame(msg);
    case 'new-game-refused': return toast(msg.reason === 'too-many-players' ? 'There are too many of you for that map' : "Couldn't start that map", 4000);
    case 'rejected':
      session.close();
      session = null;
      return showLobby('', msg.reason === 'room-full' ? `That room is full (${msg.max ?? MAX_PLAYERS} players max). If somebody just lost their connection, try again in a few seconds.` : msg.reason, true);
    case 'joined':
      addOther(msg.player);
      emit('player-joined', { player: msg.player });
      return toast(`${msg.player.name} joined`);
    case 'moved': return placeOther(msg.player);
    case 'left': {
      const name = roomState?.players.find((p) => p.id === msg.id)?.name;
      removeOther(msg.id);
      emit('player-left', { id: msg.id });
      if (name) toast(`${name} left`);
      return;
    }
    case 'state': return applyState(msg.state);
    case 'draft': return drafts.receive(msg, session?.selfId);
    case 'show': {
      const { name, data } = msg;
      if (name !== 'sound') return map?.show?.(String(name), data ?? {});
      if (Array.isArray(data?.position)) audio.play(String(data.name), { position: data.position, volume: Math.min(1, data.volume) || 0, rate: data.rate, delay: data.delay });
      return;
    }
    case 'chat':
      emit('chat', msg);
      return addChat(msg);
    case 'emote': return showEmote(msg);
    case 'result':
      pending.get(msg.reqId)?.(msg.result);
      pending.delete(msg.reqId);
      return;
    case 'character-result':
      emit('character-result', msg);
      if (!msg.ok) toast(msg.reason === 'character-taken' ? `${characterById(msg.character)?.name ?? 'That character'} is already taken` : "Couldn't switch character");
      return;
    case 'acted':
      map?.event?.(msg);
      return emit('acted', msg);
    case 'host-left': return leaveGame('The host left, so the room closed. Create a new room to keep playing.');
    default: return emit('net:' + msg.t, msg); // feature modules (e.g. voice) handle their own messages
  }
}

async function enterGame({ you, state, characterFallback, drafts: waitingDrafts }) {
  recent.length = 0;
  inbox = [];
  setStatus('Loading the room…');
  const current = session;
  try {
    await useMap(state.map, { fresh: true });
  } catch (err) {
    // A page opened before the latest update asks for map files that are gone: only a refresh helps
    console.error(err);
    if (session !== current) return;
    inbox = null;
    session.close();
    session = null;
    dropMap();
    return showLobby('', "The room couldn't load. The game may have just been updated: refresh this page, then try again.", true);
  }
  if (session !== current) return; // left while loading
  const waiting = inbox;
  inbox = null;
  setStatus('');
  document.body.classList.toggle('is-host', session.isHost);
  $('lobby').hidden = true;
  $('lobby-backdrop').hidden = true;
  $('hud').hidden = false;
  labelRoom(state);
  $('pause-code').textContent = codeText(session.code);
  history.replaceState(null, '', `?room=${session.code}`);
  camera.position.fromArray(you.position);
  controls.yaw = you.rotationY ?? 0;
  controls.pitch = 0;
  drafts.load(waitingDrafts);
  hands.clear();
  endShown = Boolean(state.escapedAt); // joining after the escape: no card
  state.players.forEach(addOther);
  setMode('ready');
  applyState(state);
  const waits = home() !== 'play';
  // The Join/Create click usually still counts as permission to capture the mouse;
  // if the browser says no, the pause menu offers a button to start.
  if (!waits) {
    controls.lock().then((ok) => { if (!ok && mode === 'ready') openPause(true); });
    if (state.intro && !state.escapedAt) watchIntro(); // joined later: the clip is yours alone, the others are playing
  }
  const fallback = characterFallback?.reason === 'taken'
    ? ` · ${characterById(characterFallback.requested).name} was taken, you're ${characterById(you.character).name}`
    : '';
  if (!waits || fallback) toast((waits ? 'You are in' : session.isHost ? 'Room created · press Esc to copy the invite link' : `Joined room ${codeText(session.code)}`) + fallback, fallback ? 5000 : 4000);
  emit('game-enter', { session, you, state, world, camera, others, map });
  for (const msg of waiting) onMessage(msg);
}

const labelRoom = (state) => { $('room-label').textContent = `Room ${codeText(session.code)}${state.hard ? ' · Hard' : ''}`; };

// The host started the level over, or took the room to another map. Everyone stays connected
// (voice too): the new game is built, and you're put at its start.
async function restartGame({ state }) {
  recent.length = 0;
  inbox = [];
  const current = session;
  const same = state.map === roomState?.map;
  pending.clear(); // answers to the old game's questions won't come
  setMode('ready'); // (closes whatever was open; a captured mouse stays captured)
  toast(same ? 'Starting over…' : `Next up: ${MAPS[state.map]?.info.title}…`, 0);
  try {
    await useMap(state.map, { fresh: true });
  } catch (err) {
    console.error(err);
    if (session !== current) return;
    const { code } = session;
    toast('', 1);
    return leaveGame(`The next map couldn't load. The game may have just been updated: refresh this page, then join room ${code} again.`);
  }
  if (session !== current) return; // left while loading
  const waiting = inbox;
  inbox = null;
  drafts.load();
  hands.clear();
  const you = state.players.find((p) => p.id === session.selfId);
  if (you) { camera.position.fromArray(you.position); controls.yaw = you.rotationY ?? 0; }
  controls.pitch = 0;
  controls.update();
  dropSelf();
  roomState = null;
  endShown = false;
  $('map-status').textContent = $('holding').textContent = holdingShown = '';
  labelRoom(state);
  for (const p of state.players) { addOther(p); placeOther(p, true); }
  emit('game-restart', { you, state, map });
  applyState(state);
  if (home() !== 'play') toast('', 1);
  else toast(same ? 'The level starts over. Good luck!' : `${MAPS[state.map].info.title}. Good luck!`, 4000);
  if (home() !== 'play') controls.unlock();
  else if (controls.locked) setMode('play');
  else controls.lock().then((ok) => { if (!ok && mode === 'ready') openPause(true); });
  for (const msg of waiting) onMessage(msg);
}

function leaveGame(status) {
  emit('game-leave');
  intro.stop();
  intro.wait(null);
  setMode('lobby');
  controls.unlock();
  session?.close();
  session = null;
  for (const id of [...others.keys()]) removeOther(id);
  roomState = null;
  inbox = null;
  setMode('lobby');
  history.replaceState(null, '', location.pathname);
  showLobby('', status, Boolean(status));
  $('map-status').textContent = $('holding').textContent = holdingShown = '';
  dropMap();
  showLobbyMap();
}

// ---------- Other players ----------
function addOther(p) {
  if (p.id === session?.selfId || others.has(p.id)) return;
  const model = modelForPlayer(p, map?.look);
  scene.add(model.group);
  others.set(p.id, { model, mesh: model.group, look: lookKey(p), target: new THREE.Vector3(), yaw: 0 });
  placeOther(p, true);
}

const lookKey = (p) => `${map?.look}:${p.character}:${p.accessory ?? 'none'}`;

// Characters and accessories can change mid-game: swap in the new model where the old one stood
function swapModel(o, p) {
  const model = modelForPlayer(p, map?.look);
  o.look = lookKey(p);
  model.group.position.copy(o.mesh.position);
  model.group.rotation.y = o.yaw;
  model.setSpeaking(o.model.speaking);
  dropBubble(o);
  scene.remove(o.mesh);
  o.model.dispose();
  scene.add(model.group);
  o.model = model;
  o.mesh = model.group;
}

function placeOther(p, snap = false) {
  const o = others.get(p.id);
  if (!o) return;
  o.target.set(p.position[0], p.position[1] - STAND_EYE, p.position[2]); // feet
  o.yaw = p.rotationY;
  o.pitch = p.pitch ?? 0;
  o.flashlight = p.flashlight === true;
  // movement-browser.js poses the mesh from these (crouched players are shorter)
  o.eyeY = p.position[1];
  o.crouching = p.crouching === true;
  if (snap) o.mesh.position.copy(o.target);
}

// ---------- Emotes (emotes-data.js): 1-8 act one out, G shows the bar ----------
let lastEmoteSent = 0;
function sendEmote(id) {
  const now = performance.now();
  if (!session || now - lastEmoteSent < 650) return; // the host drops faster ones anyway
  lastEmoteSent = now;
  session.send({ t: 'emote', emote: id });
  $('emote-bar').hidden = true;
}
// Someone emoted (the host relays it to everyone, the sender included)
function showEmote(msg) {
  const emote = emoteById(msg.emote);
  if (!emote) return;
  emit('emote', { id: msg.id, emote: emote.id });
  // In first person you can't see yourself
  if (msg.id === session?.selfId && !myself) return toast(`${emote.icon} ${emote.name}`, 1800);
  const o = msg.id === session?.selfId ? myself : others.get(msg.id);
  if (!o) return;
  o.model.emote(emote.id);
  dropBubble(o);
  o.bubble = createEmoteBubble(emote, map?.look);
  o.mesh.add(o.bubble.sprite);
}
function dropBubble(o) {
  if (!o.bubble) return;
  o.bubble.sprite.removeFromParent();
  o.bubble.dispose();
  o.bubble = null;
}
function toggleEmoteBar() {
  const bar = $('emote-bar');
  if (!bar.childElementCount) {
    for (const em of EMOTES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.emote = em.id;
      b.innerHTML = `<span class="emote-icon"></span><span class="emote-name"></span><kbd></kbd>`;
      b.querySelector('.emote-icon').textContent = em.icon;
      b.querySelector('.emote-name').textContent = em.name;
      b.querySelector('kbd').textContent = em.key;
      b.addEventListener('click', () => sendEmote(em.id));
      bar.append(b);
    }
  }
  bar.hidden = !bar.hidden;
}
on('mode', ({ mode: m }) => { if (m !== 'play') $('emote-bar').hidden = true; });

function removeOther(id) {
  const o = others.get(id);
  if (!o) return;
  dropBubble(o);
  scene.remove(o.mesh);
  o.model.dispose();
  others.delete(id);
}

function applyState(state) {
  const prev = roomState;
  roomState = state;
  try { map?.apply(state, prev); } catch (err) { console.error('map.apply failed', err); } // a map bug must not freeze the game
  panelLook?.();
  emit('state', { state, prev });
  syncIntro(state, prev);

  // Characters and accessories can change mid-game: swap the other players' models to match
  for (const p of state.players) {
    const o = others.get(p.id);
    if (o && o.look !== lookKey(p)) swapModel(o, p);
  }

  const hostId = session.hostId;
  $('players').innerHTML = state.players
    .map((p) => {
      const tags = [p.id === session.selfId && 'you', p.id === hostId && 'host'].filter(Boolean);
      const extra = map?.playerTag?.(p) ?? '';
      // data-player-id lets voice chat highlight whoever is speaking
      return `<div data-player-id="${escapeHtml(p.id)}"><span style="color:${playerColor(p)}">●</span> <span class="who">${escapeHtml(p.name)}</span>${tags.length ? ` <small>(${tags.join(', ')})</small>` : ''}<span class="where">${escapeHtml(extra)}</span></div>`;
    })
    .join('');

  // The escape: maps with an end card show it once, to everyone
  if (state.escapedAt && !endShown && map?.ending) {
    endShown = true;
    const card = map.ending(state);
    $('end-title').textContent = card.title;
    $('end-body').innerHTML = card.lines.map((l) => `<div class="${l.stat ? 'stat' : ''}">${escapeHtml(l.text ?? l)}</div>`).join('');
    const { game } = state;
    let wait = 14; // half seconds the card waits, at most, for the last message to be read
    const show = () => {
      if (roomState?.game !== game || inbox) return; // a new game has begun since
      if (mode === 'chat' || mode === 'clip' || ($('toast').textContent && wait-- > 0)) return setTimeout(show, 500); // let them finish typing (or watching, or reading) first
      if (IN_GAME.includes(mode) || ['panel', 'pause', 'ready', 'new-map'].includes(mode)) { setMode('end'); controls.unlock(); }
    };
    setTimeout(show, card.delay ?? 2500);
  }
}
let endShown = false;
const hostNow = () => hostClock.now();

// ---------- The intro (intro.js) ----------
// Maps that have one keep everyone in a waiting room until all are ready, show the clip to everybody
// at once, and only then begin. ?debug=1 rooms go straight in, unless the address also says intro.
// (`intro` and INTROS are set up at the top: setMode asks where home is)
function syncIntro(state, prev) {
  const now = state.intro?.phase ?? 'done', was = prev && prev.game === state.game ? prev.intro?.phase ?? 'done' : null;
  if (now === 'waiting') {
    showWaiting(state);
    if (was !== now) { intro.stop(); intro.wait(map?.intro); setMode('waiting'); }
    return;
  }
  intro.wait(null);
  if (was !== now && (now === 'clip' || (was && was !== 'done'))) takeSeats(state);
  if (now === 'clip') {
    if (was !== now) {
      playClip(() => (hostNow() - state.intro.at) / 1000);
      controls.lock(); // works for whoever pressed Ready just now; the others get a button at the end
    }
    const votes = state.intro.skip.length, mine = state.intro.skip.includes(session.selfId), all = state.players.length;
    intro.skipText(all < 2 ? 'Skip (Space)' : mine ? `Waiting for the others to skip · ${votes}/${all}` : `Skip (Space) · ${votes}/${all}`);
  } else if (was && was !== 'done') {
    intro.stop();
    startPlaying();
  }
}
// The host seats everybody afresh as the clip starts and as it ends
function takeSeats(state) {
  const me = state.players.find((p) => p.id === session.selfId);
  if (me) {
    camera.position.fromArray(me.position);
    teleport([me.position[0], me.position[1] - STAND_EYE, me.position[2]]);
    controls.yaw = me.rotationY ?? 0;
    controls.pitch = 0;
    controls.update();
  }
  for (const p of state.players) placeOther(p, true);
}
let clipAlone = false; // only you are watching: the game is already on
function playClip(seconds, alone = false) {
  clipAlone = alone;
  if (!map?.intro) return;
  setMode('clip');
  intro.play(map.intro, { seconds, player: roomState.players.find((p) => p.id === session.selfId), onEnd: () => { if (alone) startPlaying(); } });
}
function watchIntro() {
  if (!map?.intro) return;
  const start = performance.now();
  intro.skipText('Skip (Space)');
  playClip(() => (performance.now() - start) / 1000, true);
}
function skipIntro() {
  if (mode !== 'clip') return;
  if (!clipAlone) return session.send({ t: 'skip-intro' });
  intro.stop();
  startPlaying();
}
function startPlaying() {
  setMode('ready');
  if (map?.intro?.first && !roomState.escapedAt) sayFirst(map, map.intro.first(roomState.players.find((p) => p.id === session.selfId)));
  if (controls.locked) return setMode('play');
  controls.lock().then((ok) => { if (!ok && mode === 'ready') $('click-start').hidden = false; });
}
// The first thing to do, once whoever says hello on this map has finished (most do, in the first two seconds)
let firstTimer = 0;
function sayFirst(where, text) {
  const until = performance.now() + 45000;
  const say = () => {
    if (map !== where || !roomState || roomState.escapedAt) return;
    if (!$('toast').textContent) toast(text, 9000);
    else if (performance.now() < until) firstTimer = setTimeout(say, 400);
  };
  clearTimeout(firstTimer);
  firstTimer = setTimeout(say, 2200);
}
function showWaiting(state) {
  const { info } = MAPS[state.map], ready = new Set(state.intro.ready), me = ready.has(session.selfId);
  const missing = Math.max(0, info.minPlayers - state.players.length);
  $('waiting-title').textContent = info.title;
  $('waiting-blurb').textContent = info.blurb;
  $('waiting-code').textContent = `Room ${codeText(session.code)}`;
  $('waiting-players').replaceChildren(...state.players.map((p) => {
    const li = document.createElement('li'), on = ready.has(p.id);
    li.dataset.playerId = p.id; // (voice chat lights up whoever is speaking)
    li.classList.toggle('ready', on);
    li.innerHTML = '<span class="dot"></span><span class="name"></span><span class="state"></span>';
    li.children[0].style.background = playerColor(p);
    li.children[1].textContent = `${p.name}${p.id === session.selfId ? ' (you)' : ''}`;
    li.children[2].textContent = on ? '✓ Ready' : 'Not ready yet';
    return li;
  }), ...Array.from({ length: missing }, () => Object.assign(document.createElement('li'), { className: 'empty', textContent: 'Waiting for a player…' })));
  const others = state.players.filter((p) => !ready.has(p.id) && p.id !== session.selfId).map((p) => p.name);
  $('waiting-note').textContent = missing ? `This one needs at least ${info.minPlayers} players. Send your friends the invite link.`
    : !me ? 'A short intro plays for everyone once all of you are ready.'
      : `Waiting for ${others.length > 2 ? `${others.length} more` : others.join(' and ')} to get ready.`;
  $('ready-up').textContent = me ? 'Ready ✓ (click to undo)' : "I'm ready";
  $('ready-up').setAttribute('aria-pressed', String(me));
  $('start-intro').hidden = Boolean(missing) || !me || !others.length;
}
$('ready-up').addEventListener('click', () => session?.send({ t: 'ready', ready: !roomState.intro?.ready.includes(session.selfId) }));
$('start-intro').addEventListener('click', () => session?.send({ t: 'start-intro' }));
$('waiting-settings').addEventListener('click', () => openPause());
$('waiting-leave').addEventListener('click', () => leaveGame(''));
$('intro-skip').addEventListener('click', (e) => { e.stopPropagation(); skipIntro(); });
$('intro').addEventListener('click', () => controls.lock());
$('click-start').addEventListener('click', () => resume());
$('story-watch').addEventListener('click', () => { controls.lock(); watchIntro(); });

// ---------- Interaction ----------
const raycaster = new THREE.Raycaster();
raycaster.far = 2.5;
const CENTER = new THREE.Vector2(0, 0);

function currentTarget() {
  raycaster.setFromCamera(CENTER, camera);
  if (!map) return null;
  // The first thing you'd see along the line: walls and furniture hide what's behind them
  for (const { object } of raycaster.intersectObject(map.root, true)) {
    if (!visibleInWorld(object) || object.isLine || object.isPoints) continue;
    let o = object;
    while (o && !map.interactables.includes(o)) o = o.parent;
    if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; // invisible walls don't hide anything
    return o ?? null;
  }
  return null;
}
const visibleInWorld = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

function promptFor(obj) {
  if (!obj || !roomState || !map) return '';
  return map.prompt(obj, roomState) ?? '';
}

function request(action, payload) {
  return new Promise((resolve) => {
    const reqId = ++reqSeq;
    pending.set(reqId, resolve);
    session.send({ t: 'interact', action, payload, reqId, game: roomState?.game });
  });
}

// Letting go of whatever is being held (E or the mouse button up, or the window left)
let letGos = 0;
function letGo() { letGos++; map?.release?.(); }
function tryInteract() {
  const target = currentTarget();
  if (!target) return;
  // What only makes a sound where it is (a locked door, an old radio) is heard by the others, too.
  // Whatever goes to the host already is: the map plays that for everybody.
  const heard = [];
  toldOthers = false;
  audio.overheard = (sound) => { if (sound.position) heard.push(sound); };
  try { map.interact(target); } finally { audio.overheard = null; }
  if (!toldOthers) for (const sound of heard.slice(0, 4)) session?.send({ t: 'show', name: 'sound', data: sound, game: roomState?.game });
}
let toldOthers = false;

// Everyone's flashlights: yours from the camera, the others' from where they stand and look.
// The map colors each one (a filter on the flashlight) with flashlightColor(state, id) -> { color, filter }
const eyeAt = new THREE.Vector3(), lookAt = new THREE.Vector3();
function updateFlashlights() {
  const tint = (id) => map.flashlightColor?.(roomState, id) ?? {};
  camera.getWorldPosition(eyeAt);
  camera.getWorldDirection(lookAt);
  const selfId = session.selfId;
  const list = [];
  for (const p of roomState.players ?? []) {
    if (p.id === selfId) continue;
    const o = others.get(p.id);
    if (!o) continue;
    list.push({ id: p.id, on: o.flashlight, eye: o.mesh.position.clone().setY(o.mesh.position.y + (o.eyeY ?? 0) - (o.target.y ?? 0)), yaw: o.yaw, pitch: o.pitch, ...tint(p.id) });
  }
  flashlights.update(performance.now() / 1000, { id: selfId, on: flashlightOn, origin: eyeAt.clone(), dir: lookAt.clone(), ...tint(selfId) }, list);
}

// What's dialed or typed but not tried yet, shared with everyone (shared-drafts.js)
const drafts = createDrafts({ send: (msg) => session?.send({ t: 'draft', ...msg, game: roomState?.game }), changed: (key) => { panelLook?.(); map?.drafted?.(key); } });

// What each player has picked up in a panel, to put somewhere next: yours is yours, but everybody sees whose is what.
//   .v is yours, .set(v), .rest: what the others have [{ name, v }], .others(v): the names of those who've picked v,
//   .mark(el, v): shows that on a button
// Closing the panel lets go of it.
const hands = new Map();
function hand(key, onChange) {
  const mine = () => roomState?.players.find((p) => p.id === session?.selfId)?.slot ?? 0;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const d = drafts.open(`hand:${key}`, Array(MAX_PLAYERS).fill(null), onChange);
  const it = {
    get v() { return d.v[mine()]; },
    set(v) { d.set({ [mine()]: v ?? null }); },
    get rest() { const v = d.v; return (roomState?.players ?? []).filter((p) => p.id !== session?.selfId && v[p.slot] !== null).map((p) => ({ name: p.name, v: v[p.slot] })); },
    // match: what they picked, or a function that knows it when it sees it
    others: (match) => it.rest.filter(({ v }) => (typeof match === 'function' ? match(v) : same(v, match))).map((p) => p.name),
    mark(el, match) {
      const names = it.others(match);
      el.classList.toggle('picked-too', names.length > 0);
      if (names.length) el.title = `${names.join(', ')} picked this`;
      return el;
    },
  };
  it.set(null); // (whoever had your place in the room before you may have left something)
  hands.set(key, it);
  return it;
}
const emptyHands = () => { for (const it of hands.values()) it.set(null); };

// What a map can use (see maps/client.js)
let idleTime = 0; // (a map that's only looked at, with no room, has a clock of its own)
const mapContext = {
  renderer, scene, camera, others, emit, on,
  request: (action, payload) => {
    if (!session) return Promise.resolve({ ok: false, reason: 'not-in-room' });
    toldOthers = true;
    const res = request(action, payload);
    res.then((r) => { if (r && !r.ok) failedAt = performance.now(); });
    // let go of E before the host had answered: let go again now that the map knows it was holding
    if (action === 'hold-start') { const n = letGos; res.then((r) => { if (r?.ok && n !== letGos) setTimeout(() => map?.release?.()); }).catch(() => {}); }
    return res;
  },
  toast: (text, ms) => {
    toast(text, ms);
    if (performance.now() - failedAt < 60) mapContext.tried(text);
  },
  // Why something you tried in a panel didn't work, when the panel itself says so: the others there hear it too
  // (a toast right after a request that failed gets passed on by itself)
  tried: (text) => { if (panelTried && text) panelTried.set({ text: String(text).slice(0, 300), by: session?.selfId ?? '', n: Math.random() }); },
  selfId: () => session?.selfId ?? null,
  state: () => roomState,
  hostNow: () => hostNow(),
  // the map's own movement (a fan, a cloud, a cat's tail) goes by this, in seconds: the same for everybody
  time: (dt = 0) => (roomState ? mapTime.t : (idleTime += dt)),
  // the eyes of whoever stands nearest to a spot: somebody who looks up at people looks at the same one on every screen
  nearest: (x, z) => {
    let best = null, d = Infinity;
    const see = (at, y) => { const far = Math.hypot(at.x - x, at.z - z); if (far < d) { d = far; best = { x: at.x, y, z: at.z }; } };
    see(camera.position, camera.position.y);
    for (const o of others.values()) see(o.mesh.position, o.eyeY ?? o.mesh.position.y + STAND_EYE);
    return best;
  },
  isCrouching: () => isCrouching(),
  thirdPerson: () => thirdOn(), // you see yourself from behind: nothing is drawn before your own eyes then
  teleport: (feet) => teleport(feet),
  level: () => { controls.pitch = 0; }, // looks straight ahead
  turn: (by) => { controls.yaw += by; }, // turns your view along (a car that takes a corner)
  shift: (by) => shift(by, camera),
  launch: (vy) => launch(vy),
  velocity: () => velocity(),
  grounded: () => grounded(),
  // the dark maps' flashlights: every beam, what a point is lit by, yours on or off
  flashlights: {
    get beams() { return flashlights?.beams ?? []; },
    lit: (point, opts) => flashlights?.lit(point, opts) ?? [],
    through: (beam, rect) => flashlights?.through(beam, rect) ?? null,
    get on() { return flashlightOn; },
    set on(v) { if (flashlights) flashlightOn = Boolean(v); },
  },
  draft: (key, start, onChange) => drafts.open(key, start, onChange),
  hand: (key, onChange) => hand(key, onChange),
  peek: (key, start) => drafts.peek(key, start),
  show: (name, data = {}) => { toldOthers = true; map?.show?.(name, data); session?.send({ t: 'show', name, data, game: roomState?.game }); },
  openKeypad: (opts) => openKeypad(opts),
  openPanel: (opts) => openPanel(opts),
  closePanel: () => closePanel(),
  get mode() { return mode; },
};

// ---------- Panels: close-up views a map fills in (dials, notes, lists, ...) ----------
let panelClose = null;
let panelKey = null;
// Somebody tried something in a panel and it didn't work: whoever has the same panel open reads why, too
let panelTried = null;
let failedAt = -Infinity;
let panelLook = null; // builds the open panel again when what it shows (watch) changed
// watch(): what the panel shows, as data: when that changes (the room's state, a shared draft), it's built again
function openPanel({ title, build, onKey, onClose, watch, wide = false }) {
  if (!IN_GAME.includes(mode) && mode !== 'panel') return;
  if (mode === 'panel') setMode('ready'); // the previous panel closes first
  $('panel-title').textContent = title ?? '';
  document.querySelector('.map-panel').classList.toggle('wide', wide);
  const body = $('panel-body');
  let seen;
  const fill = () => { seen = watch && JSON.stringify(watch()); body.replaceChildren(); build?.(body); };
  fill();
  panelLook = watch ? () => {
    if (JSON.stringify(watch()) === seen) return;
    const scroller = document.querySelector('.map-panel'), y = scroller.scrollTop;
    fill();
    scroller.scrollTop = y;
  } : null;
  panelKey = onKey ?? null;
  const tried = panelTried = drafts.open(`tried:${title ?? ''}`.slice(0, 80), { text: '', by: '', n: 0 }, () => {
    const { text, by } = tried.v, who = roomState?.players.find((p) => p.id === by);
    if (panelTried === tried && who && by !== session?.selfId) toast(`${who.name}: ${text}`);
  });
  setMode('panel');
  panelClose = onClose ?? null;
  controls.unlock(); // the mouse is free to use the panel
}
function closePanel() {
  if (mode !== 'panel') return;
  backToPlay();
}
// Back from a panel or the end card: capture the mouse again
function backToPlay() {
  setMode('ready');
  controls.lock().then((ok) => { if (!ok && mode === 'ready') openPause(true); });
}

// ---------- Keypad ----------
// Everyone at the same keypad (id) sees the same digits, and whether they worked
let keypadSubmit = null;
let keypadLength = 4;
let keypad = null; // the shared draft: { entry, shown: '' | 'wait' | 'OPEN' | 'ERR' }
let keypadShown = '';
let keypadTimer = 0;

function openKeypad({ submit, length = 4, id = 'keypad' } = {}) {
  keypadSubmit = submit;
  keypadLength = length;
  keypadShown = '';
  keypad = drafts.open(`keypad:${id}`, { entry: '', shown: '' }, renderKeypad);
  if (keypad.v.shown) keypad.reset(); // (somebody left in the middle of trying it)
  renderKeypad();
  setMode('keypad');
}

function renderKeypad() {
  const { entry, shown } = keypad.v;
  const display = $('keypad-display');
  const word = shown === 'OPEN' || shown === 'ERR';
  display.textContent = word ? shown : (entry.slice(0, keypadLength) + '_'.repeat(keypadLength)).slice(0, keypadLength);
  display.classList.toggle('error', shown === 'ERR');
  if (shown === keypadShown) return;
  keypadShown = shown;
  if (mode !== 'keypad' && word) return;
  clearTimeout(keypadTimer);
  const mine = keypad;
  if (shown === 'OPEN') keypadTimer = setTimeout(() => { if (mode === 'keypad' && keypad === mine) setMode('play'); }, 800);
  // (whoever sees it clears it: the one who tried it may be gone)
  else if (shown) keypadTimer = setTimeout(() => { if (keypad === mine && mine.v.shown === shown) mine.reset(); }, shown === 'ERR' ? 700 : 5000);
}

function keypadPress(k) {
  if (keypad.v.shown) return;
  const btn = document.querySelector(`.keys button[data-key="${k}"]`);
  btn?.classList.add('pressed');
  setTimeout(() => btn?.classList.remove('pressed'), 100);
  emit('keypad-key', { key: k });

  const { entry } = keypad.v;
  if (k === 'clear') keypad.set({ entry: '' });
  else if (k === 'back') keypad.set({ entry: entry.slice(0, -1) });
  else if (k === 'enter') submitCode();
  else if (entry.length < keypadLength) keypad.set({ entry: entry + k });
}

async function submitCode() {
  const { entry } = keypad.v;
  if (entry.length < keypadLength || !keypadSubmit) return;
  const mine = keypad;
  mine.set({ shown: 'wait' });
  const ok = await keypadSubmit(entry.slice(0, keypadLength));
  emit('keypad-result', { ok });
  mine.set({ shown: ok ? 'OPEN' : 'ERR' });
}

document.querySelectorAll('.keys button').forEach((b) =>
  b.addEventListener('click', () => keypadPress(b.dataset.key)),
);

// ---------- Chat ----------
function addChat({ name, color, text }) {
  const line = document.createElement('div');
  line.className = 'line';
  line.innerHTML = `<b style="color:${plainColor(color)}">${escapeHtml(name)}</b> ${escapeHtml(text)}`;
  const log = $('chat-log');
  log.appendChild(line);
  while (log.children.length > 8) log.firstChild.remove();
  setTimeout(() => line.classList.add('faded'), 10000);
}

function sendChat() {
  const input = $('chat-input');
  const text = input.value.trim();
  input.value = '';
  if (text) session.send({ t: 'chat', text });
  setMode(home());
}

// ---------- Pause menu ----------
// (from the waiting room it's the settings: there's no game to pause, start over or explain yet)
function openPause(starting = false) {
  controls.unlock();
  const early = home() === 'waiting';
  $('pause-title').textContent = early ? 'Settings' : starting ? 'Ready' : 'Paused';
  $('resume').textContent = early ? 'Back to the waiting room' : starting ? 'Start playing' : 'Resume';
  $('pause-hint').textContent = early ? 'Or press Esc. The intro starts for you too if everyone is ready.' : 'Click Resume or press Enter to jump back in';
  $('pause-room').textContent = early ? 'the others can get ready meanwhile' : 'the game keeps going for everyone else';
  $('restart-level').hidden = $('pause-guest').hidden = early;
  $('pause-hint').classList.remove('error');
  $('sensitivity').value = settings.sensitivity;
  $('sens-value').textContent = `${Number(settings.sensitivity).toFixed(1)}×`;
  $('invert-y').checked = settings.invertY;
  resetRestart();
  $('story').hidden = early || !map?.intro?.story;
  $('story-text').replaceChildren(...(map?.intro?.story ?? []).map((text) => Object.assign(document.createElement('p'), { textContent: text })));
  $('story-watch').hidden = starting;
  showRecent();
  setMode('pause');
}

async function resume() {
  if (home() === 'waiting') return setMode('waiting');
  if (await controls.lock()) return;
  // Browsers briefly refuse to re-capture the mouse right after Esc
  $('pause-hint').textContent = "Couldn't capture the mouse yet. Click Resume again.";
  $('pause-hint').classList.add('error');
}
$('resume').addEventListener('click', resume);
// Clicking the dimmed game around the menu also resumes
$('pause').addEventListener('click', (e) => { if (e.target === $('pause')) resume(); });
$('leave').addEventListener('click', () => leaveGame(''));
// The host's buttons: start this level over, or take everyone to another map
let restartArmed = 0;
function resetRestart() {
  clearTimeout(restartArmed);
  restartArmed = 0;
  $('restart-level').textContent = 'Restart level';
}
$('restart-level').addEventListener('click', () => {
  if (!restartArmed) { // it starts over for everyone, so ask once more
    $('restart-level').textContent = 'Sure? Click again';
    restartArmed = setTimeout(resetRestart, 4000);
    return;
  }
  resetRestart();
  session?.send({ t: 'new-game' });
});
$('end-again').addEventListener('click', () => session?.send({ t: 'new-game' }));
let nextMap = null, mapsFrom = 'pause'; // the map picked, and the screen Back returns to
{ const row = (id) => { const o = mapRow(id); o.tabIndex = 0; o.removeAttribute('role'); return o; }; $('new-map-list').append(row('practice'), ...mapSeasons(row)); syncSeasons(); }
function showNewMap() {
  const count = roomState?.players.length ?? 1;
  const hard = $('new-map-hard').checked;
  for (const row of $('new-map-list').querySelectorAll('.map-row')) {
    const { info } = MAPS[row.dataset.id];
    row.disabled = count > info.maxPlayers;
    row.setAttribute('aria-selected', String(row.dataset.id === nextMap));
    row.querySelector('.map-row-meta').textContent = `${playersText(info)} · ${hard ? Math.min(10, info.difficulty + 1) : info.difficulty}/10`;
  }
  const info = MAPS[nextMap]?.info;
  online.showBest('new-map-best', nextMap);
  const fits = Boolean(info) && count <= info.maxPlayers;
  $('new-map-go').disabled = !fits;
  $('new-map-go').textContent = fits ? `Play ${info.title}` : 'Pick a map';
  $('new-map-note').textContent = !info ? '' : !fits ? `There are ${count} of you: too many for ${info.title}`
    : count < info.minPlayers ? `Needs ${info.minPlayers} players: it starts once ${info.minPlayers - count} more join` : 'Everyone in the room comes along';
}
function openNewMap(from) {
  mapsFrom = from;
  nextMap = roomState?.map ?? null;
  $('new-map-hard').checked = Boolean(roomState?.hard);
  $('new-map-go').textContent = '';
  setMode('new-map');
  openSeason(seasonOf(nextMap));
  showNewMap();
  fitRowNames();
  $('new-map-list').querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
}
$('change-map').addEventListener('click', () => openNewMap('pause'));
$('end-map').addEventListener('click', () => openNewMap('end'));
$('new-map-back').addEventListener('click', () => (mapsFrom === 'end' ? setMode('end') : openPause()));
$('new-map-hard').addEventListener('change', showNewMap);
$('new-map-list').addEventListener('click', (e) => {
  const id = e.target.closest?.('.map-row')?.dataset.id;
  if (!id) return;
  nextMap = id;
  prefetchMap(id);
  showNewMap();
});
$('new-map-go').addEventListener('click', async () => {
  const id = nextMap, hard = $('new-map-hard').checked, current = session;
  if (!id || !session) return;
  // Make sure the host has the map first, so a page from before an update doesn't close the room
  try { await fetchMap(id); } catch { return void ($('new-map-note').textContent = "That map couldn't load. The game may have just been updated: refresh and make a new room."); }
  if (session === current && mode === 'new-map') session.send({ t: 'new-game', map: id, hard });
});
on('state', () => { if (mode === 'new-map') showNewMap(); }); // people come and go
$('end-stay').addEventListener('click', backToPlay);
$('end-leave').addEventListener('click', () => leaveGame(''));
for (const id of ['copy-link', 'waiting-copy']) $(id).addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $(id).textContent = 'Link copied!';
  } catch {
    $(id).textContent = location.href;
  }
  setTimeout(() => { $(id).textContent = 'Copy invite link'; }, 2500);
});
$('sensitivity').addEventListener('input', (e) => {
  settings.sensitivity = Number(e.target.value);
  $('sens-value').textContent = `${settings.sensitivity.toFixed(1)}×`;
  settings.save();
});
// Graphics: quality mode and an optional frame-rate counter
const { quality } = world;
function syncGraphics() {
  for (const b of document.querySelectorAll('#graphics-mode button')) b.setAttribute('aria-checked', String(b.dataset.mode === quality.mode));
}
for (const b of document.querySelectorAll('#graphics-mode button')) b.addEventListener('click', () => { quality.setMode(b.dataset.mode); syncGraphics(); });
syncGraphics();
let showFps = localStorage.getItem('graphics.showFps') === '1';
$('show-fps').checked = showFps;
$('show-fps').addEventListener('change', (e) => {
  showFps = e.target.checked;
  try { localStorage.setItem('graphics.showFps', showFps ? '1' : '0'); } catch {}
});
let fpsShownAt = 0;
function updateFps(now) {
  $('fps').hidden = !showFps;
  if (!showFps || now - fpsShownAt < 500) return;
  fpsShownAt = now;
  const auto = quality.mode === 'auto' && quality.level > 0 ? ` · auto ${quality.levels - quality.level}/${quality.levels}` : '';
  $('fps').textContent = `${Math.round(quality.fps)} fps${auto}`;
}
if (new URLSearchParams(location.search).has('debug')) {
  Object.assign((window.__game ??= {}), {
    quality,
    world, THREE, // for the graphics checks (scripts and probes)
    flashlights: mapContext.flashlights,
    request: (action, payload) => request(action, payload),
    skip: (stage) => session?.send({ t: 'debug-skip', stage }),
    controls,
    // Tests: look straight at a point / stand somewhere (feet position)
    aim(x, y, z) {
      const c = camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z;
      controls.yaw = Math.atan2(-dx, -dz);
      controls.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    },
    teleport(x, y, z) {
      const body = window.__game.movement;
      body.pos.splice(0, 3, x, y, z);
      body.vel.fill(0);
    },
    target: () => { const t = currentTarget(); return t ? { id: t.userData.id ?? t.userData.action, prompt: $('prompt').textContent, data: Object.fromEntries(Object.entries(t.userData).filter(([, v]) => v === null || typeof v !== 'object' && typeof v !== 'function')) } : null; },
    state: () => roomState,
  });
  Object.defineProperty(window.__game, 'mode', { get: () => mode, configurable: true });
}

$('invert-y').addEventListener('change', (e) => {
  settings.invertY = e.target.checked;
  settings.save();
});

// ---------- Keyboard and mouse ----------
addEventListener('keydown', (e) => {
  switch (mode) {
    case 'lobby':
      if (e.key === 'Enter') {
        if (!$('join-invite').hidden) $('join-invited').click();
        else if (document.activeElement === $('code') || $('code').value) $('join').click();
        else $('create').click();
      }
      return;

    case 'chat':
      if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
      else if (e.key === 'Escape') { e.preventDefault(); $('chat-input').value = ''; if (home() === 'play') openPause(); else setMode(home()); }
      return;

    case 'waiting':
      if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) openPause(); }
      else if ((e.key === 'Enter' && e.target?.tagName !== 'BUTTON') || e.code === 'KeyT') { e.preventDefault(); setMode('chat'); }
      return;

    case 'clip':
      if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) skipIntro(); }
      return;

    case 'ready':
      if (!$('click-start').hidden && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); resume(); }
      return;

    case 'keypad':
      e.preventDefault();
      if (/^[0-9]$/.test(e.key)) keypadPress(e.key);
      else if (e.key === 'Backspace') keypadPress('back');
      else if (e.key === 'Enter') keypadPress('enter');
      else if (e.code === 'KeyE') setMode('play');
      else if (e.key === 'Escape') openPause();
      return;

    case 'panel':
      if (e.target?.tagName === 'INPUT' && e.target.type === 'text' && e.key !== 'Escape') return;
      if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); return closePanel(); }
      if (e.key === 'Escape') { e.preventDefault(); return openPause(); }
      panelKey?.(e);
      return;

    case 'new-map':
      if (e.key === 'Escape') { e.preventDefault(); $('new-map-back').click(); }
      return;

    case 'pause':
      // Esc can't re-capture the mouse (browser rule), but Enter can
      if (e.key === 'Enter' && e.target?.tagName !== 'BUTTON') { e.preventDefault(); resume(); }
      else if (e.key === 'Escape' && !e.repeat && home() === 'waiting') { e.preventDefault(); resume(); } // (no mouse to capture there)
      return;

    case 'play':
      if (e.key === 'Escape') return openPause();
      if (e.code === 'KeyG') { if (!e.repeat) toggleEmoteBar(); return; }
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && emoteByKey(e.key)) { e.preventDefault(); return sendEmote(emoteByKey(e.key).id); }
      if (e.key === 'Enter' || e.code === 'KeyT') { e.preventDefault(); return setMode('chat'); }
      if (e.code === 'KeyE') { if (!e.repeat) tryInteract(); return; }
      if (e.code === 'KeyF' && flashlights) { if (!e.repeat) { flashlightOn = !flashlightOn; map.event?.({ type: 'flashlight', on: flashlightOn }); } return; }
      if (!e.repeat && map?.key?.(e)) return;
      keys.add(e.code);
  }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyE') letGo();
});
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (mode === 'play') tryInteract();
  else if (mode === 'ready') resume();
});
addEventListener('mouseup', (e) => { if (e.button === 0) letGo(); });

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

let toastTimer;
on('toast', ({ text, ms }) => toast(text, ms));
const recent = []; // the last messages, to read again in the pause menu
function showRecent() {
  $('recent').hidden = !recent.length;
  $('recent-list').replaceChildren(...recent.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
}
function toast(text, ms = 2500) {
  text = oneOf(text);
  if (ms) ms = Math.max(ms, readingTime(text));
  if (ms && String(text).length > 25 && recent[0] !== text) { recent.unshift(text); recent.length = Math.min(recent.length, 8); }
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { $('toast').textContent = ''; }, ms);
}

// The map's status (timer, waiting for players) and what you're holding
let hudShownAt = 0, holdingShown = '';
function updateHud(now) {
  if (now - hudShownAt < 200) return;
  hudShownAt = now;
  const { status = '', holding = '' } = map.hud(roomState, hostNow()) ?? {};
  if ($('map-status').textContent !== status) $('map-status').textContent = status;
  // What the map says after each name (where somebody is) can change without the room's state changing
  if (map.playerTag) for (const p of roomState.players) { const el = $('players').querySelector(`[data-player-id="${CSS.escape(p.id)}"] .where`), tag = map.playerTag(p) ?? ''; if (el && el.textContent !== tag) el.textContent = tag; }
  if (holding !== holdingShown) { holdingShown = holding; $('holding').replaceChildren(...plainMarkup(holding)); }
}
// The maps write this line with <kbd> and <b>. Names in it come from other players' browsers, so
// anything else in there is taken as text (parsing a document this way never runs or loads any of it).
function plainMarkup(html) {
  return [...new DOMParser().parseFromString(html, 'text/html').body.childNodes].map((n) => {
    if (!['KBD', 'B'].includes(n.nodeName)) return n.textContent;
    const e = document.createElement(n.nodeName);
    e.textContent = n.textContent;
    return e;
  });
}

online = setupOnline({ maps: MAPS, listed: LISTED, onFilter: syncSeasons, session: () => session, toast, debug: DEBUG });
showLobbyMap(); // the map behind the title screen
// The list opens at its top, on the Practice Room and the newest maps, unless the link asked for one map
if (new URLSearchParams(location.search).has('map')) $('map-list').querySelector(`[data-id="${lobbyMap}"]`)?.scrollIntoView({ block: 'nearest' });

// ---------- Third-person view (third-person.js) ----------
const thirdPerson = createThirdPerson(camera);
const thirdOn = () => view.mode === 'third' && Boolean(session && roomState && map);
// Your own character, shown in third person: posed like the other players, from your eyes
let myself = null;
function dropSelf() {
  if (!myself) return;
  dropBubble(myself);
  scene.remove(myself.mesh);
  myself.model.dispose();
  myself = null;
}
function syncSelf(dt) {
  const me = thirdOn() ? roomState.players?.find((p) => p.id === session.selfId) : null;
  if (!me) return dropSelf();
  if (!myself || myself.look !== lookKey(me)) {
    dropSelf();
    const model = modelForPlayer(me, map.look);
    scene.add(model.group);
    myself = { model, mesh: model.group, look: lookKey(me), target: new THREE.Vector3(), yaw: 0 };
  }
  myself.eyeY = camera.position.y;
  myself.crouching = isCrouching();
  myself.target.set(camera.position.x, 0, camera.position.z);
  poseOther(myself, dt);
  myself.mesh.position.copy(myself.target);
  myself.mesh.rotation.y = controls.yaw;
  myself.model.update(dt);
  myself.mesh.visible = thirdPerson.distance > 0.55; // tucked right in against a wall, you'd see the inside of your head
  if (myself.bubble && !myself.bubble.tick(dt)) dropBubble(myself);
}
function syncView() {
  for (const b of document.querySelectorAll('#view-mode button')) b.setAttribute('aria-checked', String(b.dataset.view === view.mode));
}
for (const b of document.querySelectorAll('#view-mode button')) b.addEventListener('click', () => { view.set(b.dataset.view); syncView(); });
syncView();

// ---------- What everyone's carrying (held-view.js) ----------
const heldViews = createHeldViews(scene);
on('map-changed', () => heldViews.clear());
function updateHeld(dt) {
  if (!map?.heldBy || !session || !roomState) return heldViews.clear();
  const list = [];
  for (const p of roomState.players ?? []) {
    const mine = p.id === session.selfId, o = mine ? myself : others.get(p.id), src = map.heldBy(roomState, p.id, mine && !myself);
    if (!src) continue;
    if (mine && !myself) list.push({ id: p.id, src, camera });
    else if (mine) { if (o.mesh.visible) list.push({ id: p.id, src, eye: camera.position, yaw: controls.yaw }); }
    else if (o) list.push({ id: p.id, src, eye: o.mesh.position.clone().setY(o.mesh.position.y + (o.eyeY ?? 0) - (o.target.y ?? 0)), yaw: o.yaw ?? 0 });
  }
  heldViews.update(dt, list);
}

// ---------- Main loop ----------
// A slip in one map's drawing mustn't leave everybody with a black screen: it's reported once and the rest goes on
const slips = new Set();
function safely(what, fn) {
  try { return fn(); } catch (err) { const k = `${map?.id} ${what} ${err.message}`; if (!slips.has(k)) { slips.add(k); console.error(`map.${what} failed`, err); } }
}
const clock = new THREE.Clock();
let sendTimer = 0;
let lastSent = '', lastSentAt = 0;
const RESEND_MS = 500; // positions can get lost on the way, so standing still repeats the last one

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);

  // Walking, jumping, crouching and collisions run in movement-browser.js on 'tick'
  controls.update();

  // (in hard mode nothing gives away what's usable: you try E on things to find out)
  const target = mode === 'play' && !roomState?.hard ? currentTarget() : null;
  $('crosshair').classList.toggle('target', Boolean(target));
  $('prompt').textContent = safely('prompt', () => promptFor(target)) ?? '';

  audio.quiet = Boolean(session && roomState) && (home() !== 'play' || intro.playing);
  emit('tick', { dt, camera, others, keys });
  hostClock.tick(dt);
  if (roomState) mapTime.tick(dt, (hostNow() - (roomState.at ?? roomState.startedAt)) / 1000);
  safely('update', () => map?.update?.(dt, roomState));
  if (session && roomState && map?.hud) safely('hud', () => updateHud(performance.now()));

  for (const o of others.values()) {
    o.mesh.position.lerp(o.target, Math.min(1, dt * 12));
    o.mesh.rotation.y = o.yaw;
    o.model.update(dt);
    if (o.bubble && !o.bubble.tick(dt)) dropBubble(o);
  }

  sendTimer += dt;
  if (session && roomState && !inbox && home() === 'play' && sendTimer > 0.05) { // (not while the next map loads)
    sendTimer = 0;
    const msg = { t: 'move', game: roomState.game, position: camera.position.toArray().map((v) => +v.toFixed(3)), rotationY: +controls.yaw.toFixed(3), crouching: isCrouching() };
    if (flashlights) Object.assign(msg, { pitch: +controls.pitch.toFixed(2), flashlight: flashlightOn });
    const key = JSON.stringify(msg);
    if (key !== lastSent || performance.now() - lastSentAt > RESEND_MS) {
      lastSent = key;
      lastSentAt = performance.now();
      session.send(msg);
    }
  }

  if (flashlights && session && roomState) updateFlashlights();

  if (thirdOn()) thirdPerson.update(dt, map.root);
  syncSelf(dt);
  safely('heldBy', () => updateHeld(dt));
  if (myself) thirdPerson.begin();
  intro.begin(); // (the clip's camera, or the picture behind the waiting room)
  safely('view', () => map?.view?.(camera)); // (the last word on where it's seen from: Back by Noon's four years)
  if (flashlights && intro.showing && session && roomState) updateFlashlights(); // (your flashlight goes along)
  if (map) world.render(); // (in the lobby there's only the backdrop picture to see)
  intro.end();
  thirdPerson.end();
  updateFps(performance.now());
});
