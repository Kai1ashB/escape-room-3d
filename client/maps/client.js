// Loads a map's 3D side on demand, so players only download the map they play.
//
// A map's client.js exports createMap(ctx) and returns an object with:
//   root            THREE.Group with everything in the map (added to the scene)
//   bounds          extra colliders [{min, max}] (outer walls); meshes with userData.collider count too
//   interactables   meshes you can aim at; userData.id or userData.action names them
//   named           objects sounds come from by name (game-audio.js)
//   lobbyView       { position, lookAt } for the camera behind the lobby
//   background      scene background color; fog: optional THREE.Fog
//   apply(state, prev)       the room state changed
//   prompt(obj, state)       the text under the crosshair for an aimed-at object
//   interact(obj)            E (or a click) on an object
//   release()                E let go (for hold-to-use things)
//   key(e)                   a key press while playing; return true if the map used it
//   event(msg)               another player did something ('acted' message)
//   show(name, data)         something to see or hear, from you or another player (ctx.show)
//   update(dt, state)        every frame
//   hud(state, hostNow)      status text for the HUD (timer etc.) or ''
//   playerTag(p)             extra text after a name in the player list
//   seat()                    { feet, eye, low } while you sit or hide in something: you go where it goes and only look around (low: others see you crouch)
//   floatAt([x, y, z] feet)   true where there's no gravity: you swim where you look (movement-browser.js)
//   groundAt(x, z)            the height of rolling ground, where a map has hills (movement.js)
//   heldBy(s, id, inView)    the model of what that player's carrying, or null: it's drawn in their hands (held-view.js).
//                             inView: it's you, looking out of your own eyes
//   movers()                  things that move on their own, [{ x, z, r, y0?, y1? }]: they push you aside (movement.js)
//   drafted(key)              somebody changed a shared draft: for things in the room that show one (ctx.peek)
//   help                     the help-bar line, if the map has extra keys
//   look                     the theme (from the rules' info.look unless set): 'lofi', 'pixel', 'blueprint', 'paper', 'rustic', 'woodblock', 'clay', 'glass', 'noir', 'deco', 'ruins', 'abyss', 'clinic', 'comic', 'cabin', 'crew', 'market', 'startile', 'orbit', 'forest', 'sweater', 'fieldguide', 'gaslight', 'neon', 'rookie', 'postcard', 'worldfinal', 'homeroom', 'returns' or 'survey'
//   intro                     the clip shown before the game begins (intro.js and intro-clip.js; the rules' info.intro is its length)
//   dispose()
// ctx: { renderer, scene, camera, request(action, payload), toast, openPanel, closePanel,
//        openKeypad({ id, length, submit }), emit, on, selfId(), state(), others, teleport([x, y, z] feet), turn(by),
//        draft(key, start, onChange), peek(key, start), hand(key, onChange), show(name, data),
//        tried(text), hostNow(), time(dt), nearest(x, z) }
// What moves by itself has to stand the same on everybody's screen: it's worked out from ctx.time (the shared seconds
// this game has been going), never added up frame by frame, and never from Math.random. Timers go by ctx.hostNow (the host's
// clock, in ms). Now-and-then lines and noises come from moments.js. Whoever looks at people looks at ctx.nearest, not at "you".
// Whatever players set on something before they try it (digits, letters, choices, an order) belongs in
// ctx.draft (shared-drafts.js), never in a variable of the panel: everyone who has it open must see it live.
// Something picked up in a panel to be put down next is one player's (ctx.hand, main.js), marked for the others.
// When something's tried and doesn't work, a toast says why to everyone at the panel; text in the panel goes through ctx.tried.
// Something to see or hear that changes nothing (a music box) goes through ctx.show, to the map's show(name, data).
import { sanitizeMap, mapById } from './index.js';
import { fetchFonts } from './fonts.js';

const LOADERS = {
  practice: () => import('./practice/client.js'),
  'golden-hour': () => import('./golden-hour/client.js'),
  'player-two': () => import('./player-two/client.js'),
  'drawn-in': () => import('./drawn-in/client.js'),
  'paper-moon': () => import('./paper-moon/client.js'),
  'hollow-pine': () => import('./hollow-pine/client.js'),
  'ink-and-tide': () => import('./ink-and-tide/client.js'),
  'small-hours': () => import('./small-hours/client.js'),
  nightbloom: () => import('./nightbloom/client.js'),
  'dead-heat': () => import('./dead-heat/client.js'),
  'the-vanishing-act': () => import('./the-vanishing-act/client.js'),
  'many-hands': () => import('./many-hands/client.js'),
  songlight: () => import('./songlight/client.js'),
  'vital-signs': () => import('./vital-signs/client.js'),
  kapow: () => import('./kapow/client.js'),
  'red-eye': () => import('./red-eye/client.js'),
  'tray-tables-up': () => import('./tray-tables-up/client.js'),
  'aisle-nine': () => import('./aisle-nine/client.js'),
  'guest-star': () => import('./guest-star/client.js'),
  'sixteen-sunrises': () => import('./sixteen-sunrises/client.js'),
  'slug-crossing': () => import('./slug-crossing/client.js'),
  'worst-in-show': () => import('./worst-in-show/client.js'),
  'wing-it': () => import('./wing-it/client.js'),
  'take-with-tea': () => import('./take-with-tea/client.js'),
  afterimage: () => import('./afterimage/client.js'),
  'the-long-time-out': () => import('./the-long-time-out/client.js'),
  'back-by-noon': () => import('./back-by-noon/client.js'),
  'sealed-move': () => import('./sealed-move/client.js'),
  'one-credit-short': () => import('./one-credit-short/client.js'),
  'put-it-back': () => import('./put-it-back/client.js'),
  'not-my-fault': () => import('./not-my-fault/client.js'),
  'sign-here': () => import('./sign-here/client.js'),
  'olive-has-the-keys': () => import('./olive-has-the-keys/client.js'),
  'next-stop-sunrise': () => import('./next-stop-sunrise/client.js'),
};

// Fetches a map's code without building it (rejects if it can't be had)
export const fetchMap = (id) => LOADERS[sanitizeMap(id)]();

export async function loadMap(id, ctx) {
  const mapId = sanitizeMap(id);
  const [mod] = await Promise.all([LOADERS[mapId](), fetchFonts(mapId)]);
  const map = mod.createMap(ctx);
  map.id = mapId;
  map.look ??= mapById(mapId).info.look ?? 'lofi'; // the theme: page UI, renderer and player models
  return map;
}
