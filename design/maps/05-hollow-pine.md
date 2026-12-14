# Map 5 · Hollow Pine

| | |
| --- | --- |
| **Look** | Rustic Cabin (`design/style-explore/sheets/sheet-rustic.png`), pushed older and more worn: weathered grey-brown logs, soot, rust and frost, lit by oil lamps in a blizzard |
| **Players** | 3 to 8 (minimum 3; best with 3 to 5) |
| **Difficulty** | **8.5 / 10** |
| **Time** | about 55 minutes for a team that's good at escape rooms; 70 to 80 for first-timers |
| **Status** | Built. Playable from the lobby's map picker. Timings still need real playtests. |

> The hardest map so far, and the first that can't be played with fewer than three. Nearly
> every answer is split across three buildings, three of the puzzles need three people working
> at once, and the last one needs a message, a map and a weather note brought together by
> people standing in different places. Nothing needs outside knowledge: the station's own code,
> horses, ledgers and maps hold every answer.

---

## The story

**Hollow Pine waystation, the top of Widow's Pass, a November night in 1887.** For thirty years
the station was kept by three siblings. **Agnes Thorne** kept the horses and the **beacon**: an
oil lamp in a timber tower that she lit every winter night, so that coaches climbing the pass
in the dark could find the turning at **Widow's Fork**, where the low road runs along the edge
of **Widow's Drop**. **Silas** was the smith. **Josiah** ran the telegraph and weighed the gold
the miners brought down.

When the mine closed, the brothers quarrelled over Josiah's last nugget and stopped speaking.
Agnes, who had had enough of it, put **three padlocks** on the beacon tower and gave each of
them one key. *"The light goes on when the three of you are in one room."* Silas hid his key,
half forged, in the cold forge. Josiah locked his in his strongbox. Agnes kept hers in her
trunk up in the hayloft. She died in the autumn; the brothers went down the mountain; the
station has been dark since.

Tonight a blizzard has caught you on the pass: a handful of travellers who ran for the nearest
shelter in the dark. You're spread through three buildings round the yard (the **Trading
Post**, the **Smithy** and the **Telegraph Office**) and the wind has slammed and frozen every
door. At eleven the telegraph wakes and starts to chatter: the last coach of the year, with the
doctor aboard, is climbing the pass in the storm. Without the beacon it won't find the turning.

A note in Agnes's hand is pinned up in each building:

> *"If you're reading this, the light is out and somebody's out there in the dark. Everything
> you need is here, but it's spread three ways, like everything in this family. Talk to each
> other. That's all I ever wanted from the boys. · A.T."*

### Why it needs three (and how it scales to eight)

- **Act 1:** players start split across the three buildings, a third of the party in each (the
  first three players one in each, later ones fill whichever has fewest). Every door's lock
  needs a clue from *each* of the other two buildings. Nobody solves their own door alone.
- **Act 2:** the forge takes three people at once (bellows, tongs, hammer), and the hayloft
  hoist takes two hauling on its ropes while a third rides it up.
- **Act 3:** the beacon's signal needs a telegraph message read in the office, a map read in
  the post, and the light worked from the top of the tower, all at the same time.

With more than three, each job has more hands and more eyes: fours and fives split up to work
two puzzles at once (the scale and the forge, say), and big groups can station someone at every
clue. The night starts when the third traveller arrives; the HUD shows how many more are needed
until then.

**The timer is the coach, not a clock.** The other maps count time on a clock. Here the HUD
shows how far the doctor's coach still is from the Fork (*COACH 6.0 MI OUT*), and its two lamps
can be watched climbing the pass through the tower window. It reaches the Fork after about 45
minutes and waits there with its lamps swinging, so a slow team never loses, but the pressure
is something you can see out of the window.

If everyone in one building leaves during Act 1, the storm bursts all three doors open (the
others could never reach that building's clues otherwise).

### The ending

The right signal flashes out over the valley, and far below the coach's two lamps stop, turn,
and start up the **high road**. A quarter of an hour later the doctor is stamping snow off his
boots in the Trading Post. The end card shows the team's time and the hints they used, and the
last line of Agnes's note: *"Three of you in one room. I knew you could."*

---

## The places

A yard with the three buildings round it and the tower behind. 22 m wide (x −11 to 11), 19 m
deep (z −9 to 10).

```
                          north (the valley, far below)
                       ┌───────────────┐
                       │  BEACON TOWER │  stair up the east wall to the lamp gallery (3 m up)
                       │   the lamp    │  north window over the pass
             ┌─────────┴──[3 locks]────┴─────────┐ z = −4
             │ hayloft (2.8 m up)  hoist │        │
  ┌──────────┤ trunk                     │        ├──────────┐
  │ SMITHY   │          THE YARD          │        │  OFFICE  │
  │ forge    ├[door]   coal bin  oil drum  [door]┤ telegraph│
  │ anvil    │          hay crib  trough          │ scale    │
  │ bellows  │                                    │ strongbox│
  └──────────┤                                    ├──────────┘
  x −11..−5  └──────────────[door]─────────────────┘ z = 4      x 5..11
                       │  TRADING POST  │
                       │ counter, stove │
                       │ trail map      │
                       └────────────────┘ z = 10
                               south
```

- **The Trading Post** (south, x −5 to 5, z 4 to 10). A long counter, a cold stove, shelves of
  tins, the station clock, the **coach timetable** by the door, **Agnes's station code** framed
  on the wall, and the big **trail map** of the pass with Agnes's signal legend. Its door to
  the yard is chained with a **three-digit padlock**.
- **The Smithy** (west). The **forge** and its **bellows**, the **anvil** and the **tongs**, a
  **quench bucket**, Silas's **shoeing board** (a horseshoe for every horse he shod, each on its
  nameplate) and his **chalkboard** of jobs. The oil can is on the shelf. Its door is frozen:
  the latch has a **five-letter ring lock**.
- **The Telegraph Office** (east). Josiah's **telegraph** with its paper **tape**, the **stud
  book**, the **assay scale**, the **strongbox** under it, a **nugget** in a case and a heavy
  iron **doorstop**. Its door has a **brass four-digit dial**.
- **The Yard** (middle). Snow drifting in under a broken lean-to roof. A **coal bin**, the
  **hay crib**, the **oil drum** with its tap, a water trough, the **hayloft** 2.8 m up in the
  north-west corner with a **hoist** (a platform on two ropes) and Agnes's **trunk** up in the
  loft, and the **tower door** with three padlocks: iron, brass and silver.
- **The Beacon Tower** (north). A steep stair up to the lamp gallery; the great **beacon
  lamp** with its **shutter**; a north window looking down the pass, where two coach lamps
  crawl up the dark.
- **Agnes's almanac** sits in every building (and up the tower): ask it for hints. A nudge, a
  clue, then the answer, shared with everyone. Hints are free; the end card counts them.

---

## The puzzles

Nine puzzles in three acts. Answers are in the table under *Answers*.

### Act 1 · Snowbound (about 20 min)

Each building's door needs a clue from both of the others.

#### 1. Agnes's three (the Trading Post's padlock)
- **The padlock's tag (Post):** *"My three, eldest first. Count the nails Silas drove. · A.T."*
- **The shoeing board (Smithy):** five horseshoes on nameplates, each with its nails still in
  it: Ironside 7, Clover 8, Duchess 4, Sable 7, Pepper 6.
- **The stud book (Office):** every horse with its owner and the year it was foaled: Duchess
  (Josiah, 1877), Pepper (Agnes, 1879), Clover (Agnes, 1882), Ironside (Silas, 1870), Sable
  (Agnes, 1874; *"carried A. up the pass, winter of '74"*).
- **Solving:** Agnes's horses are Sable, Pepper and Clover; eldest first is Sable (1874), Pepper
  (1879), Clover (1882); their nails are 7, 6, 8.
- **Answer: 7 6 8.**

#### 2. Josiah's last word (the Smithy's ring lock)
- **The latch tag (Smithy):** *"Frozen shut. It'll give to Josiah's last word down the wire."*
- **The tape (Office):** the telegraph's last paper tape, a row of long and short marks.
- **Agnes's station code (Post):** the family's own code, not the usual one: every letter as a
  pattern of up to four long and short marks.
- **Solving:** read the marks off the tape, letter by letter, and look each pattern up.
- **Answer: EMBER.**

#### 3. The last coach (the Office's dial)
- **The dial's plate (Office):** *"Set me to the minute the last coach of the year pulled out. · J.T."*
- **The timetable (Post):** the coaches' days and times, and a pencilled note: *"Last coach of
  the year: Thursday 3rd November."* Thursday's coaches run at 7:05 and 2:50.
- **The chalkboard (Smithy):** *"Thu 3 Nov · the 2:50, rear wheel re-tyred. She left 35 min
  late."* (and other jobs, with other coaches and delays)
- **Answer:** 2:50 plus 35 minutes is **3:25** (the dial reads **0 3 2 5**).

When all three doors are open the storm drops for a moment and the yard is yours. **Act 2.**

### Act 2 · Three Keys (about 20 min)

#### 4. The forge (Silas's iron key)
- Silas's key lies half forged on the cold hearth. A chalk note: *"Coal, wind, a steady grip and
  three good blows. Never could do it on my own."*
- **Solving:** carry **coal** from the yard's bin to the forge. Then one person works the
  **bellows** (hold E: the fire roars and the iron glows), another grips the iron with the
  **tongs** (hold E), and a **third** strikes the **anvil** (E) three times while the iron is
  hot. If either lets go, the iron cools and the count starts again.
- The **iron key** cools on the anvil.

#### 5. Weigh it true (Josiah's brass key)
- **The strongbox** sits on the scale's counterweight; its plate says *"Weigh it true."*
- **Josiah's ledger:** *"Nugget, Widow's Creek: 20 oz. Box set to its weight."*
- **The weights** are brass, stamped 1, 3, 9 and 27 oz, and have been scattered: one in the
  Post's sugar tin, one in the Smithy's quench bucket, one in the yard's hay crib, and the 27
  propping the Office door.
- **The twist:** no set of weights on one pan makes 20. Weights can go on the nugget's pan too:
  nugget + 9 + 1 = 27 + 3.
- With the scale level the counterweight drops and the strongbox opens: the **brass key**.

#### 6. The hoist and the trunk (Agnes's silver key)
- **The hayloft** is 2.8 m up, its ladder long gone. Below it hangs the **hoist**: a platform
  on two ropes over a pulley.
- **Solving:** one person stands on the platform while two others haul a rope each (hold E
  together). It rises to the loft.
- **Agnes's trunk** has a five-letter ring lock and a tag: *"For the one who carried me up here."*
- **Answer:** the stud book says Sable carried Agnes up the pass: **SABLE**. Inside, the
  **silver key**.

#### 7. Three in one room (the tower door)
- Each padlock takes its own key: iron, brass, silver. With all three turned, the tower door
  opens. **Act 3.**

### Act 3 · The Beacon (about 15 min)

#### 8. Light it
- **Oil:** fill the oil can from the drum in the yard, carry it up the tower, pour it into the
  lamp. **Matches:** in the Post's counter drawer. Lamp first oiled, then lit.
- As the tower opens, the telegraph starts again: a new tape from the valley station.

#### 9. The signal
- **The new tape (Office):** decoded with Agnes's code: **COACH AT FORK**.
- **The trail map's legend (Post):** Agnes's signals for each place on the pass:
  - at the **Bridge**: long long, *cross*; short long short, *wait*
  - at the **Fork**: short short long, *take the high road*; long short short, *take the low road*
  - at the **Drop**: long long long, *stop*
- **The chalkboard (Smithy):** *"30 Oct · LOW ROAD washed out below the Drop. High road only."*
- **Solving:** the coach is at the Fork, and the low road is gone: **short short long**.
- **The shutter:** at the lamp, set three flashes (each short or long) and send. A wrong signal
  sends the coach's lamps creeping the wrong way and you have to signal again. The right one
  ends the game.

---

## Answers

| Puzzle | Answer |
| --- | --- |
| Agnes's three (Post padlock) | 6 8 5 |
| Josiah's last word (Smithy) | EMBER |
| The last coach (Office dial) | 0 3 2 5 |
| The forge | coal; bellows + tongs held, three strikes by a third person |
| Weigh it true | nugget + 9 + 1 on one pan, 27 + 3 on the other |
| The trunk | SABLE |
| The tower door | iron, brass and silver keys in their padlocks |
| Light it | fill the can, pour it in the lamp, then the matches |
| The signal | short short long |

## Hints (Agnes's almanac)

Three levels per puzzle (a nudge, a clue, the answer), shown to everyone. See `data.js`.

## Look and feel

- **Older and more worn than the sheet:** logs weathered to grey-brown with checks and splits,
  soot above the stove and forge, rusty nail heads, frost creeping in at the corners, snow
  drifting through the yard's broken roof, patched woollen blankets instead of a bright rug.
- **Light:** almost all from oil lamps (warm, flickering, small pools), with cold blue
  moonlight through the windows and the yard. The forge glows when the bellows work.
- **Page theme:** aged, stained parchment cards with torn edges and nailed corners, pine green
  and oxblood, iron-grey type: Cinzel small caps for titles, Alegreya for text.
- **Characters:** the blobs are old felt, their colour faded toward brown, with a stitched patch and two mismatched button eyes (no hat, so it never fights a head accessory).
- **Sound:** the wind, always; the stove's tick; the forge's roar and the anvil's ring; the
  telegraph's clicks; the coach's bell, far down the pass, at the end.
