# Style exploration

Prototype for comparing visual directions for the game. Every style renders the same room (door, keypad, desk, shelf, crates, key, clue painting, three players) and the same three screens: the title screen, the in-game HUD, and the pause menu.

```bash
cd design/style-explore
npm install
npx vite
```

Then open `?style=<name>&view=title|game|pause`, for example `http://localhost:5173/?style=clay&view=game`.

Screenshots of each style (title, game and pause, top to bottom) are in `sheets/`.

| Style | Look |
| --- | --- |
| `blueprint` | Blueprint Workshop: white linework on drafting paper, hand lettering |
| `paper` | Papercraft Diorama: layered cut paper, warm pastels, taped cards |
| `clay` | Candy Clay Toybox: squishy rounded clay, candy colours, googly eyes |
