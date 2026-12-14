# Work in progress (temporary file, removed before merging to main)

Request (2026-12-14):
1. Security: hide players' IP addresses from each other without hurting performance.
2. Drawn In: text cut off (hint boxes, a room's task list last line). Fix all cut-off text.
3. Answer: how big can a lobby get on the host's tab; typical supported player count.
4. New map A: paper style (design/style-explore/sheets/sheet-paper.png), 1+ players (single-player capable), difficulty 6/10.
5. New map B: rustic style (sheet-rustic.png, more worn/rustic, distinct), min 3, max 8 players, difficulty 8.5/10.
Protocol per map: story design doc in design/maps/NN-*.md -> world/puzzles -> rules tests -> 2-player (or N) e2e -> ship.
Request 2 (2026-12-14, later): items 6-10 below.
Shipping: commits authored by Kai1ashB only, no AI mentions/trailers; branch -> tests -> ff main -> Pages deploy -> live check.

## Status
- [x] 1 IP privacy (commit on branch; voice e2e 62 PASS; still run full suites before ship)
- [x] 2 Drawn In text (write() shrinks to fit; audit script scratchpad/textaudit/audit.cjs clean on all maps)
- [ ] 3 capacity answer (goes in final report)
- [ ] 4 paper map
- [x] 5 rustic map
- [x] 6 make sure maps/stories/puzzles stay distinct from each other (review all five)
- [x] 7 third-person view toggle in settings (first person stays default, gameplay identical)
- [x] 8 lobby map picker: vertical scrollable list; hover/click previews the map's look; create room as usual
- [x] 9 title screen: "by Kai1ashB" instead of "by KDB"
- [x] 10 explore 5 new visual styles (sheets in design/style-explore) for the next maps
- [ ] ship + live check + final report

## Notes
- paper (Paper Moon): everything written. e2e scratchpad/pm/pm-e2e.cjs nearly all passing (fixed: items on the
  folding table / letterbox act as the place; moon string no longer blocks the hook). Left: final e2e pass,
  text audit, README/ROADMAP rows.
- rustic (Hollow Pine): all written and committed. 3-player e2e scratchpad/hp/hp-e2e.cjs passes (108/109, the
  last one was a test bug, fixed). Left: text audit, README/ROADMAP rows.
- lobby list + byline committed (64712b2).
- next: third-person view (separate render camera; the eye camera stays the gameplay camera), then 5 styles,
  distinctness review, Paper Moon final e2e, ship.
- (later) distinctness (b50ab25), 5 styles (3156a3f), docs committed. Hollow Pine e2e 108/109 again (test read an
  unbroadcast counter; fixed). Paper Moon final e2e rerunning (2 stale test checks fixed). Then: text audit,
  all old suites (they may click #map-next, gone now), remove .wip, ff main, live check, delete schedule, report.
