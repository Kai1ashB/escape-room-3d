# Roadmap

What's planned next, in rough order. Check items off as they land.

## Design rules

- **Friendly, never creepy or scary.** No horror, jump scares, gore, dark threatening spaces or unsettling audio. Puzzles should feel clever and cosy, not tense.
- One distinctive visual style across everything: title screen, menus, HUD, the 3D rooms and characters.

## Now

- [ ] **Unique visual style** for the whole game: title/loading screen, lobby, settings, pause menu, HUD, keypad and chat, the 3D rooms, players and objects.

## Next (after the visual style)

- [ ] **Title screen** shows **Multiplayer Escape Rooms**, with **by KDB** in subscript underneath.
- [ ] **Settings panel before playing**, optional: name, character, mouse sensitivity and invert, audio volumes, voice chat, controls, fullscreen. The same settings stay reachable from the pause menu.
- [ ] **Lobby flow**
  - [ ] Choose: create a room, join with a code, or open a shared link.
  - [ ] The creator gets the room code and a **Copy invite link** button in the lobby.
  - [ ] A waiting room before the game: who's in, their characters, and a **Ready** toggle for each player.
  - [ ] The game only starts when enough players have joined **and** everyone is ready.
- [ ] **Map selection**
  - [ ] Several maps (escape rooms) to choose from in the lobby.
  - [ ] Each map has its own minimum (and maximum) player count; some maps are playable solo.
  - [ ] The lobby shows whether the chosen map can start with the current players.

## Later

- [ ] Character models to replace the coloured capsules (each character keeps its colour).
- [ ] Room exits and more solid objects (only the desk is solid today; the opened door doesn't lead anywhere yet).
- [ ] Puzzles that use the new mechanics: jumping to reach high places, crouching under things, sound clues, talking over voice chat.
- [ ] Host migration, so a room survives its host leaving.
- [ ] Test play across different home networks; add a dedicated relay (TURN) server if some players can't connect.
- [ ] Tune the synthesized sounds by ear.
