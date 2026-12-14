# Work in progress (temporary file, removed before merging to main)

Request (2026-12-14, evening), branch woodblock-map:
1. Note: talk later about making the source private (two-repo plan: private source, public build-only repo on Pages). Don't do it yet.
2. Chapel Glass, Film Noir, Abyssal Bioluminescence styles are too dark: things must be somewhat visible.
   Idea to evaluate: dark maps get a built-in flashlight toggle (glass + abyss). If good and implementable,
   skip the redraw for those two. Noir gets redrawn brighter either way.
3. Then: full story-builder process for a Ukiyo-e Woodblock map: min 3, max 8 players, difficulty 8/10.
   Distinct from the other five maps (story, timer, puzzle types).
Shipping: commits authored by Kai1ashB only, no AI mentions/trailers; branch -> tests -> ff main -> Pages deploy -> live check.

## Status
- [x] 1 privatizing noted in ROADMAP
- [x] 2a flashlight (prototype) for glass + abyss
- [x] 2b noir brighter
- [x] 2c reshoot sheets
- [x] 3a story + design doc (design/maps/06-*.md)
- [ ] 3b woodblock look in the engine (css, render, characters, bubble)
- [x] 3c rules + data + unit tests
- [ ] 3d world, client, textures, sounds
- [ ] 3e 3-player e2e, text audit, all suites
- [ ] 3f docs, ship, live check, report

## Notes
- Map is 'ink-and-tide' (Ink & Tide), look 'woodblock'. Design: design/maps/06-ink-and-tide.md. Rules + data + tests done (12 tests).
  Next: woodblock look in engine (css, scene, character style, bubble, LOOK_NAMES, fonts), then world/client/textures/sounds.
