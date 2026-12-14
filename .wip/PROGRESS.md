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
- paper: design, data, rules, tests, world, textures, sounds, client, paper look (css/fonts/character style/emote bubble) written. Next: e2e (scratchpad/pm/pm-e2e.cjs), text audit, screenshots, README/ROADMAP rows, then the rustic map.
