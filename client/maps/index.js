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
import * as smallHours from './small-hours/rules.js';
import * as nightbloom from './nightbloom/rules.js';
import * as deadHeat from './dead-heat/rules.js';
import * as vanishingAct from './the-vanishing-act/rules.js';
import * as manyHands from './many-hands/rules.js';
import * as songlight from './songlight/rules.js';
import * as vitalSigns from './vital-signs/rules.js';
import * as kapow from './kapow/rules.js';
import * as redEye from './red-eye/rules.js';
import * as trayTablesUp from './tray-tables-up/rules.js';
import * as aisleNine from './aisle-nine/rules.js';
import * as guestStar from './guest-star/rules.js';
import * as sixteenSunrises from './sixteen-sunrises/rules.js';
import * as slugCrossing from './slug-crossing/rules.js';
import * as worstInShow from './worst-in-show/rules.js';
import * as wingIt from './wing-it/rules.js';
import * as takeWithTea from './take-with-tea/rules.js';
import * as afterimage from './afterimage/rules.js';
import * as theLongTimeOut from './the-long-time-out/rules.js';
import * as backByNoon from './back-by-noon/rules.js';
import * as sealedMove from './sealed-move/rules.js';
import * as oneCreditShort from './one-credit-short/rules.js';
import * as putItBack from './put-it-back/rules.js';
import * as notMyFault from './not-my-fault/rules.js';
import * as signHere from './sign-here/rules.js';
import * as oliveHasTheKeys from './olive-has-the-keys/rules.js';
import * as nextStopSunrise from './next-stop-sunrise/rules.js';

// In the order they were made; the lobby lists the Practice Room, then the rest newest first, in seasons of twelve (main.js).
export const MAPS = Object.freeze({
  practice,
  'golden-hour': goldenHour,
  'player-two': playerTwo,
  'drawn-in': drawnIn,
  'paper-moon': paperMoon,
  'hollow-pine': hollowPine,
  'ink-and-tide': inkAndTide,
  'small-hours': smallHours,
  nightbloom,
  'dead-heat': deadHeat,
  'the-vanishing-act': vanishingAct,
  'many-hands': manyHands,
  songlight,
  'vital-signs': vitalSigns,
  kapow,
  'red-eye': redEye,
  'tray-tables-up': trayTablesUp,
  'aisle-nine': aisleNine,
  'guest-star': guestStar,
  'sixteen-sunrises': sixteenSunrises,
  'slug-crossing': slugCrossing,
  'worst-in-show': worstInShow,
  'wing-it': wingIt,
  'take-with-tea': takeWithTea,
  afterimage,
  'the-long-time-out': theLongTimeOut,
  'back-by-noon': backByNoon,
  'sealed-move': sealedMove,
  'one-credit-short': oneCreditShort,
  'put-it-back': putItBack,
  'not-my-fault': notMyFault,
  'sign-here': signHere,
  'olive-has-the-keys': oliveHasTheKeys,
  'next-stop-sunrise': nextStopSunrise,
});
export const MAP_IDS = Object.keys(MAPS);
// The lobby keeps the maps in seasons of twelve, in the order they were made: season 1 is the first twelve, and the last season
// fills up as new maps are added. The Practice Room isn't in a season.
export const SEASON_SIZE = 12;
export const SEASONS = Object.freeze(MAP_IDS.filter((id) => id !== 'practice').reduce((seasons, id, i) => { (seasons[Math.floor(i / SEASON_SIZE)] ??= []).push(id); return seasons; }, []));
export const seasonOf = (id) => SEASONS.findIndex((season) => season.includes(id)); // counted from 0; -1: not in a season
export const DEFAULT_MAP = 'golden-hour';

export const mapById = (id) => MAPS[id] ?? null;
export const sanitizeMap = (id) => (MAPS[id] ? id : DEFAULT_MAP);
