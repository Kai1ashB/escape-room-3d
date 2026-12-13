# Roadmap

What's planned next, in rough order. Check items off as they land.

## Design rules

- **Friendly, never creepy or scary.** No horror, jump scares, gore, dark threatening spaces or unsettling audio. Puzzles should feel clever and cosy, not tense.
- One main theme across all menus and the HUD: **Sunset Lo-fi** (frosted glass, sunset gradients, soft glow). Each map can have its own look for its 3D room; the explored looks are in `design/style-explore/`.

## Now

- [x] **Explore visual styles**: eight looks prototyped (blueprint, papercraft, candy clay, pixel retrotech, rustic adventure, comic pop, sunset lo-fi, atomic lounge).
- [x] **Blob characters with personality**, drawn in each map's look (the Sunset Lo-fi blob for now: faceted, line eyes, pink headphones). A bouncy hop when walking, a goofy wobble when sprinting, blinking, crouch squash, and a mouth that moves while talking on voice chat.
- [x] **One accessory per player**: scarf, monocle, glasses, shades, bow tie, bandana, mustache, top hat, bow, flower, sprout, medal or blush, picked with a live preview in the lobby or pause menu.
- [x] **Sunset Lo-fi as the main theme** everywhere: title screen, lobby, pause menu, HUD, keypad and chat, plus the current room (sunset window, string lights, neon sign). Quality steps down automatically on slow computers (bloom, resolution, shadows).
- [x] **Title screen** shows **Multiplayer Escape Rooms**, with **by KDB** in subscript underneath.
- [ ] **First map: the Lo-fi world** (min 2 players, difficulty 8/10, about 45 minutes for a good team). Story and puzzle plan in `design/maps/`, to be agreed before it's built.

## Next

- [ ] **Settings panel before playing**, optional: name, character, mouse sensitivity and invert, audio volumes, voice chat, controls, fullscreen. The same settings stay reachable from the pause menu.
- [ ] **Lobby flow**
  - [ ] Choose: create a room, join with a code, or open a shared link.
  - [ ] The creator gets the room code and a **Copy invite link** button in the lobby.
  - [ ] A waiting room before the game: who's in, their characters, and a **Ready** toggle for each player.
  - [ ] The game only starts when enough players have joined **and** everyone is ready.
- [ ] **Map selection**
  - [ ] Several maps (escape rooms) to choose from in the lobby.
  - [ ] Each map has its own minimum (and maximum) player count; some maps are playable solo.
  - [ ] Each map shows a **difficulty rating** out of 10 and a rough time for a good team.
  - [ ] The lobby shows whether the chosen map can start with the current players.
  - [ ] Each map gets its own look from the explored styles: Pixel Retrotech, Rustic Adventure, Comic Pop, Atomic Lounge, Blueprint Workshop, Papercraft Diorama, Candy Clay Toybox (more to explore).

## Later

- [ ] Keep exploring more visual styles for future maps.
- [ ] More character customization (beyond the one accessory).
- [ ] Room exits and more solid objects (only the desk is solid today; the opened door doesn't lead anywhere yet).
- [ ] Puzzles that use the new mechanics: jumping to reach high places, crouching under things, sound clues, talking over voice chat.
- [ ] Host migration, so a room survives its host leaving.
- [ ] Test play across different home networks; add a dedicated relay (TURN) server if some players can't connect.
- [ ] Tune the synthesized sounds by ear.
