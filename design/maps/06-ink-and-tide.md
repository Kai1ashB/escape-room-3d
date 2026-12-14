# Map 6 · Ink & Tide

| | |
| --- | --- |
| **Look** | Ukiyo-e Woodblock (`design/style-explore/sheets/sheet-woodblock.png`): flat printed colour, heavy sumi keylines, wave-pattern walls, washi paper |
| **Players** | 3 to 8 (minimum 3; best with 3 to 5) |
| **Difficulty** | **8 / 10** |
| **Time** | about 50 minutes for a team that's good at escape rooms; 65 to 75 for first-timers |
| **Status** | Built. Playable from the lobby's map list. Timings still need real playtests. |

> A puzzle about looking carefully and working as a print shop does: one person can't see
> everything, can't hold the paper and rub it at once, and can't watch four bells in four
> directions. Nothing needs outside knowledge: the workshop's own prints, charts and notes
> explain every rule (how woodblocks are carved backwards, how colours mix when printed one
> over another, why light colours go first).

---

## How it differs from the other maps

| | Story | Timer | Kinds of puzzle |
| --- | --- | --- | --- |
| Golden Hour | finish a radio show | the sun setting | records, piano, a duet |
| Player Two | rebuild an arcade game | midnight | game logic, flying together |
| Drawn In | escape an unfinished blueprint | the archive van | measuring, drawing, inking |
| Paper Moon | finish a pop-up story (solo) | a clock | flaps, letters, folding |
| Hollow Pine | snowbound; signal a coach | the coach's distance | split buildings, a forge, weighing, a hoist |
| **Ink & Tide** | **a master's final exam, on a festival night** | **the tide rising up a pillar** | **reading pictures, a blind-turned screen, a mirror trap, colour mixing, bells in four directions, a timed print relay** |

Nobody is trapped or in danger here: the doors are locked as part of a test, and the worst that
happens is the tide turns before you finish (the game goes on; it just shows on the end card).

---

## The story

**Kasumi Bay, the night of the spring tide.** On the rocks at the mouth of the bay stands the
**Tide-House**, a printmakers' workshop on stilts over the water. Its master, **Kaede Shiono**,
is eighty-one, and famous for one series: *Eight Views of Kasumi Bay*. Seven of the views hang in
nearly every house in town. The **Eighth View**, *Lanterns at the Turning Tide*, she has never
printed. *"It gets printed,"* she always said, *"the night my apprentices are ready."*

Tonight is **Lantern Night**. When the high tide turns, the whole town sets paper lanterns on the
water. This afternoon Kaede asked her apprentices (you) to the Tide-House, poured tea, and went
out in her little boat with a smile, sliding the doors shut and locking them behind her. On the
printing bench she left a letter:

> *"Forty years you've watched me work. Tonight, show me you were looking.*
>
> *The Eighth View is in this house: designed, carved, inked and printed by nobody yet. Every
> block, every colour and every sheet you need is here, though I have hidden a few of them, as
> you'd expect of me. Print it before the tide turns, and seal it with the workshop's seal.*
>
> *One pair of hands never made a print. · K."*

A woodblock print takes three crafts: the **designer** who draws it, the **carver** who cuts the
blocks, the **printer** who inks and rubs them. The house is laid out the same way: the **Print
Room**, the **Carving Room**, and the **Tide Deck** where the paper is soaked, open to the bay.

### Why it needs three (and how it scales to eight)

- **The screen** (Act 1) can only be turned from behind, where you can't see the picture, and
  only makes sense from the viewing cushion in front. One turns, one watches, and a third has the
  prints to read.
- **The bells** (Act 2) answer from four directions in a new order every time the hand bell is
  rung. Each direction can only be seen from one place (the moon window, the carving room's
  window, the deck), so the order is only caught by people standing at all three at once.
- **The press** (Act 3): one person holds the paper on its registration marks while another rubs
  with the baren, and the sheet dries in two minutes, so a third has to ink and fetch the next
  block while they work.

With more players, more eyes on the prints and windows, more runners at the press. The tide
starts rising when the third apprentice arrives; the HUD shows how many more are needed till then.

**The timer is the tide.** The HUD shows the tide's mark on the pillar out on the deck
(*TIDE 3 / 8*), and the water can be seen climbing the pillar and the stilts. High water comes
after about 50 minutes. Then the tide turns, the town's lanterns start drifting out on their own,
and the game simply carries on: the end card says whether you printed before the turn.

### The ending

The last colour goes down, the seal goes on in vermilion, and the Eighth View hangs on the line:
the bay at night, purple sky, green water, five orange lanterns and a little boat. Out on the
water the town's lanterns are set afloat, and one small boat lantern blinks three times. The end
card: *"Printed by the apprentices of the Tide-House. The first of the eight she didn't make
herself."* The team's names are written in the print's cartouche.

---

## The places

One floor on stilts over the water, 16 m by 12 m (x −8 to 8, z −6 to 6). North is the open bay.

```
                    north: the bay, the Lighthouse on the far headland
   ┌──────────────────────── moon window ────────────────────────┐ z = −6
   │ PRINT ROOM                                                    │
   │ pigment shelf (8 jars)    press  inking table   folding screen│
   │ pigment chart             letter                 + cushion    │
   │ drying line with the Seven Views                              │
   ├──────[crest lock]──────────┬────────────[deck lock]──────────┤ z = 0
   │ CARVING ROOM               │ TIDE DECK (open east and south)  │
   │ west window (Pine Spit)    │ tide pillar, soaking tub,        │
   │ block rack, carving desk   │ hand bell, Kaede's box           │
   │ bronze mirror, alcove      │ (Temple east, Harbour south)     │
   └────────────────────────────┴──────────────────────────────────┘ z = 6
        x −8                   x = 0                            x 8
```

- **The Print Room** (north, x −8 to 8, z −6 to 0). Everyone starts here. The **press** (a low
  bench with registration marks cut into one corner, and a **baren** for rubbing), the **inking
  table** with brushes, the **pigment shelf** of eight jars, the **pigment chart**, the **drying
  line** with seven of the Eight Views, the **folding screen** of six panels with its red
  **viewing cushion**, and the round **moon window** looking north to the Lighthouse.
- **The Carving Room** (south-west). The **block rack** (four key blocks and three colour
  blocks), the carving desk, a **bronze mirror** on a stand, the **alcove** with Kaede's design
  sketch hung as a scroll, and a west window toward the Pine Spit. Its door has a **crest lock**:
  four wheels, each turning through eight crests.
- **The Tide Deck** (south-east), open to the bay on two sides. The **tide pillar** with eight
  marks, the **soaking tub**, the **hand bell** on its post, and **Kaede's box** (a puzzle box) on
  a low table. You can see the Hill Temple to the east and the Harbour to the south. Its door is
  locked with a plain brass lock.
- **Across the water**, a bell in each direction: the **Lighthouse** (north), the **Hill
  Temple** (east), the **Harbour** (south) and the **Pine Spit** (west). Each has a lantern that
  flares when its bell rings.
- **Kaede's sketchbook** lies in every room: ask it for hints (a nudge, a clue, the answer),
  shared with everyone. Hints are free; the end card counts them.

---

## The puzzles

Eight puzzles in three acts. Answers are in the table under *Answers*.

### Act 1 · Looking (about 15 min)

#### 1. Low water (the Carving Room's crest lock)
- **The lock's tag:** *"Spring, summer, autumn, winter: in each, the view at low water. Their
  crests, in that order. · K."*
- **The Seven Views** hang on the drying line in no order. Each shows the bay in one season
  (blossom and rain for spring, sun and fireflies or clam-diggers for summer, red maples and
  geese for autumn, snow for winter) and at one state of the tide: at low water the **stepping
  stones of the causeway** show and the beach is bare; at high water they're under. Each print
  has a small crest in its margin.
- **The views:** spring at low water (*Morning Rain at the Pine Spit*, crest **Crane**), spring
  at high water (*Blossom Boats*, Fan), summer low (*Clam-diggers at Noon*, **Wave**), summer
  high (*Fireflies over the Water Gate*, Moon), autumn low (*Maples on the Causeway*, **Boat**),
  autumn high (*Geese over High Water*, Pine), winter low (*Snow on the Stepping Stones*,
  **Plum**).
- **Answer: Crane, Wave, Boat, Plum.**

#### 2. The screen (the Tide Deck's lock)
- **The folding screen** has six tall panels. Each turns (a knob on its back) through three
  faces, a slice of three different paintings. Turned from behind, you can't see the front; the
  front only reads as one painting from the red **cushion**.
- **The screen's tag:** *"From my cushion I look at my workshop, not the sea."*
- **The three paintings:** (A) the bay by day, with the four bell towers named (useful later);
  (B) the Eighth View at night, in colour (needed for puzzle 4); (C) the Print Room itself,
  with a little key painted on the **indigo** jar.
- **Solving:** someone on the cushion calls out while someone behind turns the panels, until all
  six show painting C. Then the **brass key** is in the indigo jar on the shelf, and it opens
  the Tide Deck.
- The panels keep turning after it's solved, so the team can come back for painting B.

When both doors are open: **Act 2.**

### Act 2 · The Crafts (about 20 min)

#### 3. Carved backwards (the key block)
- **The block rack** holds four key blocks (the outline of the whole picture), numbered one to
  four. They look alike.
- **The design sketch** hangs in the alcove: the bay with the moon top left, the Tide-House on
  the right, five lanterns and a little boat sailing left.
- **The pigment chart** (Print Room) explains: *"A block is carved backwards, as in a mirror, so
  that it prints the right way round."*
- **The blocks:** Block 1 is the sketch carved backwards (**right**). Block 2 is the sketch
  carved the right way round (it would print backwards: the trap, since it looks exactly like the
  sketch). Block 3, mirrored, has six lanterns. Block 4, mirrored, has the boat sailing right.
- **The bronze mirror:** stand a block in front of it and the mirror shows it the right way
  round, ready to compare with the sketch.
- **Solving:** put Block 1 on the press bed. Any other is refused (*"That isn't the bay I drew."*).

#### 4. Three colours (the colour blocks)
- **The colour blocks:** *Cloud* (raised in the sky and the lanterns), *Wave* (the sea and the
  sky) and *Lamp* (the lanterns and the sea). Each part of the picture is printed by exactly two
  of them, one colour over another.
- **The pigment chart:** *"Yellow over vermilion makes orange; vermilion over indigo, purple;
  yellow over indigo, green. Outline first, in sumi. Then the colours, lightest first: yellow,
  vermilion, indigo. A dark colour under a light one turns the sheet to mud."*
- **Painting B** on the screen shows the Eighth View in colour: purple sky, green sea, orange
  lanterns.
- **Solving:** the sky is purple (vermilion + indigo) and the lanterns orange (vermilion +
  yellow); the block in both, Cloud, takes **vermilion**. Wave (sky and sea) takes **indigo**;
  Lamp (lanterns and sea) takes **yellow**. Printed lightest first: **Lamp, Cloud, Wave**.
- Inking happens at the inking table: put a block on it, choose a jar.

#### 5. The bells (Kaede's box)
- **Kaede's box** on the deck has four sliding sides, painted with a lighthouse, a temple, a
  harbour and a pine. Its lid: *"Ring, and listen to the bay. Slide me in the order it answers."*
- **The hand bell:** ring it, and a moment later the four bells across the bay answer one after
  another, each lantern flaring as it rings, **in a new order every time**.
- Only the Lighthouse can be seen from the moon window, only the Pine Spit from the carving
  room's window, and the Temple and Harbour from the deck. Painting A names the towers. (The
  bells are heard from their directions, too.)
- **Solving:** people at the three windows, one ring, the order called out; slide the box's sides
  in that order. Wrong: the box clicks shut and the bell must be rung again.
- **Inside:** a stack of **washi sheets** and the workshop's **seal**.

When the box is open and the key block is on the press: **Act 3.**

### Act 3 · The Print (about 15 min)

#### 6. Damp paper
- A sheet must be soaked in the **tub** on the deck. It stays damp for **two minutes**; a dry
  sheet won't take ink. A damp sheet is laid on the press.

#### 7. Four passes
- Each pass: the right block on the press bed, inked; the sheet laid over it; then one person
  **holds the paper** on the registration marks (hold E) while another **rubs with the baren**
  (hold E) for three seconds.
- The order: Block 1 in **sumi**, then **Lamp** in yellow, **Cloud** in vermilion, **Wave** in
  indigo. A wrong block or colour spoils the sheet (it goes back to the box: soak a fresh one);
  a sheet that dries is soaked again.
- Inking ahead (all blocks, before the sheet is laid) is allowed and wise.

#### 8. The seal
- **The seal's tag:** *"I sign in red, and only in red."* Ink it with **vermilion** and press it
  onto the finished print. The game ends.

---

## Answers

| Puzzle | Answer |
| --- | --- |
| Low water (crest lock) | Crane, Wave, Boat, Plum |
| The screen | all six panels on painting C (the Print Room); the key is in the indigo jar |
| Carved backwards | Block 1 |
| Three colours | Cloud vermilion, Wave indigo, Lamp yellow; printed Lamp, Cloud, Wave |
| The bells | slide the sides in the order the bells answer (new every ring) |
| Four passes | Block 1 in sumi, Lamp yellow, Cloud vermilion, Wave indigo; hold the paper + rub |
| The seal | vermilion, onto the finished print |

## Hints (Kaede's sketchbook)

Three levels per puzzle (a nudge, a clue, the answer), shown to everyone. See `data.js`.

## Look and feel

- **Ukiyo-e woodblock:** flat colour in a small palette (indigo, vermilion, sumi black, cream,
  pale green, ochre), thick sumi keylines round everything, toon shading in two or three steps,
  wave patterns (seigaiha) on the walls, shoji screens with a paper glow, no tone mapping.
- **Light:** evening. A warm low sun at first, sliding into lantern light; the moon window glows.
- **Page theme:** washi cards with a printed frame, sumi and indigo text, a vermilion seal mark;
  Shippori Mincho for everything.
- **Characters:** toon blobs with a heavy outline, brush-stroke eyes and a sash in a second colour.
- **Sound:** water under the floor, the wind in the shoji, chisel taps, the baren's swish, bells
  across the water, a plucked-string melody (pentatonic) in the quiet moments.
