# Style exploration

Prototype for comparing visual directions for the game. Every style renders the same room (door, keypad, desk, shelf, crates, key, clue painting, three players) and the same three screens: the title screen, the in-game HUD, and the pause menu.

```bash
cd design/style-explore
npm install
npx vite
```

Then open `?style=<name>&view=title|game|pause`, for example `http://localhost:5173/?style=clay&view=game`.

Screenshots of each style (title, game and pause, top to bottom) are in `design/styles/`, sorted into `used/` and `unused/`. To retake them, serve a build on port 4300 (`npx vite build --outDir dist && npx vite preview --outDir dist --port 4300`), then run `node shoot.cjs pixel,rustic` and `python3 sheets.py pixel,rustic`.

The first three styles live in `main.js`; the rest each have a module in `looks/` with their UI theme in `looks.css`. The newest nine share `looks/kit.js` (the plain room, the props and the players).

| Style | Look |
| --- | --- |
| `blueprint` | Blueprint Workshop: white linework on drafting paper, hand lettering |
| `paper` | Papercraft Diorama: layered cut paper, warm pastels, taped cards |
| `clay` | Candy Clay Toybox: squishy rounded clay, candy colors, googly eyes |
| `pixel` | Pixel Retrotech: 8-bit computer lab, quarter-resolution render, blocky players, scanlines |
| `rustic` | Rustic Adventure: sunny log lodge, treasure-map clue, brass lock, explorer hats |
| `comic` | Comic Pop: ink outlines, halftone dots, speech bubbles, bold primaries |
| `dusk` | Sunset Lo-fi: golden-hour room, string lights, neon clue, players in headphones |
| `atomic` | Atomic Lounge: retro space-age, boomerang wallpaper, porthole planet, bubble helmets |
| `clinic` | Atomic Clinic: the Atomic Lounge as a 1960s space-age hospital. Mint tile and checkerboard lino, chrome fittings, an X-ray light box, a round surgical lamp, an exam table on atomic legs, a boomerang-print privacy curtain, an eye chart carrying the clue; players in scrubs and masks with a head mirror, nurse's cap or scrub cap. Patient-chart cards on a clipboard, capsule buttons, a wristband room tag, a heartbeat line under the headings |
| `glass` | Nouveau Glass: an Art Nouveau glass atelier after dark, teal tiles and a mosaic floor, botanical leaded panes (irises, a dragonfly) that cast colored pools on the floor, a dragonfly lamp, faceted jewel players carrying flashlights (F) |
| `woodblock` | Ukiyo-e Woodblock: flat printed color with heavy keylines, shoji screens, wave-pattern wall, hanging scroll clue |
| `noir` | Film Noir: black and white, venetian-blind stripes over a lamplit office, film grain, fedoras, typed case-file UI |
| `abyss` | Abyssal Bioluminescence: deep-sea dusk, caustics, softly glowing jellyfish and anemones (flat color, light bloom: they mark the dark without washing it out), marine snow, divers with dive flashlights (F) |
| `deco` | Art Deco Gilt: black lacquer and gold, marble chevron floor, sunburst panels, ring-collared porcelain players |
| `ruins` | Sunlit Ruins: an ancient temple hall from no real civilization, given back to the jungle. Warm sandstone blocks, a carved frieze of made-up glyphs, moss in the joints, vines through a broken roof, one big shaft of sunlight full of dust, turquoise inlay. Carved sandstone players painted in their own color, turquoise eyes, moss on top. Stone-tablet UI (Metamorphous, Marcellus) |
| `market` | Corner Supermarket: a bright neighborhood grocery after closing. Speckled vinyl with a green walkway stripe, fluorescent tubes, a gondola of made-up groceries, a freezer run, produce crates, a checkout with a belt, an aisle sign and a cart. Players in the shop's green apron with a name badge and paper cap. Shelf-label, price-tag and receipt UI (Rubik, Courier Prime) |
| `cabin` | Window Seat: a wide-body airliner cabin at cruising height on a bright morning. A curved fuselage with real window holes that let the sun in, cloud sea below, overhead bins, navy-and-tangerine livery, floor-path lights, an exit door, a drinks cart and a drop-down map screen. Players with a neck pillow and a sleep mask pushed up. Boarding-pass and cabin-sign UI (Barlow, Barlow Condensed) |
| `gaslight` | Gaslight Alchemy: 1886 parlor and secret potion lab |
| `scriptorium` | Illuminated Page: inside a medieval manuscript |
| `zellige` | Starry Tilework: an early sketch only (Guest Star uses a different, neutral storybook version) |
| `neon` | Neon Rain: a loud, wet city roof in 2088 under a hot pink sky, long coats with a line of light, and afterimages |
| `rookie` | Rookie Card: a small-town field house in January 1993, painted like a pack of trading cards |
| `postcard` | Linen Postcard: one small-town square in four different years, tinted by hand and printed on linen |
| `trace` | Golden Trace: a circuit board factory laid out like its own product |
| `reactor` | Cherenkov Blue: a very well-behaved reactor control room in 1974 |
| `mine` | Lamplight Lode: a cozy mine deep under a mountain |
| `coil` | Magnifying Transmitter: Nikola Tesla's laboratory in Colorado Springs, 1899 |
| `chess` | World Final: the last round of a chess championship in 1972 |
| `orbit` | Quiet Orbit: 2049 space station |
| `frontier` | High Noon Letterpress: 1880s desert railroad town |
| `forest` | Old Growth: a redwood wilderness on a misty morning after rain |
| `aviary` | Soft Landing: a bird rehabilitation center in a white timber barn |
| `knit` | Ugly Sweater: a December evening where everything is knitted |

### Flashlights for dark looks

`looks/flashlight.js` gives a look flashlights: your own beam rides with the camera (the only one that casts shadows), and every other player carries a flashlight with a faint cone, so you can see where they're pointing. F toggles yours; add `&flashlight=off` to the URL to see the room without. Nouveau Glass and Abyssal Bioluminescence use it, so they can stay dark without hiding everything. In the game this would be one on/off value per player over the network, and a map could hide clues that only show under a beam.
