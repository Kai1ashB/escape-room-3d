# Escape Room 3D

A 3D escape room you play together in the browser. Up to 6 players, each with their own character, share a room, explore it in first person, and solve puzzles together.

## Play

**https://kai1ashb.github.io/escape-room-3d/**

1. Enter your name, pick a character, and click **Create a room**.
2. Press **Esc**, click **Copy invite link**, and send it to your friends.
3. They open the link and click **Join room**.

| Key | Action |
| --- | --- |
| Mouse | Look around (the game captures the mouse; Esc gives it back) |
| W A S D / arrows | Move |
| Shift (hold) | Sprint |
| Space | Jump (you can jump onto the desk) |
| C (hold) | Crouch (Ctrl too in fullscreen) |
| E or left click | Interact with what's under the crosshair |
| Enter or T | Chat |
| V (hold) | Talk (push-to-talk voice chat; turn your mic on in the Esc menu first) |
| Esc | Pause menu: resume (or press Enter), invite link, character, volume, voice chat, mouse settings, graphics, fullscreen, leave |

Crouch is **C**, not Ctrl: in a normal browser window Ctrl+W closes the tab and websites can't stop it. In **Fullscreen** (pause menu) Chrome and Edge give the game every key, so Ctrl crouches there too. While you're in a room the game also blocks other browser shortcuts (find, zoom, the Alt menu), keeps the back button or swipe from leaving the room, and asks before the tab closes.

Two shortcuts belong to the operating system, so no web page can block them: on Windows,
pressing Shift five times in a row offers to turn on **Sticky Keys** (switch off its keyboard
shortcut in Settings › Accessibility › Keyboard if it pops up while sprinting), and the
Windows/Cmd key always goes to the system.

## How multiplayer works

There is no game server. The player who creates a room hosts it: their browser runs the game rules, and friends connect directly to them over WebRTC. The free public [PeerJS](https://peerjs.com/) broker only introduces the browsers to each other, and PeerJS's relay servers carry the traffic when a network blocks direct connections.

- The room closes when its host leaves.
- Room codes and invite links stop working once the room closes.

## Development

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # game at http://localhost:5173, using the public PeerJS broker
npm run dev:local  # same, but with a broker on this machine (works offline / on a LAN)
npm test           # room and puzzle logic
npm run build      # static site in dist/
```

Every push to `main` runs the tests, builds the site, and publishes it to GitHub Pages (`.github/workflows/pages.yml`).

## Layout

| Path | What it is |
| --- | --- |
| `client/main.js` | Game loop, lobby, HUD, keypad, chat, pause menu |
| `client/events.js` | Event hub that feature modules subscribe to (list of events in its header) |
| `client/scene.js` | The 3D room |
| `client/controls.js` | FPS mouse look (pointer lock) |
| `client/characters.js` | The 6 playable characters (name, colour, personality) and the accessories a player can wear; `character-models.js` builds and animates the blob models (one look per map style) and menu portraits; `character-picker.js` is the lobby and pause-menu picker |
| `client/movement.js` | Character controller: walk, sprint, crouch, jump, box collisions (unit tested) |
| `client/movement-browser.js` | Keys, camera, other players' poses, fullscreen, and guards against browser shortcuts |
| `client/net.js` | Peer-to-peer rooms (hosting and joining) |
| `client/room-host.js` | The authoritative game a host runs (no networking, unit tested) |
| `client/rooms.js` | Room and puzzle rules (unit tested) |
| `client/audio.js` | 3D audio engine for effects, music and voice; how puzzles can use sound is in its header |
| `client/game-audio.js` | Which game events play which sounds (`audio-synth.js` makes the sounds, `audio-rules.js` and `audio-math.js` unit tested) |
| `client/voice.js` | Proximity voice chat between players (`voice-logic.js` unit tested, `voice-output.js` audio output) |
| `test/` | `node --test` tests |
