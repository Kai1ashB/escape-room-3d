// The maps (escape rooms) a host can pick. Each has info for the lobby and its rules, which
// run on the host (pure: no DOM or Three.js). The 3D side of each map is loaded on demand
// by maps/client.js.
import * as practice from './practice/rules.js';
import * as goldenHour from './golden-hour/rules.js';
import * as playerTwo from './player-two/rules.js';
import * as drawnIn from './drawn-in/rules.js';
import * as paperMoon from './paper-moon/rules.js';
import * as hollowPine from './hollow-pine/rules.js';
import * as inkAndTide from './ink-and-tide/rules.js';

export const MAPS = Object.freeze({
  'golden-hour': goldenHour,
  'player-two': playerTwo,
  'drawn-in': drawnIn,
  'paper-moon': paperMoon,
  'hollow-pine': hollowPine,
  'ink-and-tide': inkAndTide,
  practice,
});
export const MAP_IDS = Object.keys(MAPS);
export const DEFAULT_MAP = 'golden-hour';

export const mapById = (id) => MAPS[id] ?? null;
export const sanitizeMap = (id) => (MAPS[id] ? id : DEFAULT_MAP);
