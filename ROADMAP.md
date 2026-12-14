# Roadmap

What's planned next, in rough order. Check items off as they land.

## Design rules

- **Friendly, never creepy or scary.** No horror, jump scares, gore, dark threatening spaces or unsettling audio. Puzzles should feel clever and cosy, not tense.
- **At least 60 fps for every player.** The game draws once per screen refresh, so faster screens (120, 144 Hz) get smoother play. Graphics **Auto** lowers quality (bloom, resolution, shadows) on computers that can't keep 60. Each new map is checked against this on a real mid-range laptop. Audio only needs position updates at 30 Hz or more (sound itself runs on the browser's audio thread).
- One main theme across all menus and the HUD: **Sunset Lo-fi** (frosted glass, sunset gradients, soft glow). Each map can have its own look for its 3D room; the explored looks are in `design/style-explore/`.

## Now

- [x] **Explore visual styles**: eight looks prototyped (blueprint, papercraft, candy clay, pixel retrotech, rustic adventure, comic pop, sunset lo-fi, atomic lounge).
- [x] **Blob characters with personality**, drawn in each map's look (the Sunset Lo-fi blob for now: faceted, line eyes, pink headphones). A bouncy hop when walking, a goofy wobble when sprinting, blinking, crouch squash, and a mouth that moves while talking on voice chat.
- [x] **One accessory per player**: scarf, monocle, glasses, shades, bow tie, bandana, mustache, top hat, bow, flower, sprout, medal or blush, picked with a live preview in the lobby or pause menu.
- [x] **Sunset Lo-fi as the main theme** everywhere: title screen, lobby, pause menu, HUD, keypad and chat, plus the current room (sunset window, string lights, neon sign). Graphics setting (Auto, High or Low) and an optional frame-rate counter in the pause menu.
- [x] **Title screen** shows **Multiplayer Escape Rooms**, with **by KDB** in subscript underneath.
- [x] **First map: Golden Hour** (2 to 6 players, difficulty 8/10, about 45 minutes for a good team). Design in `design/maps/01-golden-hour.md`.
- [ ] Playtest Golden Hour with real teams: time each act, tune clues, check the 8/10 rating.
- [x] **Second map: Player Two** (2 to 6 players, difficulty 7/10, about 45 minutes), in the Pixel Retrotech look. Design in `design/maps/02-player-two.md`.
- [ ] Playtest Player Two with real teams: time each act, tune clues, check the 7/10 rating.
- [x] **Third map: Drawn In** (2 to 6 players, difficulty 5/10, about 40 minutes), in the Blueprint look. Design in `design/maps/03-drawn-in.md`.
- [ ] Playtest Drawn In with real teams: time each act, tune clues, check the 5/10 rating.

## Next

- [ ] **Settings panel before playing**, optional: name, character, mouse sensitivity and invert, audio volumes, voice chat, controls, fullscreen. The same settings stay reachable from the pause menu.
- [ ] **Lobby flow**
  - [ ] Choose: create a room, join with a code, or open a shared link.
  - [ ] The creator gets the room code and a **Copy invite link** button in the lobby.
  - [ ] A waiting room before the game: who's in, their characters, and a **Ready** toggle for each player.
  - [ ] The game only starts when enough players have joined **and** everyone is ready.
- [ ] **Map selection**
  - [x] A map picker in the lobby (Golden Hour, Player Two, Drawn In and the Practice Room so far); more maps to come.
  - [x] Each map has its own minimum (and maximum) player count; some maps are playable solo.
  - [x] Each map shows a **difficulty rating** out of 10 and a rough time for a good team.
  - [ ] The lobby shows whether the chosen map can start with the current players.
  - [ ] Each map gets its own look from the explored styles. Done: Sunset Lo-fi (Golden Hour, Practice Room), Pixel Retrotech (Player Two: the page theme, pixel fonts, pixelated rendering and blocky characters), Blueprint (Drawn In: the drafting-sheet page theme, hand lettering, flat unlit linework and outlined capsule figures). Still to use: Rustic Adventure, Comic Pop, Atomic Lounge, Papercraft Diorama, Candy Clay Toybox (more to explore).

## Later

- [ ] Measure frame rates on real computers (a mid-range laptop, an integrated-graphics laptop, a gaming PC) and keep each map's budget: draw calls, lights, shadow size.

- [ ] Keep exploring more visual styles for future maps.
- [ ] More character customization (beyond the one accessory).
- [x] Emotes: 1 to 8 (or the G bar) make your blob wave, dance, cheer, laugh, love, shrug, give a thumbs up or snooze, with a bubble over its head that suits the map's look.
- [x] The character picker (lobby and pause menu) shows the figures in the look of the map being browsed or played.
- [ ] Room exits and more solid objects (only the desk is solid today; the opened door doesn't lead anywhere yet).
- [ ] Puzzles that use the new mechanics: jumping to reach high places, crouching under things, sound clues, talking over voice chat.
- [ ] Host migration, so a room survives its host leaving.
- [ ] Test play across different home networks; add a dedicated relay (TURN) server if some players can't connect.
- [ ] Tune the synthesized sounds by ear.
