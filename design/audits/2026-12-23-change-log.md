# Stress test, Dec 23: change log

Ten maps: The Small Hours, Vital Signs, KAPOW, Red-Eye, Tray Tables Up, Cleanup on Aisle Nine, Guest Star,
Sixteen Sunrises, Slug Crossing and Worst in Show.

Every change is below: what it was, what it is now, why, and how to get the old behavior back. The version
from just before all of this is commit `012b660`, and every map has its own commit after it, so there are
three ways back:

- one line: copy the "Before" value back in
- one file: `git checkout 012b660 -- <file>` (then take out anything else that uses it)
- one map: `git log --oneline -- client/maps/<map>` and `git revert` that commit

No puzzle, answer, clue, timer, player count or difficulty was changed.

## Every map (engine)

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| E1 | Carried things show in your hands | Only a line of text said what you had | The thing itself is at the lower right of your view, and in front of teammates who carry something | You couldn't see what you or a friend was holding | Take the `heldBy` line out of a map's `client.js` (that map only), or the `updateHeld(dt)` call out of `client/main.js` (all). Code: `client/held-view.js` |
| E2 | How a held thing is turned | – | `userData.hold = [x, y, z]` on a model turns it to its good side | Some would show their backs | Delete the `hold` line |
| E3 | Moving things push you aside | You walked straight through trucks, trains, gurneys and slugs | They shoulder you out of the way, never through a wall, and you can stand on top | Walk-through objects | Take the `movers` line out of that map's `client.js`. Code: `nudge()` in `client/movement.js`, called in `client/movement-browser.js` |

Tests added: `test/held-view.test.js`, and one in `test/movement.test.js`.

## The Small Hours

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| SH1 | Clay lumps on the desk (`world.js`, `lump-1..3`) | In a row at x −13.3, z −7.6, −6.7, −5.8 | (−13.22, −7.68), (−14.16, −7.72), (−13.3, −5.5) | The middle lump was behind the press and couldn't be picked up | Put the row back |
| SH2 | Toy train | Walk-through while running | Pushes you off the track; a parked train is as before | E3 | `movers` in `client.js` |
| SH3 | Held things | Text only | Shown in hand; gull, horse and dresser turned to face you | E1 | `heldBy`, `hold` in `client.js` |

## Vital Signs

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| VS1 | Floor and wall pictures (`textures.js`) | Small, flat pictures that looked blurry up close | Marbled linoleum and beveled tiles, 3 to 6 times sharper | Looked plainer than the props | Old `drawFloor`, `drawWall`, and sizes in `world.js` |
| VS2 | Wall rail | Its height moved with each piece of wall | One height everywhere | Rail didn't line up over doors | `meterUV` lines in `box()` |
| VS3 | Cupboards, tables, computer casing, lead wall | One flat color each | Doors, drawers, vents, rivets (`cabinet`, `steelbox`, `casing`, `leadwall`) | Visual upgrade | Old materials: `mint`, `chrome`, `navy`, `enamel`, `lead` |
| VS4 | Heart chambers | Flat blue and red | Muscle and vessels painted on | Visual upgrade | `heartBlue` '#9fb6e6', `heartRed` '#e06a66' |
| VS5 | Lamps | Strength 5; enamel pure white, roughness 0.3 | 3.9; '#e6e3d8', 0.42 | White things glared | Those values in `world.js` |
| VS6 | Heart lamps | 0.3 m under the ceiling | 0.6 m | Burned-out spots on the ceiling | `HC - 0.3` |
| VS7 | Windows | Plain gray gradient | Foggy pines, with window bars | Visual upgrade | Old `fog` material |
| VS8 | Empty light box | Nearly black | Milky panel that says NO FILM | Looked broken | `blank` in `drawFilm` |
| VS9 | People | Plain | Clothes, hair, hands; Lucy's cast sits on her arm | Visual upgrade, the cast floated | `dress(...)` call |
| VS10 | New furnishings (`decor.js`) | – | Posters, linen cart, water cooler, bench, wheelchair, extinguisher, plants, vending machine front, film processor, sink, X-ray fittings, TV. Big ones are solid | Rooms looked bare | `furnish(...)` call |
| VS11 | Opal and the gurney at the end | Walk-through | Push you aside | E3 | `movers` in `client.js` |

## KAPOW

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| K1 | Panel walls (`streets.js`) | The same dot pattern inside and nothing outside | Painted scenes inside, building fronts on the street side | Streets looked unfinished | `paint(...)` block in `world.js` |
| K2 | Horizon | Empty | Skyline all round | Visual upgrade | Block by `drawSkyline` |
| K3 | Street furniture | – | Solid, away from every path | Visual upgrade | `furnish(...)` call |
| K4 | SHHH-PROOF sign | Floated, blank from behind | On a post, readable from both sides | Floating object | Old `sign(...)` line |
| K5 | Back of the big dial | Blank | OTHER SIDE! DIAL FACES THE GATE | People stood behind it | `pic(...)` line after the dial |
| K6 | Ladder truck | Walk-through | Pushes you aside | E3 | `movers` in `client.js` |

## Red-Eye

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| RE1 | Open floor hatches | A black square lying on the carpet | A real hole with a shaft | Looked painted on | `floorWithHatches`, and the old `m.holeFwd`, `m.holeAft` planes |
| RE2 | Carpet and hold floor pattern | Restarted on each piece | Runs on across pieces | Needed for RE1 | `floor()` |
| RE3 | Holds | Flat gray | Quilted lining, tread plate, roller tracks, planked crates, racks, cable looms | Subpar next to the cabin | `HOLDWALL`, `HOLDFLOOR`, `planks` |
| RE4 | Exit, lavatory and galley fronts | Blank panels | Printed doors, ovens, carts | Visual upgrade | `drawExit`, `drawLav`, `furnish(...)` |
| RE5 | LAV signs | Height 1.75, over the new door picture | 2.06 | Overlap | That number |
| RE6 | Seat backs | Bare | Screen, tray and pocket | Visual upgrade | `back(...)` lines |
| RE7 | Fuel panel | 0.048 under the ceiling | 0.056 | Flicker against the new overhead panel | That number |
| RE8 | Scorch mark | A dark squashed ball | A soot stain on the wall | Looked like an object to pick up | Old `bk(G.sphere…)` line |
| RE9 | Approach chart and key card | Blank | Printed, no answers on them | Blank in hand | `drawChartFace`, `drawKeyCard` |

## Tray Tables Up

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| TT1 | Galley lamps | Height 1.65, strength 2.6 | 2.12, 2.3 | A bare light at eye level, with glare | Those values |
| TT2 | Bags | Plain boxes | Suitcases, backpacks, a guitar case; same sizes and colors | Visual upgrade | `luggage(...)` calls |
| TT3 | Passengers | A tan oval for a face | Eyes, cheeks, mouth, arms | Visual upgrade | Old `face` line |
| TT4 | Galleys (`decor.js`) | Bare | Cupboards, chiller, boiler, coffee maker, flight-deck door, door humps, handset cradle | Visual upgrade | `furnish(...)` call |
| TT5 | Jump seats | Blue slabs at 0.9 to 1.5 m | Folded seats, solid from 0.32 to 1.14 m | Floated on the wall | Old `bbox` and `stop` lines |
| TT6 | Cart price card, tablet | Very bright | Toned down | Hard to read under the lamp | `material.color` lines |
| TT7 | Seat backs | Bare | Pocket, latch, safety card | Visual upgrade | Line in the seat loop |
| TT8 | Seat search box (`client.js`) | 4 px too wide for its panel | Fits | Sideways scrollbar | `margin:4px 0` |

## Cleanup on Aisle Nine

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| A1 | Steel strip over the back doors | Level with the wall's underside | 6 mm lower | Flicker | `h - 0.006` |
| A2 | Sky | A flat picture with visible ends | Curves round, with a lid; parking lot is wider to match | You could see past the edge | Old `PlaneGeometry(190, 46)` line |
| A3 | Break room, office, stockroom (`backrooms.js`) | Bare walls | Paneling, notice board, aprons, pictures, pipes, bookcase and hand truck (both solid) | Subpar next to the shop | `furnish(...)` call, and the old `kick` line |
| A4 | OUR FIRST SALE plaque | Under the receipt, 1.06 m | Over it, 2.61 m | It ran into the new paneling | That number |
| A5 | Product search box | 4 px too wide | Fits | As TT8 | `margin:4px 0` |

## Guest Star

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| GS1 | Book on its stand | Blank pages | A drawing, handwriting and a ribbon (not a clue) | Looked unfinished | `page` lines |
| GS2 | Instrument workbench | Bare | Rolled charts, ruler, pens | Visual upgrade | `bake(...)` lines after the bench |
| GS3 | Teammates' tiles, pieces, lamps | Invisible | In their hands. Your own tile is drawn as before | E1 | `heldBy` |

## Sixteen Sunrises

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| SS1 | Crew cards | Text only | In hand | E1 | `heldBy` |
| SS2 | Window glass (`world.js`) | Its edges touched the frame | 1 cm smaller all round | Possible flicker along the frame | `u0 + 0.01` and so on in the window line |

## Slug Crossing

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| SC1 | Gerald | Walk-through | You step round him or hop over | E3 | `movers` |
| SC2 | Teammates' signs and planks | Invisible | In their hands | E1 | `heldBy` |

## Worst in Show

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| W1 | Red pillars, tree, presents, sleeves, audience | Walk-through, in part or in full | Solid. Ones that appear later turn solid once you're clear of them | Walk-through objects | `solid(...)` calls, `soft` and `softSolids` in `client.js` |
| W2 | Washing machine | Flat sides | Panels, feet, hoses, soap | Visual upgrade | `drawPanel` and the lines after it |
| W3 | Cocoa counter | Plain front | Decorated | Visual upgrade | Line in `world.js` |
| W4 | Steam | 16 puffs, size 0.3, opacity 0.5 | 24, 0.2, 0.24 | Looked like floating balls | Those values |
| W5 | Teammates' presents and bulbs | Invisible | In their hands | E1 | `heldBy` |

## The for-review list, built

All four were approved the same day.

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| R1 | The Small Hours: putting things down | Away from the desk, floor and bed, a thing flew back to its place | It stays where you put it: shelves, the dolls' house, anywhere level with room for it. If nothing fits, you keep it (or it goes back, if its own place is within reach). Not on the train line, in the elevator's shaft or on the chest lid | Felt wrong | `setDown()` in `client.js`, and the `set` case in `put()` in `rules.js` |
| R2 | The Small Hours: Ask Pip (H) | Hints only | Also says where things have been left | So nobody loses a piece up on a shelf | `about` and `whereLies` in `client.js` |
| R3 | Cleanup on Aisle Nine: shutter | 2.6 m wide, half of it blocked by the pallets next to it | 1.7 m wide, exactly the ribbon pallet's lane, so it's always clear once that pallet is out. The puzzle and its answer did not have to change | Doors should be fully walkable | `DOORWAYS.shutter` in `data.js` (was `[4.7, 7.3, 3]`), and the sign (was 1.9 by 0.8) in `world.js` |
| R4 | Sixteen Sunrises: flying into something slim | Stopped you dead | You slide round it, up to about a meter. Walls still stop you | The truss was a trap | `slipPast()` in `client/movement.js` |
| R5 | Golden Hour, Player Two, Drawn In, Paper Moon, Hollow Pine, Ink & Tide, Nightbloom, Many Hands, Songlight | What you carried was text only | It shows in your hands | As E1 | `heldBy` in each `client.js` |
| R6 | Dead Heat | The same | Your dusting brush shows | As E1. The Vanishing Act has nothing to carry | `heldBy` in `client.js` |
| R7 | Golden Hour: record sleeves | Plain colored squares | A picture, the title and the artist | Blank in hand | `sleeveTexture` |
| R8 | Held things keep up with changes (`held-view.js`) | A copy made once | Fresh ink, a removed part and so on show right away | Needed by R5 | `sync()` |

## Found by playing start to finish

Every map in the list above that changed was then played from the first minute to the ending by scripted players.

| # | What | Before | Now | Why | To undo |
|---|---|---|---|---|---|
| P1 | Golden Hour: the BASS tape in the open case | Only the thin tape itself could be taken, and the case around it got in the way | E on the open case takes the tape | Fiddly to aim at | `bass-case` in `client.js` (prompt and `interact`) |
| P2 | The Small Hours: Pip on the desk | The zoetrope's invisible touch box reached past it and covered Pip from the front | The box is no wider than the drum, and every part of the zoetrope itself can be used | Pip couldn't be picked up from the front of the desk | the zoetrope's `hitBox` and `touch` lines in `world.js` |
| P3 | The Small Hours: the pillow | On a slow computer you could land on it without bouncing | It catches you a little higher up, so it always bounces you | The pillow became solid in an earlier pass | the bounce window (`BED.top + 1.25`, was `0.8`) in `client.js` |

## What was checked

- **Scripts, every stage of all ten maps:** flicker, solid things you can't see and things you can walk through. On eight of them
  also gaps to fall through, spots you get stuck in, and what you can reach. Slug Crossing (hills) and Sixteen Sunrises
  (weightless) don't suit those last checks, so they had real key-press walks and flights instead.
- **Pictures** of all ten maps, looked at one by one. Not every corner of every stage.
- **Doorways** in Vital Signs, KAPOW and Aisle Nine: fully walkable once open.
- **Carrying:** things in hand on all ten maps; picking up and setting down in Vital Signs, Tray Tables Up, Aisle Nine, KAPOW and The Small Hours.
- **Random play** against the rules, two rounds on each map. Panels at small window sizes.
- **Restart level** on all ten maps. **Joining late** on all ten.
- **Leaving while carrying something:** Vital Signs, Guest Star, Slug Crossing, Worst in Show and Sixteen Sunrises.

Not checked: a real graphics card, a full playthrough with real people, and changing maps with friends already in the room
(it was tried alone, on two pairs of maps).
