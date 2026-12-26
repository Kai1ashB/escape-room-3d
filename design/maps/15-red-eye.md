# Map 15 · Red-Eye

| | |
|---|---|
| **Look** | Jet Cabin (`design/styles/used/jet-cabin.png`), taken into the night: a navy-and-tangerine wide-body cabin in night mode, cream walls, overhead bins, floor-path lights, and outside every window a storm over the Atlantic with lightning. The page theme is a boarding pass. Barlow Condensed lettering. |
| **Players** | 4 to 10 (minimum 4) |
| **Difficulty** | **10 / 10**, the hardest map in the game |
| **Time** | about 75 minutes for a team that's good at escape rooms; 90 to 110 for first-timers |
| **Size** | the biggest map: a double-deck airliner 58 m long on three levels (upper deck, main deck, two cargo holds) |
| **Status** | Built. |

> The hardest map, made for a big group that talks. Both pilots are out cold, the storm's still
> going, and nobody on board is a pilot. Everything you need to land the plane is somewhere on
> it: a key card in the galley, a tool in the avionics bay under the floor, an old navigator's
> charts in a suitcase in the hold, the approach chart in the captain's locked flight bag. Most
> of it has to be read in one place and done in another, two decks apart. It's tense, it's dark
> outside and the fuel is going down, but nobody is hurt and nothing is scary: the pilots are
> asleep on oxygen, breathing fine, and the plane can land itself if you give it what it needs.

## How it differs from the other maps

| | Story | Timer | Kinds of puzzle |
|---|---|---|---|
| **Red-Eye** | **land an airliner whose pilots are out cold** | **the fuel gauge, draining faster while a tank leaks** | **resetting circuit breakers from a chart two decks away, spotting a fuel leak in lightning flashes, crossfeed valve logic, a baggage manifest hunt, radio direction finding by Morse code, plotting a position fix, tuning a weather broadcast, programming an autoland, a timed two-person gear release, and everyone braced in a seat for the landing** |

It's the first map in the air, the first set in the present day (the night of Nov 21, 2025), the
first at night in a storm seen from inside something moving, the first for 10 at difficulty 10,
and the first built on **three stacked levels joined by a stair and two hatches**: you can't get
from the forward hold to the aft hold without climbing back up through the cabin.

## The story

**Aurora Air Flight 88**, the red-eye from Halifax to Lisbon, an Aurora A-900 double-decker
(registration N428AU) with 61 people on board, four hours out over the North Atlantic.

At 2:14 in the morning a bolt of lightning hits the nose. The cabin lights blink, the entertainment
screens go black, and a sharp electrical smell drifts out of the galley. Under the floor, in the
**avionics bay**, a bank of circuit breakers has popped and something has scorched; the fumes come
up through the vents into the cockpit. A few minutes later the purser, **Magdalena "Mags" Ferreira**,
finds both pilots, **Captain Adaeze Okafor** and **First Officer Dev Rao**, slumped over the
controls. They're breathing. She gets them onto oxygen and into the crew-rest bunks behind the
cockpit, where they sleep it off. They'll be fine, after a hospital and a runway.

The plane is flying itself on its standby autopilot, straight and level, into the storm. It doesn't
know where it is (the navigation computers took the hit), it can't land anywhere on its own, and
one of the wing tanks is leaking.

The PA crackles: "Ladies and gentlemen, this is your purser. I need volunteers at the front of the
plane. Now, please. Calmly." You're the volunteers: four to ten passengers who got up.

Mags runs the cabin and the interphone. She knows the airplane from the back, not the front:
"I can't fly it. But I know who on this plane knows things." **Winifred "Winnie" Hale**, 84, in
seat 2A, flew as a navigator in the 1960s, when airliners still crossed oceans with a sextant and a
radio compass. **Theo Nakamura**, 11, in the upper-deck lounge, has the *Spotter's Guide to the
A-900* and has read it four times. And **Pickle**, a corgi, is in her crate in the forward hold,
barking at the thunder.

The nearest runway is **Kestrel Island**, a small airfield on a rock in the Atlantic with one
runway, an instrument landing system and a lighthouse. The A-900 can land itself there (an
**autoland**) if somebody gives the autopilot what it needs: power to the right systems, a stopped
fuel leak, where the plane is and which way to turn, the runway's landing system, the gear down,
the flaps out, and everyone strapped in.

### The timer: the fuel

The HUD shows the fuel left, in minutes of flying: **90 minutes** at the strike, falling a minute a
minute, and faster (1.7 a minute) while the leak runs. Kestrel is about 35 minutes away once you
turn toward it. There's no failing: if the gauge reaches zero the A-900 is "on its reserve tanks"
and the end card says so. A good team lands with 20 to 30 minutes in hand.

### The mood

Night, storm, a dim cabin, the hum of engines, rain on the windows, a flash and a rumble every few
seconds, a seat-belt chime when it gets bumpy, passengers whispering, Pickle barking below. Tense.
Not frightening: there's no blood, no injury shown, nothing in the dark. The pilots are two people
asleep in bunks with oxygen masks on, snoring a little. The ending is a landing in the rain and a
cabin full of applause.

How it looks: a real wide-body at night. Curved walls and framed windows, big bins under a vaulted
ceiling with violet mood light and small stars, soft reading-lamp beams over whoever's awake, warm
galleys, a dark cockpit lit by its own panels with cloud tops rushing at the windscreen, steel and
bare bulbs below. Lamps are worked out once and painted onto the airplane, so it can have hundreds.

## The airplane (the map)

Units are meters; +x is the right (starboard) side, +z toward the tail, y up. The nose is at z -28.

```
UPPER DECK (floor 2.9)          cockpit · crew rest (the pilots) · lounge (Theo) · stair down
MAIN DECK  (floor 0)            forward galley (Mags, the floor hatch) · business (Winnie, 2A)
                                · stair up · economy rows 10-40 · gear viewers · aft hatch · aft galley
LOWER DECK (floor -2.4)         avionics bay (breakers, nose gear) · forward hold (containers, Pickle)
                                ║ the wing box: no way through ║ aft hold (the main gear handles)
```

- **Forward galley** (main deck, z -28 to -23): Mags, the galley carts, the **baggage manifest**
  clipboard, an **interphone** handset, and the **floor hatch** to the avionics bay (opens with the
  crew key card).
- **Business** (z -23 to -17): two rows of big seats; Winnie in 2A by the left window.
- **Stair** (z -16 to -12, center): ten steps up to the upper deck.
- **Economy** (z -9 to 21): rows 10 to 40, seats A B · C D E · F G, about half full of sleepy,
  worried passengers. Two **gear viewers** (small floor windows in the aisles at row 25) look down at
  the main gear. The **aft hatch** (right aisle, row 31) leads down to the aft hold; its lock is a
  square socket that wants a T-handle.
- **Aft galley** (z 23 to 30): a second interphone.
- **Cockpit** (upper deck, z -28 to -24.6): two seats, the glareshield's **autopilot panel (MCP)**,
  the **EICAS** screen (warnings), the **radio compass (ADF)** and its needle, the **VHF radio**,
  the **fuel panel** overhead, the flap lever and autobrake knob on the pedestal, the windscreen full
  of storm, the **breaker chart** on the back wall, a placard with the registration.
- **Crew rest** (z -24.6 to -20.5): the two pilots asleep in bunks, on oxygen; the captain's jacket
  on a hook; her **flight bag**, locked with a three-digit combination.
- **Upper lounge** (z -20.5 to -10): Theo and his guide; the stair down.
- **Avionics bay** (lower deck, z -28 to -22): the **breaker wall** (rows A to H, columns 1 to 10,
  labeled only by row and column), a toolkit with the **T-handle**, the **nose gear release
  handle**, the nose gear viewer.
- **Forward hold** (z -22 to -5): eight baggage containers with numbers on their doors; Pickle.
- **Aft hold** (z 5 to 20): a cargo net down the middle from the front wall to z 10; the **left
  main gear handle** on one side of it, the **right** on the other.

Ladders: E on the galley hatch (once open) or the aft hatch climbs down; E on the ladder below
climbs back up.

## The puzzles

Everything below is in order of need, but a big team runs several at once. The things you carry
(one each): the **crew key card**, the **T-handle**, **Winnie's chart case**, the **approach chart**.

### 1. Volunteers (the forward galley)

Mags hands over her **crew key card** and the situation: "The cockpit's open, the pilots are in the
bunks. The hatch in the floor here goes down to the avionics bay: that's where the smoke came from.
Call me on any interphone if you're stuck (H)." The key card opens the galley's floor hatch.

### 2. The breaker wall (avionics bay ↔ cockpit)

Fourteen breakers on the wall have popped out (you can see their white collars). The wall only
says where each one is (C4, F7...). What they *are* is on the **breaker chart** on the cockpit's back
wall, two decks up. Theo's guide has the airline's checklist for a lightning strike (B):

> Restore: **ADF**, **ILS receiver**, **autopilot B**, **fuel crossfeed**, **gear alternate
> extension**, **flap motor**. On battery power, **shed the galley ovens and the entertainment
> system** (don't reset them). **Never reset a breaker for a system the EICAS shows as FAULT.**

The EICAS lists five faults (weather radar, autopilot A, left nav display, satellite phone, HF radio).
Push in one of those, or an oven or entertainment breaker, and the whole bank trips again (and takes 15 seconds to cool) with a
bang: everything you'd pushed in pops back out. So someone in the cockpit reads the chart and the
EICAS, someone in the bay pushes, and they talk.

### 3. The leak (windows ↔ Theo's guide ↔ the fuel panel)

With the crossfeed powered, the EICAS says **FUEL LEAK SUSPECTED · TANK UNKNOWN** (the quantity
gauges took the hit too). You can only see it from the windows over the wing, and only when the
lightning flashes: a thin glittering mist off the right wing's back edge, between engines 3 and 4.
(Both wingtips trail white vapor too, which the guide says is normal.) Theo's tank diagram says
the stretch between engines 3 and 4 is **MAIN 4**.

The **fuel panel** has a pump switch for each main tank (1 to 4), two center-tank pumps, and four
crossfeed valves. Each engine drinks from its own main tank; a crossfeed lets it drink from the
center tank instead; an open crossfeed you don't need tips the plane. The fix: **MAIN 4 pump OFF,
crossfeed 4 OPEN, a center pump ON, the other crossfeeds CLOSED**. Press CHECK: the EICAS answers
(ENG 4 NO FUEL, LEAK CONTINUES, FUEL IMBALANCE, or FUEL CONFIG OK).

### 4. Winnie's chart case (business ↔ the galley ↔ the forward hold)

Winnie: "No satellites? Then we do it the way I did in 1964: a radio compass and a chart. My chart
case is in my suitcase, in the hold. Green tartan." The **manifest** in the galley lists her bag
(HALE W · AU 488213 · container **AKE 7104**). The forward hold has eight containers; open AKE 7104,
find the green tartan bag, take the **chart case**. Clip it on the cockpit's chart holder and
everyone there can use it: the chart of this patch of ocean, and Winnie's **Morse card**.

### 5. Where are we? (the ADF ↔ the chart)

The **ADF** (once its breaker is in) tunes from 190 to 535 kHz. Most of the dial is static. Four
stations answer, each repeating its identifier in Morse code (heard as beeps and blinked on the
IDENT lamp) while the needle swings to point at it:

- **FAR** (Farol Rock), **GNB** (Gannet Bank), **CRV** (Corvo Station): on Winnie's chart.
- **WX**: a weather buoy. Not on the chart, and its needle just wanders.

Decode each identifier with the Morse card, note where the needle points, and draw those bearing
lines on the chart ("draw the needle's line through the beacon"). They cross in one square: **E4**.
Mark it ("this is us") and Winnie nods.

Then the heading: Winnie's plotter (click two points on the chart) gives the bearing from E4 to
Kestrel Island: about **144°**. Set it on the MCP's heading window and the plane banks into a long
turn toward Kestrel.

### 6. The approach chart (the crew rest)

The captain's flight bag has the paper charts for Kestrel, and it's locked: three wheels. Her
jacket pocket has a note in the first officer's handwriting: "Combo = the registration, backward.
Stop asking me. D." The registration is on the cockpit placard: N428AU, so **824** (a wrong
code sticks the wheels for 15 seconds). The **approach
chart** gives the landing system's frequency (109.30), the runway's course (263°), the altitude to
meet it at (3,000 ft), landing flaps (30), autobrake for a short wet runway (3), and Kestrel's
weather broadcast (127.25).

### 7. Kestrel's weather (the VHF radio)

Tune the VHF to 127.25 and an automatic voice reads Kestrel's weather on a loop: wind, rain, cloud,
and **QNH 997** (the air pressure the altimeter needs). Other frequencies give static, or Atlantic
Radio saying it can't hear you.

### 8. The gear (two holds, the stair, people at once)

The normal gear won't come down. Theo's guide, alternate extension: "Pull **both main gear handles
together** (within a second and a half of each other) or the gear swings back into its bay. **Then
the nose.**" The main gear handles are in the aft hold, either side of the cargo net (you can't
reach one from the other in time), behind the aft hatch, which needs the **T-handle** from the
avionics bay toolkit. The nose handle is in the avionics bay. So: someone carries the T-handle
from the front of the plane's belly, up through the galley, down the cabin, and opens the aft
hatch; two people go down; someone else waits at the nose handle; they count together. Afterward
the gear viewers show the stripes lined up: down and locked.

### 9. The approach (the MCP) and the brace (everyone)

The MCP: NAV 109.30, COURSE 263, BARO 997, ALT 3000, the flap lever to 30, AUTOBRAKE 3. Then
**APP**, pressed by someone sitting in a pilot's seat. It only arms when everything's right, and it
says what isn't: NO ILS SIGNAL, COURSE ≠ RUNWAY, CHECK BARO, ALT ≠ INTERCEPT, FLAPS, AUTOBRAKE,
GEAR NOT DOWN, FUEL LEAK, POSITION UNKNOWN, OFF COURSE, CABIN NOT SECURE.

**Cabin secure** means every one of you is braced in a seat (E on a free seat; get up and you're
unbraced). Mags won't call it until the last volunteer is in. That means the people down in the
holds have to come all the way back up first, and someone has to be in the cockpit.

Then: "APPROACH ARMED." The autopilot flies the glide path down through the cloud, the runway
lights appear out of the rain, the wheels thump down, the brakes bite, and the cabin cheers.

## Hints

H calls Mags on the interphone: three tips per puzzle (a nudge, a clue, the answer), for whatever
is open now. Everyone hears them, and the end card counts them.

B opens Theo's *Spotter's Guide*: the decks, the lightning checklist, the fuel system with the tank
diagram, the gear's alternate extension, and (once the chart case is found) Winnie's notes on
radio bearings.

## Why four, and how ten split up

Four is the fewest that can land it: the gear needs two in the aft hold at once and one at the nose,
and the breakers and the fuel are read in one place and done in another. With ten, a good split is
two on the breakers (cockpit and bay), two on the windows and fuel, two on the baggage and chart,
one with Winnie and the ADF, one on the flight bag and radio, and everyone on the gear, then the
whole group in seats for the landing.

## Uniqueness check

| Map | Closest overlap | How Red-Eye differs |
|---|---|---|
| Golden Hour | a radio (the show) | Golden Hour plays records on air at sunset in an apartment. Here a radio compass finds bearings and the VHF hears a weather broadcast; nothing musical. |
| Player Two | needing several people at once; flying (a spaceship in a game) | Player Two flies a game's ship with two joysticks. Here nobody flies: you program an autoland. The at-once moment is two gear handles in a hold, not two keys. |
| Drawn In | none worth naming | A gentle 5/10 blueprint house; here 10/10 in a storm. |
| Paper Moon | none worth naming | Solo storybook at 4.5; no overlap. |
| Hollow Pine | **a storm, and something that has to be guided in**; three at once | Hollow Pine lights a beacon so a sled finds the pass, in an 1870s blizzard, needing three in three buildings. Here the storm is outside a plane at 35,000 ft, and you guide yourselves: a position fix and an autoland. The simultaneous pull is two handles within 1.5 s. |
| Ink & Tide | none worth naming | Prints and bells by the sea vs. an airliner over it. |
| Small Hours | none worth naming | Clay toys in a bedroom. |
| Nightbloom | **a storm that knocks out power**; a compass | Nightbloom's storm turns off the lights and you work by flashlight. Here the cabin stays lit (night mode) and the power puzzle is choosing which breakers to restore; the compass is a radio compass. |
| Dead Heat | none worth naming | A 1951 noir whodunit. |
| The Vanishing Act | a count-together moment (the cue light) | Mirabel's cue light times stage tricks. Here the timing is two gear handles pulled together, counted by the players themselves. |
| Many Hands | **the same 4 to 10 players**; sitting in seats at the end | Exact match on player count (the request asked for it). Many Hands' council is a logic puzzle about who sits where, in a sunny jungle at 8/10. Here everyone just has to be in *a* seat at the end, at 10/10, at night in the air. |
| Songlight | **a breaker panel**, a pressure gauge, a station in the dark | Songlight resets one breaker after priming a pump, for two people under the sea. Here a wall of 80 breakers is read against a chart two decks away, with traps that trip the bank. No gauges to watch. |
| Vital Signs | a crew member who gives the hints over an intercom (Opal / Mags); people you help who are unwell | Opal's patients are well and the emergency is a happy birth. Here the pilots are asleep on oxygen and you land the plane. Vital Signs reads vital signs; nothing here is medical. |
| Kapow! | an elevator/levers to an airship | Kapow!'s zeppelin is a comic. Here it's a realistic airliner; no levers in order. |

Honest summary: the hard overlap is **Many Hands' 4 to 10 players** (the request set it). Softer
ones: **a storm** (Hollow Pine, Nightbloom), **a breaker panel** (Songlight) and **a hint-giver on an
intercom** (Vital Signs); each works differently here.
