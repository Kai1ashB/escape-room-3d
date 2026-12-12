# Escape Room 3D

A 3D escape room you play together in the browser. Up to 4 players join a room by code, explore the room in first person, and solve puzzles together.

**Stack:** [Three.js](https://threejs.org/) for rendering, [Vite](https://vitejs.dev/) for the client build, and Node.js with [Express](https://expressjs.com/) and [Socket.IO](https://socket.io/) for the multiplayer server. The server is the source of truth for puzzle state.

## Running it

Requires Node.js 20 or newer.

```bash
npm install
npm run dev      # server on :3000, Vite client on :5173 (open this one)
```

Open http://localhost:5173 in two browser windows, enter the same room code in both, and play.

Production build:

```bash
npm run build    # client -> dist/
npm start        # serves dist/ and the game server on $PORT (default 3000)
```

Tests (room and puzzle logic):

```bash
npm test
```

## Playing online

The repo includes a [Render](https://render.com) Blueprint (`render.yaml`) for a free web service:

1. Sign in to Render with GitHub and choose **New > Blueprint**.
2. Pick this repository and click **Apply**.
3. When the deploy finishes, open the `onrender.com` URL, join a room, and use **Copy invite link** to bring friends in.

Every push to `main` redeploys. The free plan sleeps after about 15 minutes without visitors, so the first visit after that takes up to a minute to wake it, and rooms in progress are lost when it sleeps.

## Layout

| Path | What it is |
| --- | --- |
| `client/` | Browser game: scene, controls, networking |
| `server/index.js` | HTTP + Socket.IO server, rooms by code |
| `server/rooms.js` | Room and puzzle state, no networking (unit tested) |
| `test/` | `node --test` tests |

## The first room

Find the code hidden in the room, enter it on the keypad, have someone grab the key, and open the door.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the server listens on |
| `CORS_ORIGIN` | unset (same origin only) | Origin allowed to connect if the client is hosted elsewhere |
