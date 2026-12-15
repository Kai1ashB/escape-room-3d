# Map 7 · Small Hours

| | |
| --- | --- |
| **Look** | Candy Clay Toybox, polished (`design/style-explore/sheets/sheet-clay.png` was the first sketch): soft modeling clay with thumbprints and tool marks, rounded everything, warm lamp light, soft contact shadows, a little tilt-shift blur so the room reads as a miniature |
| **Players** | 1 to 6 (made to be played alone; friends split the toys between them) |
| **Difficulty** | **7 / 10** |
| **Time** | about 40 minutes for a team that's good at escape rooms; 55 to 60 alone or for first-timers |
| **Status** | Built. Playable from the lobby's map list. Timings still need real playtests. |

> A puzzle about a room full of toys that all turn out to be one machine. Every toy in the
> room was made by the same toymaker, and each one has a secret: a zoetrope, a sugar mold, a
> marble run, a wind-up train, a dolls' house. Fix each one, then set them off together. Nothing
> needs outside knowledge: the room's own notes, drawings and photos explain every rule.

---

## How it differs from the other maps

| | Story | Timer | Kinds of puzzle |
| --- | --- | --- | --- |
| Golden Hour | finish a radio show | the sun setting | records, piano, a duet |
| Player Two | rebuild an arcade game | midnight | game logic, flying together |
| Drawn In | escape an unfinished blueprint | the archive van | measuring, drawing, inking |
| Paper Moon | finish a pop-up story (solo) | a clock | flaps, letters, folding |
| Hollow Pine | snowbound; signal a coach | the coach's distance | split buildings, a forge, weighing, a hoist |
| Ink & Tide | a master's final exam | the tide on a pillar | reading pictures, a blind-turned screen, color mixing, bells, a print relay |
| **Small Hours** | **toys packing themselves into the one box that moves house** | **dawn at the window: the sky grays, then the first birds** | **a zoetrope, a sugar-cast key, a marble run's flippers, a wind-up train's points and turns, a dolls' house set as an old photo shows, bouncing on a bed, a chain-reaction machine** |

The players are small: about the size of a hand. The room is an ordinary child's bedroom, so the
desk is a cliff, the bed is a soft hill and the dolls' house is a house you can walk through.
It's the first map you escape *into* something.

---

## The story

**Number 9, Quill Lane, the night before moving day.** The house is all boxes. Tomorrow the
Marshes move to a flat in the city, and the flat is small. Upstairs, **Juno Marsh**, ten, has
been told the rule: *one* box of toys comes with her. Everything else goes to the school jumble
sale on Saturday.

The one box is **Gran's sea chest**, painted with gulls. Juno's grandmother, **Tilly Marsh**, made
toys for fifty years in a workshop by the sea, and when she died last winter she left Juno
everything in it: the chest, a marble run, a wind-up train, a zoetrope, a dolls' house that's a
copy of her own cottage, and one battered clay sailor called **Pip**. Every toy Gran made had a
secret, and the chest has the biggest: it locks itself when the lid drops, and opens only one
way, which Gran never got round to showing Juno.

Tonight Juno sat at her desk long after bedtime with the very last of Gran's clay, an old tin
marked *GOOD CLAY · for things you want to keep*, and made six small figures (**you**), lined
them up by the lamp, and fell asleep with her head on her arms. Dad carried her to bed. The lid
of the chest dropped shut. On the chest, Mom's note:

> *"Juno: whatever's IN the chest by morning comes with us. Everything on the desk goes in the
> jumble bag. Love you. Mom x"*

At three in the morning, in the small hours, the figures wake. Inside the tin's lid, in Gran's
hand:

> *"Good clay remembers the hands that made it. Made with love, it wakes for one night, long
> enough to put itself somewhere safe."*

Pip wakes too. He's very old (Gran made him the year she started), his legs set hard long ago,
and he knows every one of her toys. He'll ride on your shoulder and help if you ask (the hints).
What he doesn't say, until the end, is why he was left out of the chest.

### Gran's Good-Night Machine

Under Pip, folded in the tin, is Gran's plan for the chest's secret. The chest isn't opened with
a key. It's opened by **all of Gran's toys at once**, a chain reaction across the room that she
built so Juno could pull the lamp's cord at bedtime and watch the chest open by itself:

> *Pull the lamp's cord → the marble drops into the **marble run** → it rings the bells and
> falls into the **train**'s wagon → the Night Mail carries it to **Gull Cottage** → the
> waterwheel lifts it to the **gull** on the roof → down the chimney, through the house and out of
> the front door → along the groove to the **chest**, where it tips the latch.*

It hasn't worked since Gran died. The run's flippers are set wrong, the train's key is lost, the
gull is missing from the roof, and Juno has played with the dolls' house until nothing in it is
where Gran left it.

### Why it works alone (and how it scales to six)

Nothing needs two people at once: one figure can do it all, riding the elevator up and down. With
more players the toys split naturally: one on the desk, one on the run, one at the train, one in
the cottage, one bouncing for the gull. With a group, someone reading the photo album while
someone else moves the furniture is much faster than one person running between them.

**The timer is the dawn.** The window shows the sky over the rooftops, and the HUD names it:
*DEEP NIGHT*, *THE SMALL HOURS*, *FIRST GRAY*, *FIRST BIRDS*, *DAWN*. After about 45 minutes Juno's
alarm goes off. The game carries on (Juno sleeps through her alarm, as she always does), and the
end card says whether you were packed before it rang.

### The ending

The marble taps the latch and the chest's lid lifts. Inside, on Gran's old blanket, a little
clay family is sitting up and rubbing their eyes: Gran's own figures, made from the same tin fifty
years ago, who've been asleep in there all along. When everyone (and Pip) is inside, the lid
drops.

Pip finally says it: he rolled under the bed the night Gran packed the others, and has waited
on the desk ever since for someone to make the machine run again.

The end card: *"Saturday afternoon, in a small flat in the city, Juno opened Gran's chest and
found [names] sitting in a row on the blanket, arm in arm with a family she'd never seen before.
Pip was in the middle."*

---

## The places

The figures are toy-sized: a figure's eye is 1.6 units up, and one unit is about 12 cm of the
real room. The room is 34 by 28 units (x −17 to 17, z −14 to 14), 20 high.
North is the window.

```
                     north: the window over the rooftops (sill at 6.4), radiator below
   ┌───────────────────────────────────────────────────────────────┐ z = −14
   │ DESK (top 6)                    window          BED (top 4)     │
   │  lamp + cord, Pip, the tin,                     pillows by the  │
   │  zoetrope, sugar press,                         window; bounce  │
   │  sketchbook, cork board                         to the sill     │
   │      [lift]                                                     │
   │ MARBLE RUN on the                RUG + the Night Mail's track   │
   │ west wall, top 6 → floor         (Run's End, Lighthouse,        │
   │                                   Bridge, Tunnel, Toy Box)       │
   │ BOOKSHELF                                          the CHEST     │
   │  (album, bottom shelf)                             (foot of bed) │
   │          toy blocks  GULL COTTAGE (walk-in)   boxes              │
   │                      groove → chest                              │
   └────────────────────────────[ door + height chart ]───────────┘ z = 14
       x −17                                                    x 17
```

- **The Desk** (north-west, its top at height 6). Everyone starts here, lined up by the
  **mushroom lamp** (with its pull cord). Gran's **tin** (the plan, the good-clay note), the
  **zoetrope**, Gran's toy **sugar press** with three **lumps of clay** and a jar of sugar
  sticks, Juno's **sketchbook**, a **cork board** with Mom's list, and the **Freight Elevator**, a toy
  lift Gran built from the desk to the floor (four buttons: moon, star, shell, heart).
- **The Floor.** A round rag rug with the **Night Mail**'s track: the wind-up engine and its
  wagon, two sets of **points** (with levers), stations and **lamp posts** along the line,
  a bridge, a tunnel, a lighthouse, and two sidings (to Gull Cottage, and to the Toy Box).
  Packing boxes make walls and steps.
- **The Marble Run** on the west wall, from the desk's edge down to the floor: four **flippers**
  (each tips left or right, set from below with a lever), four **bells** (a wave, a moon, a gull,
  a star) and two ends (a catch cup, and the chute to **Run's End**, where the train's wagon waits).
  A **test button** sends Gran's spare marble down the run on its own.
- **The Bookshelf** next to it, with Gran's **photo album** on the bottom shelf.
- **Gull Cottage**, Gran's dolls' house, against the south wall: a copy of her real cottage, big
  enough to walk through. Parlor and kitchen downstairs, bedroom upstairs, an attic under the
  roof. The parlor has a **music box**; the waterwheel just east of the cottage lifts marbles to
  the roof, where the **gull's perch** is empty. Toy blocks stacked outside its west wall make
  steps up to the bedroom.
- **The Bed** (north-east, top at 4), soft and bouncy. Its pillows are by the window, and a good
  bounce reaches the **windowsill**, where Juno left the gull beside her drawing of it.
- **The Chest** at the foot of the bed, with Mom's note. A groove in the floorboards runs from
  the cottage's front door to it. From the bed you can drop into it once it's open.
- **The door** (south), with Juno's **height chart** on its frame: a pencil line for every year.

---

## The puzzles

Eight puzzles in three acts. Answers are in the table under *Answers*.

### Act 1 · Lamp-light (the desk, about 10 min)

#### 1. The zoetrope (the Freight Elevator)
- **The Freight Elevator** has four buttons (moon, star, shell, heart) and a tag: *"Press them the
  way I do. You'll see me do it in the zoetrope. · T."*
- **The zoetrope**'s strip has come out: eight frames lie on the desk in no order. Each shows
  Gran, in clay, at the elevator's buttons; in four of them a button is lit under her finger. In
  every frame, the elevator's cage (behind her) is a little lower than the frame before.
- **Solving:** put the frames into the drum by the cage's height (highest first), spin it, and
  watch Gran press **shell, moon, heart, star**. Press them on the elevator and it goes down to the
  floor. (It comes back up whenever anyone presses its call button, at either end.)

#### 2. The sugar key (the train's key)
- **Juno's sketchbook** has her drawing of the Night Mail: *"The key's lost. I pressed it into
  clay so I'd remember."* The engine's winder (drawn on its side) is shaped like a **butterfly**.
- **Three lumps of clay** on the desk have dents: a coin, the front-door key, and a butterfly key.
- **Gran's sugar press** (a toy candy-store mold): *"Lump in, sugar in, lid down. Count to
  twenty."* Melting sugar sticks over the warm lamp shade, pouring, waiting.
- **Solving:** the butterfly lump, in the press, with sugar; twenty seconds later, a **sugar key**.
  The others give a sugar coin or a sugar door key (no use, but they do look delicious).

When the elevator has been down: **Act 2.**

### Act 2 · Gran's Toys (the floor, about 22 min)

These four can be done in any order, in parallel.

#### 3. The marble run (the flippers)
- **The music box** in Gull Cottage's parlor plays *Gran's Gull Song*, the words on its lid:
  *"Hush, little wave, the moon's on the sea; hush, little gull, come home to me."*
- **The run's tag:** *"It sings my song on the way down, and nothing else. · T."*
- The run has four flippers and four bells (wave, moon, gull, star). Which bells the marble
  rings, and where it ends, depends on how the flippers are set. The tracks can be followed by
  eye from the floor.
- **Solving:** set the flippers so the marble rings **wave, moon, gull** in that order, misses the
  star, and ends in the chute to Run's End (answer under *Answers*). The test button shows what a
  setting does: the spare marble rings what it rings and ends where it ends.

#### 4. The Night Mail (the points and the key)
- **The engine's tag:** *"One turn of the key runs her one stretch, lamp post to lamp post. Too
  little and she stops short; too much and she bumps the buffers and spills."*
- **Juno's drawing** on the cork board: *"The Night Mail: from Run's End over the Bridge, past the
  Lighthouse, never through the Tunnel (Biscuit's sleeping in there) and home to Gull Cottage."*
  (Biscuit is Juno's toy dog.)
- **Solving:** set the first points to the **Bridge** and the second to **Gull Cottage** (not the Toy
  Box). Then count the lamp posts on that route from Run's End to the cottage's buffers: **five**
  stretches. Wind the sugar key **five turns**. (The train only runs as part of the machine, or with
  its own *test* lever, which sends it empty along the route and back.)

#### 5. The summer Juno was born (Gull Cottage)
- **The cottage's door sign:** *"Set it as it was the summer Juno was born, and the marble will
  find its way through. · T."*
- **Gran's photo album** (bookshelf) has photos of her real cottage, labeled by year: *Summer '79*,
  *Summer '98*, *Summer '16* and *Summer '21*, each showing the attic, the bedroom and the kitchen.
  The rooms change over the years (a crib appears, the dresser moves, a rocking horse comes and goes).
- **The height chart** on the door frame: *Juno, 2 · 2018*, *Juno, 3 · 2019*, and on up to *10 · 2026*.
  So she was born in **2016**. (*Summer '21* is the trap: it's the one with Juno in it, aged five.)
- **The dolls' house:** each of its three rooms on the marble's path has two movable pieces and
  three spots (by the window, by the fire, in the middle), and they're all in the wrong places.
- **Solving:** set all six pieces as in *Summer '16*. The doors between the rooms show the marble
  will get through: each room's trapdoor clicks open when its room is right.

#### 6. The gull (the bed and the roof)
- **Gran's plan** shows a gull on the cottage roof; its perch is empty.
- **The windowsill** is too high to reach, but the bed is bouncy: bounce on it and you go much higher
  than a jump. From the pillows, a good bounce lands you on the sill.
- On the sill: the **clay gull**, next to Juno's drawing of it (*"Gran's gull. Must put him back!"*).
- **Solving:** bring the gull down (the sill drops onto the bed), climb the toy blocks by the
  cottage, and set him on his perch, beak open.

### Act 3 · Good Night (about 8 min)

#### 7. The Good-Night Machine
- With the flippers set, the points set, the train wound, the house as it was and the gull on his
  perch, **pull the lamp's cord** on the desk. The machine runs, all of it, for about forty
  seconds, and everyone sees it wherever they are.
- If something's wrong, the marble stops there (*"The marble clatters into the catch cup"*,
  *"The Night Mail stops short, two posts from the cottage"*, *"The marble rattles about in the
  kitchen and stops"*) and rolls home to the lamp after a few seconds. The train has to be wound
  again for the next try.
- When it all works, the marble rolls out of the cottage's front door, along the groove, and taps
  the chest's latch. The lid lifts.

#### 8. Into the chest
- Gran's old clay family is sitting up inside. Everyone climbs in (from the bed it's a short drop),
  with Pip riding along. When every figure is in the chest, the lid comes down. The game ends.

---

## Answers

| Puzzle | Answer |
| --- | --- |
| The zoetrope | frames by the cage's height; the elevator's code is shell, moon, heart, star |
| The sugar key | the butterfly lump in the press, with sugar |
| The marble run | flippers 1 right, 2 left, 3 left, 4 right (the marble rings wave, moon, gull and ends at Run's End) |
| The Night Mail | points: Bridge, then Gull Cottage; five turns of the key |
| Juno's summer | the cottage set as in *Summer '16* (the height chart says she was born in 2016) |
| The gull | bounce from the pillows to the sill; the gull on the cottage's perch |
| The machine | pull the lamp's cord with everything set |
| Into the chest | everyone inside |

## Hints (Pip)

Three levels per puzzle (a nudge, a clue, the answer), shown to everyone and counted on the end
card. Pip tells them as memories of Gran: *"She always did the shell first. Said it was the
sound of the sea."* See `data.js`.

## Look and feel

- **Polished clay, not plain plastic.** Every surface is modeling clay with a soft sheen,
  thumbprints and tool marks at a few sizes (so close-ups and far walls both have texture), and
  slightly uneven, hand-pressed shapes: no hard edge anywhere, rounded corners on every box.
  Seams where pieces of clay meet, little rolled-clay trims and beads, flat-pressed patterns on the
  rug and wallpaper.
- **Candy colors with depth:** a warm cream, strawberry, mint, lemon, grape and sky palette, each
  color in a light and a shadow tone, so nothing reads as one flat color.
- **Light:** the warm mushroom lamp is the key light (soft shadows), the window's cool night sky
  is the fill, and a little rim light keeps figures off the walls. As dawn comes the window turns
  gray, then pink, then gold, and the room warms with it. Never dark: it's a child's room with the
  lamp left on.
- **The render:** soft contact shadows (ambient occlusion) where clay meets clay, gentle bloom on
  the lamp, filmic tone mapping, and a slight tilt-shift blur at the top and bottom of the screen
  so the room reads as a miniature.
- **Page theme:** puffy clay cards (cream, with a rolled-clay rim and a pressed-in shadow), candy
  buttons that look pressable, Fredoka for everything.
- **Characters:** proper little clay figures (a bean-shaped body with a thumbprint, stubby arms
  and feet, shiny bead eyes, rosy cheeks), each in its player's color.
- **Sound:** a ticking alarm clock, the house's small creaks, Juno breathing in her sleep, marbles
  rolling on wood, bells, the train's clockwork, the elevator's crank, the music box playing Gran's
  Gull Song, and at dawn the first birds.
