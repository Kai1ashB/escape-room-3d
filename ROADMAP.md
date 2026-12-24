# Roadmap

What's planned next, in rough order. Check items off as they land.

## Design rules

- **Friendly, never creepy or scary.** No horror, jump scares, gore, dark threatening spaces or unsettling audio. Puzzles should feel clever and cozy, not tense.
- **At least 60 fps for every player.** The game draws once per screen refresh, so faster screens (120, 144 Hz) get smoother play. Graphics **Auto** lowers quality (bloom, resolution, shadows) on computers that can't keep 60. Each new map is checked against this on a real mid-range laptop. Audio only needs position updates at 30 Hz or more (sound itself runs on the browser's audio thread).
- **No two maps alike, in any aspect (must check before building).** Every new map design is checked against every existing map for layout (shape, split or shared start, how areas open up), puzzle types and mechanics, story and goal, timer, setting, era, weather, props and set pieces, and player count and difficulty. If any of these is too close to an earlier map, change it before building. Each design doc in `design/maps/` ends with a **Uniqueness check** table, one row per existing map, saying what could look alike and why it isn't.
- One main theme across all menus and the HUD: **Sunset Lo-fi** (frosted glass, sunset gradients, soft glow). Each map can have its own look for its 3D room; the explored looks are in `design/styles/`, sorted into `used/` and `unused/`.

## Now

- [x] **Explore visual styles**: eight looks prototyped (blueprint, papercraft, candy clay, pixel retrotech, rustic adventure, comic pop, sunset lo-fi, atomic lounge).
- [x] **Five more styles** for the next maps: Nouveau Glass (first sketched as Chapel Glass), Ukiyo-e Woodblock, Film Noir, Abyssal Bioluminescence and Art Deco Gilt (`design/styles/`).
- [x] **Blob characters with personality**, drawn in each map's look (the Sunset Lo-fi blob for now: faceted, line eyes, pink headphones). A bouncy hop when walking, a goofy wobble when sprinting, blinking, crouch squash, and a mouth that moves while talking on voice chat.
- [x] **One accessory per player**: scarf, monocle, glasses, shades, bow tie, bandana, mustache, top hat, bow, flower, sprout, medal or blush, picked with a live preview in the lobby or pause menu.
- [x] **Sunset Lo-fi as the main theme** everywhere: title screen, lobby, pause menu, HUD, keypad and chat, plus the current room (sunset window, string lights, neon sign). Graphics setting (Auto, High or Low) and an optional frame-rate counter in the pause menu.
- [x] **Title screen** shows **Multiplayer Escape Rooms**, with **by Kai1ashB** underneath.
- [x] **First map: Golden Hour** (2 to 6 players, difficulty 8/10, about 45 minutes for a good team). Design in `design/maps/01-golden-hour.md`.
- [ ] Playtest Golden Hour with real teams: time each act, tune clues, check the 8/10 rating.
- [x] **Second map: Player Two** (2 to 6 players, difficulty 7/10, about 45 minutes), in the Pixel Retrotech look. Design in `design/maps/02-player-two.md`.
- [ ] Playtest Player Two with real teams: time each act, tune clues, check the 7/10 rating.
- [x] **Third map: Drawn In** (2 to 6 players, difficulty 5/10, about 40 minutes), in the Blueprint look. Design in `design/maps/03-drawn-in.md`.
- [ ] Playtest Drawn In with real teams: time each act, tune clues, check the 5/10 rating.
- [x] **Fourth map: Paper Moon** (1 to 4 players, difficulty 4.5/10, about 35 minutes), the first solo map, in the Papercraft look. Design in `design/maps/04-paper-moon.md`.
- [ ] Playtest Paper Moon solo and in pairs: check the 4.5/10 rating (lowered from 6: it played easier than Drawn In).
- [x] **Fifth map: Hollow Pine** (3 to 8 players, difficulty 8.5/10, about 55 minutes), in a worn Rustic Cabin look. Design in `design/maps/05-hollow-pine.md`.
- [ ] Playtest Hollow Pine with teams of 3 and of 6 to 8: time each act, check the 8.5/10 rating.
- [x] **Sixth map: Ink & Tide** (3 to 8 players, difficulty 8/10, about 50 minutes), in the Ukiyo-e Woodblock look. Design in `design/maps/06-ink-and-tide.md`.
- [ ] Playtest Ink & Tide with teams of 3 and of 6 to 8: time each act and the four-pass print, check the 8/10 rating.
- [x] **Seventh map: Small Hours** (1 to 6 players, difficulty 7/10, about 40 minutes), in a polished Candy Clay look. Design in `design/maps/07-small-hours.md`.
- [ ] Playtest Small Hours solo and with teams of 3 to 6: time each act and the Good-Night Machine, check the 7/10 rating.
- [x] **Eighth map: Nightbloom** (2 to 8 players, difficulty 9/10, about 70 minutes), the largest map, played in the dark with flashlights, in the Nouveau Glass look. Design in `design/maps/08-nightbloom.md`.
- [ ] Playtest Nightbloom with teams of 2, of 4 and of 6 to 8: time each act, check the 9/10 rating and that the panes and the kiln's beams are easy enough to line up.
- [x] **Ninth map: Dead Heat** (2 to 4 players, difficulty 6/10, about 45 minutes), a 1951 hotel whodunit: name the culprit, the weapon and the time, in the Film Noir look. Design in `design/maps/09-dead-heat.md`.
- [ ] Playtest Dead Heat with 2, 3 and 4 detectives: check the statements split fairly and the 6/10 rating.
- [x] **Tenth map: The Vanishing Act** (3 to 6 players, difficulty 6.5/10, about 48 minutes), a 1931 London matinee magic show seen from underneath: the volunteers bring off Mirabel's vanishing act themselves, in the Art Deco Gilt look. Design in `design/maps/10-the-vanishing-act.md`.
- [ ] Playtest The Vanishing Act with 3, 4 and 6 volunteers: time the 12 tricks, check the trunks and the star picture are fair, and the 6.5/10 rating (it was 7.5 until the first playtest).
- [x] **Eleventh map: Many Hands** (4 to 10 players, difficulty 8/10, about 60 minutes), a sunlit jungle ruin in 1972: Win Marlowe's return to the Gift Box she opened as a girl, in the Sunlit Ruins look. Rooms now hold up to 10 players, with two new characters (Cocoa and Slate). Design in `design/maps/11-many-hands.md`.
- [ ] Playtest Many Hands with 4, 7 and 10 explorers: time it against the three o'clock rain, check the monkeys' nooks read clearly, the water marks are fair, and the 8/10 rating.
- [x] **Twelfth map: Songlight** (exactly 2 players, difficulty 5.5/10, about 40 minutes), a sea-floor research station on Dark Night, 1997: wake glowing creatures to see by and record Mira the humpback's song, in the Abyssal Bioluminescence look. The lobby shows "exactly 2 players" for maps with one fixed size. Design in `design/maps/12-songlight.md`.
- [ ] Playtest Songlight with two people: check the reef is dark but never frustrating, the sonar guidance is fun, the finale's glow timings (30, 30 and 12 seconds, and humming again restarts an anemone's glow) are fair, and the 5.5/10 rating.
- [x] **Thirteenth map: Vital Signs** (2 to 6 players, difficulty 8.5/10, about 55 minutes), a 1961 hospital night shift in fog: the volunteers get the delivery room ready for Rosa Delgado's baby, using real (simple) medical skills, in the Atomic Clinic look. Design in `design/maps/13-vital-signs.md`.
- [ ] Playtest Vital Signs with 2, 4 and 6 volunteers: check the pulse and blood-pressure round is fair for people with no medical background, the X-ray and teddy surgery, Harold the Heart's lever timing, and the 8.5/10 rating.
- [x] **Fourteenth map: Kapow!** (2 to 6 players, difficulty 7/10, about 45 minutes), a comic page come to life: the sidekicks put Bright City's stolen sound effects back where they belong and help the Mighty Marigold KAPOW Professor Hush's Hush-O-Matic, in the Comic Pop look. Design in `design/maps/14-kapow.md`.
- [ ] Playtest Kapow! with 2, 4 and 6 sidekicks: check the swaps read clearly (every thing sounds like what it wears), the trampoline bounce and the ladder climb, the rebus and the wordless strip, and the 7/10 rating.
- [x] **Fifteenth map: Red-Eye** (4 to 10 players, difficulty 10/10, about 90 minutes), a night flight over the North Atlantic in a storm: both pilots are out cold, and the volunteers from economy get Aurora 88 down on Kestrel Island, in the Jet Cabin look. Design in `design/maps/15-red-eye.md`.
- [ ] Playtest Red-Eye with 4, 7 and 10 volunteers: check the breaker wall's trips are fair, the ADF bearings and the chart fix, the two-person gear pull, the fuel clock (90 minutes, faster while it leaks), and the 10/10 rating.
- [x] **Sixteenth map: Tray Tables Up** (2 to 6 players, difficulty 6.5/10, about 45 minutes), a sunny morning flight to the Larkspur Islands: the players are the cabin crew, looking after a full cabin (bins, doors, special meals, duty-free change, the bumps, a lost toy puffin, a jammed lavatory, a secret 90th birthday, the cabin check), in the new Sky Crew look. Design in `design/maps/16-tray-tables-up.md`.
- [ ] Playtest Tray Tables Up with 2, 4 and 6 crew: check the bin packing isn't fiddly, the two-person door cross-checks with only two players, the cart can't trap anyone, the bumps' 90 seconds, and the 6.5/10 rating.
- [x] **Seventeenth map: Cleanup on Aisle Nine** (5 to 10 players, difficulty 9/10, about 90 minutes), opening day at a giant grocery store in 2004: nine departments to get ready in three parallel chains (signs, barcodes, prices; Duke the floor scrubber, pallets, the can pyramid; freezer frost, four ovens, blind cheese tasting), then a rush drill at the checkouts and one very particular first sale, in the new Corner Supermarket look. Design in `design/maps/17-aisle-nine.md`.
- [x] **Eighteenth map: Guest Star** (3 to 8 players, difficulty 8/10, about 90 minutes), a tilemaker's storybook house that opens like a flower for a comet in 1456: a star floor you complete by standing in it, seven rooms in any order (three rings, a tile panel, a brass scribe, quarrelsome game pieces, two shadows from one pile, threads through the walls, family years), then floors that turn under your feet and a roof of eight petals, in the new Starry Tilework look. The setting is invented: no real country or religion. Design in `design/maps/18-guest-star.md`.
- [ ] Playtest Guest Star with 3, 5 and 8 players: the 8/10 rating, whether the quarter-turn star floor is clear, the chained floor wheels, and the 90 minutes.
- [x] **Nineteenth map: Sixteen Sunrises** (3 to 10 players, difficulty 9.5/10, about 100 minutes), a space station that has dozed off with its designer on the way: a weightless Hub with twelve modules on three decks, power for only a few at a time, six systems in any order (beds on every wall, a tumbled sky, gliding crates, a bean behind three windows, a wire over a truss, a call spread over twelve speakers), then everybody balances the station and catches a capsule with the arm. Adds floating to the engine.
- [x] **Twentieth map: Slug Crossing** (1 to 5 players, difficulty 6.5/10, about 45 minutes), a redwood forest on the morning after a storm in April 1983, with a school bus due at noon: trail strips matched to contour lines, spun signposts, footprints read from bottom to top, tree cores dated ring by ring, a plant key, a boardwalk of two lanes, ropes that only look knotted, a banana slug who follows his stomach, and a canopy walk with marks only birds can see. Adds hills to the engine. In the new Old Growth look. Design in `design/maps/20-slug-crossing.md`.
- [ ] Playtest Slug Crossing with 1, 3 and 5 players: the 6.5/10 rating, whether the contour strips are clear, the rope loops, Gerald's breakfast, and the 45 minutes.
- [x] **Twenty-first map: Worst in Show** (3 to 7 players, difficulty 7.5/10, about 60 minutes), an ugly sweater contest in December 1976, in a hall that's knitted and slowly coming undone: odd mittens, a skein that takes three, a hot wash, dead bulbs, a present swap, a picture knitted from shouted counts, judges with secret weaknesses, and a runway where the whole team strikes the same pose. In the Ugly Sweater look. Design in `design/maps/21-worst-in-show.md`.
- [ ] Playtest Worst in Show with 3, 5 and 7 players: the 7.5/10 rating, the skein's three seconds, whether shouting the counts is fun, the judges' two weaknesses, the runway, and the 60 minutes.
- [x] **Twenty-second map: Wing It** (exactly 2 players, difficulty 7/10, about 50 minutes), a bird rehabilitation center in Kansas on the morning everybody goes home: look-alikes told apart by habit, songs under towels, a quail who only moves when nobody looks, a pecking order sorted by duels, a hawk flown glove to glove through hoops, and a run down the meadow with two cranes. In the Soft Landing look. Design in `design/maps/22-wing-it.md`.
- [ ] Playtest Wing It with a few pairs: the 7/10 rating, Violet, lining up the hoops, the crane run, and the 50 minutes.
- [x] **Twenty-third map: Take With Tea** (2 to 6 players, difficulty 8.5/10, about 65 minutes), an 1886 parlor with a laboratory behind the books and an employer who is a teapot: calling cards, four engines that each keep a hidden rule, potions with a price, walls that turn, last night's order read off four rings, a brew run backward, and a visitor who must find nothing but a parlor. In the Gaslight Alchemy look. Design in `design/maps/23-take-with-tea.md`.
- [ ] Playtest Take With Tea with 2, 4 and 6 players: the 8.5/10 rating, whether the table of engines is fun to fill in, the last-night puzzle, Lady Pym's visits, and the 65 minutes.
- [x] **Twenty-fourth map: Afterimage** (4 to 8 players, difficulty 9.5/10, about 75 minutes), one loud, warm, rainy night in 2088: walk Amble, a crossing guard robot, home out of a tower before midnight. Everybody's coat records eight seconds of what they do and plays it back as an afterimage with weight. A street of signs that says something with letters missing, a bridge that needs more people than you have, eyes with bad habits, drones on a grid, a freight lift, gates that can't count, a robot test, a ring of lights danced with yourselves, a link too hot to hold, and a crosswalk in the sky. In the Neon Rain look, made louder for it. Design in `design/maps/24-afterimage.md`.
- [ ] Playtest Afterimage with 4, 6 and 8 players: the 9.5/10 rating, whether recording yourself is clear from Nana's note alone, the Hall of Eyes, the ring, the heat of the link, and the 75 minutes.
- [x] **Twenty-fifth map: The Long Time-Out** (1 to 4 players, difficulty 7/10, about 50 minutes), a basketball map: a town's big game has been in time-out since 1962, four seconds from the end, because the lights went out and nobody could agree how things stood. Balls you really throw, bounce and dribble. Five shirts for five names by a real rule of the game, a sock through a laundry hoop, bleachers that slide in and out, a referee who only speaks in signals, a scoreboard that only counts baskets, the old ball down from the roof and pumped to a legal bounce, a play pieced together over a car phone, and then the last four seconds, in front of everybody. In the new Rookie Card look. Design in `design/maps/25-the-long-time-out.md`.
- [ ] Playtest The Long Time-Out alone, with 2 and with 4 players: the 7/10 rating, how throwing feels, the way up the bleachers, scoring the old score, the last four seconds, and the 50 minutes.
- [ ] Playtest Sixteen Sunrises with 3, 6 and 10 players: the 9.5/10 rating, whether floating feels good, the crossed gauges, the wire, and the 100 minutes.
- [ ] Playtest Cleanup on Aisle Nine with 5, 7 and 10 players: check that everybody always has something to do, that steering Duke in 78 moves is fun rather than fiddly, the pallets, the 210-second rush drill, and the 9/10 rating.
- [ ] **Waiting on the owner's playtests** (parked for now, coming back to them later): Ink & Tide, Small Hours and The Vanishing Act.
- [x] Fix text spilling out of its boxes on the main page (the lobby) when Songlight is selected and the page takes the Abyssal Bioluminescence look (`client/looks/abyss.css`: the wide Syne headings and the pill-shaped chips and buttons).
- [x] **Third-person view**: pause menu → View. First person stays the default; the camera sits over your shoulder and aims where the crosshair does, so play is the same.

## Next

- [ ] **To discuss: keep the source private.** The game stays free to play, but the code isn't browsable. Plan on the table: a private source repo plus a public repo that only holds the built game (GitHub Pages stays free for public repos, so no Pro needed after graduation).
- [ ] **Settings panel before playing**, optional: name, character, mouse sensitivity and invert, audio volumes, voice chat, controls, fullscreen. The same settings stay reachable from the pause menu.
- [ ] **Lobby flow**
  - [ ] Choose: create a room, join with a code, or open a shared link.
  - [ ] The creator gets the room code and a **Copy invite link** button in the lobby.
  - [ ] A waiting room before the game: who's in, their characters, and a **Ready** toggle for each player.
  - [ ] The game only starts when enough players have joined **and** everyone is ready.
- [ ] **Map selection**
  - [x] A scrollable map list in the lobby (Golden Hour, Player Two, Drawn In, Paper Moon, Hollow Pine, Ink & Tide, Small Hours, Nightbloom, Dead Heat, The Vanishing Act, Many Hands, Songlight, Vital Signs, Kapow!, Red-Eye, Tray Tables Up, Cleanup on Aisle Nine, Guest Star, Sixteen Sunrises, Slug Crossing, Worst in Show, Wing It, Take With Tea, Afterimage, The Long Time-Out and the Practice Room so far); clicking a map shows its look at once, with a picture of the map behind the lobby (no map is built until a game starts, so browsing is instant). More maps to come.
  - [x] Each map has its own minimum (and maximum) player count; some maps are playable solo.
  - [x] Each map shows a **difficulty rating** out of 10 and a rough time for a good team.
  - [ ] The lobby shows whether the chosen map can start with the current players.
  - [ ] Each map gets its own look from the explored styles. Done: Sunset Lo-fi (Golden Hour, Practice Room), Pixel Retrotech (Player Two: the page theme, pixel fonts, pixelated rendering and blocky characters), Blueprint (Drawn In: the drafting-sheet page theme, hand lettering, flat unlit linework and outlined capsule figures), Papercraft Diorama (Paper Moon), Rustic (Hollow Pine), Ukiyo-e Woodblock (Ink & Tide), Candy Clay Toybox (Small Hours), Nouveau Glass (Nightbloom), Film Noir (Dead Heat), Art Deco Gilt (The Vanishing Act), Sunlit Ruins (Many Hands), Abyssal Bioluminescence (Songlight), Atomic Clinic (Vital Signs), Comic Pop (Kapow!), Jet Cabin (Red-Eye), Sky Crew (Tray Tables Up), Corner Supermarket (Cleanup on Aisle Nine), Starry Tilework (Guest Star), Quiet Orbit (Sixteen Sunrises), Old Growth (Slug Crossing), Ugly Sweater (Worst in Show), Soft Landing (Wing It), Gaslight Alchemy (Take With Tea), Neon Rain (Afterimage), Rookie Card (The Long Time-Out). Still to use: Atomic Lounge, Illuminated Page, High Noon Letterpress.

## Later

- [x] **Flashlights in the game** for the dark looks (first used by Nightbloom; Songlight, the Abyssal Bioluminescence map, chose living light instead): F toggles your own beam, everyone sees each other's cone, colored glass tints a beam, and a map can hide clues that only show under a beam (`client/flashlights.js`).

- [ ] Measure frame rates on real computers (a mid-range laptop, an integrated-graphics laptop, a gaming PC) and keep each map's budget: draw calls, lights, shadow size.

- [x] **Six more styles** for later maps (Starry Tilework is now Guest Star's, Quiet Orbit is Sixteen Sunrises', Gaslight Alchemy is Take With Tea's and Neon Rain is Afterimage's): Gaslight Alchemy, Illuminated Page, Starry Tilework, Neon Rain, Quiet Orbit and High Noon Letterpress (`design/styles/unused/`).
- [x] **Three more styles** for later maps (Old Growth is now Slug Crossing's, Ugly Sweater is Worst in Show's and Soft Landing is Wing It's): Old Growth (redwood wilderness), Soft Landing (bird rehabilitation center) and Ugly Sweater (a knitted December evening) (`design/styles/unused/`).
- [ ] Keep exploring more visual styles for future maps.
- [ ] Keep each new map distinct from the earlier maps in every aspect (see the design rule above and each design doc's Uniqueness check).
- [ ] More character customization (beyond the one accessory).
- [x] Emotes: 1 to 8 (or the G bar) make your blob wave, dance, cheer, laugh, love, shrug, give a thumbs up or snooze, with a bubble over its head that suits the map's look.
- [x] The character picker (lobby and pause menu) shows the figures in the look of the map being browsed or played.
- [ ] Room exits and more solid objects (only the desk is solid today; the opened door doesn't lead anywhere yet).
- [ ] Puzzles that use the new mechanics: jumping to reach high places, crouching under things, sound clues, talking over voice chat.
- [ ] Host migration, so a room survives its host leaving.
- [ ] Test play across different home networks; add a dedicated relay (TURN) server if some players can't connect.
- [ ] Tune the synthesized sounds by ear.
