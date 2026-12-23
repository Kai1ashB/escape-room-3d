# Best times and accounts

The best time for each map and the optional accounts live in a free [Firebase](https://firebase.google.com/) project. Until one is set up, both stay hidden and the game plays without them.

## Setting it up (about 10 minutes)

1. Go to [console.firebase.google.com](https://console.firebase.google.com/), sign in and click **Create a Firebase project**. Any name works. Turn Google Analytics **off**. Stay on the free **Spark** plan: it never bills, it only stops answering for the day if it runs out.
2. **Security → Authentication → Get started → Email/Password**: turn on the first switch only, then **Save**.
3. **Databases & Storage → Firestore → Create database**: Standard edition, any location near you, **production mode**.
4. In Firestore's **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules) and click **Publish**.
5. **Project settings (the gear) → General → Your apps → Web (`</>`)**: any nickname, no hosting. Copy `projectId` and `apiKey` from what it shows into [`client/online-config.js`](../client/online-config.js). Both are public by design; the rules are what protects the data.
6. Lock the key to the game: in the [Google Cloud console](https://console.cloud.google.com/apis/credentials), pick the same project, open **Browser key**, and under **Website restrictions** add `https://kai1ashb.github.io/*`.
7. Turn on 2-step verification for the Google account that owns the project.

(The console moves its menus around now and then; its search box finds each page by name.)

## Looking after it

- **A made-up time.** The times come from the players' browsers, so somebody determined can send a fake one, though never an impossible one: each map ignores anything under 5% of its usual length. To remove it, open Firestore, go to `maps` → the map → `times`, and delete the document. The next best time takes its place.
- **A forgotten password** can't be recovered, since accounts have no email address. Make a new account.

## What is stored, and what a break-in would get

| Where | What it holds |
|---|---|
| `maps/{map}/times/{id}` | A finished time, the names the players typed for that game, hard mode or not, and when. Public. Times can be added, never changed or deleted. |
| `players/{account}` | Which maps are completed. Only that account can read or change it. |
| Firebase's list of accounts | A random id and scrambles of the username and password (PBKDF2, 600,000 rounds, made in the player's browser). No email address, no username, no password. |

- **Firebase broken into:** the public times, and lists of completed maps that belong to nobody in particular. They could be deleted or changed, but nothing in there says who anyone is.
- **PeerJS's matchmaking server broken into:** it introduces the players' browsers to each other, so it sees network addresses, as any server does. It never learns a room's code, and the introductions are signed with a key made from that code, so it can't join a room, pose as a player or listen in. Game data and voice are encrypted between the browsers.
- **Neither can run anything on a player's computer.** The page only runs its own scripts and only talks to the services it uses (the content policy in [`vite.config.js`](../vite.config.js)), loads no code from either of them, and shows what they send as plain text.

The code is in `client/secrets.js` (scrambling and signing), `client/online.js` (talking to Firebase) and `client/online-ui.js` (what players see).

## Testing on your own computer

With [Firebase's emulators](https://firebase.google.com/docs/emulator-suite) running for a project called `demo-escape` (authentication on port 9099, Firestore on 8080, with `firestore.rules`):

```bash
ONLINE_LOCAL=1 npm run dev:local
```
