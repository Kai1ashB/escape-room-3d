# Escape Room 3D

A 3D escape room you play together in the browser. Up to 6 players, each with their own character, share a room, explore it in first person, and solve puzzles together.

## Play

**https://kai1ashb.github.io/escape-room-3d/**

1. Enter your name and click **Create a room**.
2. Press **Esc**, click **Copy invite link**, and send it to your friends.
3. They open the link and click **Join room**.

| Key | Action |
| --- | --- |
| Mouse | Look around (no clicking needed; hold the mouse near the left or right edge to keep turning) |
| W A S D / arrows | Move |
| Shift (hold) | Sprint |
| Space | Jump (you can jump onto the desk) |
| Ctrl or C (hold) | Crouch |
| E or left click | Interact with what's under the crosshair |
| Enter or T | Chat |
| V (hold) | Talk (push-to-talk voice chat; turn your mic on in the Esc menu first) |
| Esc | Pause menu (resume, invite link, mouse settings, leave) |

Move the mouse out of the tab to use it elsewhere; move it back in to keep playing.

In a normal browser window Ctrl+W closes the tab, even mid-game, and websites can't stop it. Crouch with **C** instead, or use **Fullscreen** in the pause menu: in Chrome and Edge the game can then keep Ctrl+W. The game also asks before the tab closes while you're in a room.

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
| `client/scene.js` | The 3D room |
| `client/controls.js` | Free-mouse look controls |
| `client/movement.js` | Character controller: walk, sprint, crouch, jump, box collisions (unit tested) |
| `client/movement-browser.js` | Keys, camera, other players' poses, fullscreen and Ctrl+W guards for movement |
| `client/net.js` | Peer-to-peer rooms (hosting and joining) |
| `client/room-host.js` | The authoritative game a host runs (no networking, unit tested) |
| `client/rooms.js` | Room and puzzle rules (unit tested) |
| `client/voice.js` | Proximity voice chat between players (`voice-logic.js` unit tested, `voice-output.js` audio output) |
| `test/` | `node --test` tests |
