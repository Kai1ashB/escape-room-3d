// (sketch)
import * as THREE from 'three';
import { buildWorld } from './world.js';
import * as G from './ground.js';
import { createPuzzle, hillOf, pinAt } from './rules.js';
export function createMap(ctx) {
  const { root, interactables, m, bounds, SKY } = buildWorld(); let t = 0;
  function apply(s) { const p = s.puzzle, h = hillOf(p); m.hill.setHill(h); m.model.set(h); m.model.tex.userData.redraw({ hill: h, jug: p.jug }); m.tank.setBurners(p.game.tank.burners); m.tank.update(p.sea, Date.now(), 0, true); m.board.userData.tex.userData.redraw({ pos: p.sea.pos, burners: p.game.tank.burners });
    m.floor.userData.tex.userData.redraw({ quakes: p.game.quakes, arcs: p.arcs }); m.chartW.userData.tex.userData.redraw({ west: true, speed: p.game.west }); m.chartE.userData.tex.userData.redraw({ west: false, speed: p.game.east }); m.card.userData.tex.userData.redraw({ card: p.game.card }); m.drum.userData.tex.userData.redraw({}); m.isles.userData.tex.userData.redraw({ rocks: p.game.rocks }); m.strips.forEach((o, i) => o.userData.tex.userData.redraw({ i: p.game.shake[i], n: i }));
    m.reels.forEach((o, i) => { const [x, z] = pinAt(p, i); o.g.position.set(x, 0, z); o.sheet.userData.tex.userData.redraw({ s: i, quakes: p.game.quakes }); o.dial.userData.tex.userData.redraw({ km: 20, q: i }); }); m.vents.forEach((o) => { o.g.position.y = m.hill.yAt(o.g.position.x, o.g.position.z) ?? 0; }); m.dials.forEach((o, i) => o.userData.tex.userData.redraw({ label: 'x', value: '1' })); m.count.userData.tex.userData.redraw({ n: 32, name: 'Kettle' }); m.gauge.userData.tex.userData.redraw({ k: 0.5 });
    if (p.done.lava || p.lava) { m.pier.visible = true; m.gang.visible = true; m.boat.position.set(G.BOAT.x, 0, G.BOAT.z); m.hill.setLava((p.lava ? [] : []), true); } }
  apply({ puzzle: createPuzzle() });
  return { root, background: SKY, fog: new THREE.Fog(SKY, 90, 330), bounds, interactables, named: {}, lobbyView: { position: [0, 2, 20], lookAt: [0, 2, 0] }, help: '', apply, prompt: () => '', interact: () => null, release() {}, update(dt) { t += dt; }, groundAt: G.groundAt, seat: () => null, event() {}, key: () => false, hud: () => ({ status: '', holding: '' }), view() {}, movers: () => [], heldBy: () => null, playerTag: () => '', ending: () => ({ title: '', lines: [] }), dispose() {} };
}
