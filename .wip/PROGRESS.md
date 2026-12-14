# Work in progress (temporary file, removed before merging to main)

Request (2026-12-14):
1. Security: hide players' IP addresses from each other without hurting performance.
2. Drawn In: text cut off (hint boxes, a room's task list last line). Fix all cut-off text.
3. Answer: how big can a lobby get on the host's tab; typical supported player count.
4. New map A: paper style (design/style-explore/sheets/sheet-paper.png), 1+ players (single-player capable), difficulty 6/10.
5. New map B: rustic style (sheet-rustic.png, more worn/rustic, distinct), min 3, max 8 players, difficulty 8.5/10.
Protocol per map: story design doc in design/maps/NN-*.md -> world/puzzles -> rules tests -> 2-player (or N) e2e -> ship.
Shipping: commits authored by Kai1ashB only, no AI mentions/trailers; branch -> tests -> ff main -> Pages deploy -> live check.

## Status
- [x] 1 IP privacy (commit on branch; voice e2e 62 PASS; still run full suites before ship)
- [x] 2 Drawn In text (write() shrinks to fit; audit script scratchpad/textaudit/audit.cjs clean on all maps)
- [ ] 3 capacity answer (goes in final report)
- [ ] 4 paper map
- [ ] 5 rustic map
- [ ] ship + live check + final report

## Notes
- paper (Paper Moon): everything written. e2e scratchpad/pm/pm-e2e.cjs nearly all passing (fixed: items on the
  folding table / letterbox act as the place; moon string no longer blocks the hook). Left: final e2e pass,
  text audit, README/ROADMAP rows.
- rustic (Hollow Pine): design, data, rules, tests, textures, world, sounds, client, rustic.css, Cinzel/Alegreya,
  'rustic' character style (felt + patch + button eyes), emote bubble, LOADER all written; screenshots look right.
  e2e scratchpad/hp/hp-e2e.cjs (3 players) being run. Left: fix e2e failures, text audit, README/ROADMAP.
- Nothing of either map committed yet beyond Paper Moon's first commits (commit both before shipping).
