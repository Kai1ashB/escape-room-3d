# Map 1 · Golden Hour

| | |
| --- | --- |
| **Look** | Sunset Lo-fi (the main theme) |
| **Players** | 2 to 6 (minimum 2; best with 2 to 4) |
| **Difficulty** | **8 / 10** |
| **Time** | about 45 minutes for a team that's good at escape rooms; 60 to 75 for first-timers |
| **Status** | Built. Playable from the lobby's map picker. Timings still need real playtests. |

> This map sets the quality bar for the rest. Every puzzle has a reason to exist in the story,
> every clue is in the world (no puzzle needs outside knowledge), and most of the puzzles need
> two people to talk to each other.

---

## The story

The harbor city of **Port Amberly** has an old joke: the sun sets slowly here because it's
listening to the radio.

Every evening for thirty years, at golden hour, a little pirate station called **Dusk FM** has
played lo-fi beats from a rooftop flat on Lantern Street. Nobody knows who runs it. Nobody can
find **47.21** on a normal radio dial, but everyone in Amberly somehow tunes in anyway. On
the one evening it was late (the night of the big storm, years ago), people swear the sun hung
just above the sea for an extra twenty minutes, waiting.

**You know who runs it.** It's **June Vale**, the retired session pianist who lives upstairs.
She writes the crossword for the *Amberly Gazette*, hides everything she owns in clever places,
and shares the apartment with **Biscuit**, a large orange cat with opinions. For years you and your
friends have snuck up the fire escape to sit on her windowsill and listen to her make the
evening set.

This morning June finally left to do the thing she's talked about forever: take the slow train
to see the open sea. She left you a cassette in your letterbox:

> *"Tonight's set is ready, all but the last track. It's called* Golden Hour, *and I wrote it as
> a duet, because it takes two to finish it. The four parts are hidden around the apartment, the way
> I always hide things. Mix them, take them up to the roof and put them on air before the sun
> touches the sea. I'd never ask, but... the sun does like to be on time. Feed Biscuit.
> Love, June. P.S. The booth door sticks. It needs a good groove."*

You arrive at golden hour. One of you comes in through the front door into June's lounge. The
others climb in from the fire escape like always, into the recording booth. The booth window
thuds shut behind them, and the booth door won't open. You can see each other through the big
studio glass and talk through it, but nothing else gets across.

The sun is sitting just above the sea. It's waiting for you.

### How players hear it: the intro

Before the clock starts, everyone gets ready in a waiting room, and then a 47-second clip plays on every screen: the town from the water, the transmitter on the roof, June's piano, Biscuit, the answering machine, the mixing desk with the four parts, and last the studio glass, from which it glides into your own eyes on your side of it. When it ends, each side is told what to look at first. It never gives an answer away (no station number, no hiding places). The words and shots are in `client/maps/golden-hour/intro.js`.

### Why it's a two-player-minimum map

June wrote *Golden Hour* as a duet, and the apartment is built the same way. In Act 1 the team starts
on **two sides of the studio glass**, each with half of every puzzle. Later puzzles need two
people in two places at the same time: one acts while the other watches, or two people turn two
keys at once.

### The ending

When the track goes out on 47.21, the whole city's string lights flicker on, the stream comes
back on every radio in Amberly, and the sun finally slips into the sea. The sky goes from peach
to plum to stars. Biscuit climbs up and sits with you on the roof. The end card shows the team's
time and the hints they used. A postcard from June turns up in the letterbox: *"Heard you on the
train. Knew you would."*

---

## The places

```
               ROOF (Act 3)
     antenna · transmitter · water tank · sea view
                     ▲ roof hatch
     ┌───────────────┴────────────┐
     │  LOFT (above the booth)     │  low ceiling: crouch to move
     │  June's desk · boxes · bed  │  (1.3 m high, like the eaves of a real loft)
     └───────────────┬────────────┘
                     ▲ stairs (trapdoor opens in Act 2)
┌──────────────────────────────┬──────────────────┐
│ LOUNGE (8 × 8 m)             ║  BOOTH (4 × 5 m) │
│ sunset window · sofa · crate ║  mixing desk     │
│ record player · piano        ╠═ tape hatch      │
│ neon 4 7 2 1 · rotary phone  ║  reel deck       │
│ wall clock · Biscuit         ║  ON AIR lamp     │
│ front door (locked)       [booth door, stuck]   │
└──────────────────────────────┴──────────────────┘
          ║ = studio glass (see-through; voices carry)
```

- **Lounge.** Today's room, grown into June's flat: the sunset window with the city skyline,
  the sofa, the record crate and record player, a little upright piano, the rotary phone, a wall
  clock with a loud tick, and the neon **4 7 2 1** sign.
- **Booth.** A small recording booth behind a wide window of studio glass. It has the mixing
  desk, a four-track reel-to-reel deck, the drum machine, a tall speaker stack and the red
  **ON AIR** lamp. The **tape hatch** is a sliding drawer through the glass, like a bank teller's,
  for passing one small thing across.
- **Loft.** Above the booth, reached by stairs from the booth once the trapdoor opens. The ceiling is low, so you have to
  crouch to move around. It holds June's crossword desk, her bed, moving boxes, a skylight and
  the roof hatch.
- **Roof.** Water tank, string lights, the hand-built antenna and the transmitter, with the whole
  harbor and the sea beyond.

### One color rule for the whole map

The four parts of the track have the theme's four colors, and every clue keeps to them. Each
color also has a symbol, so nobody has to rely on color alone.

| Part | Color | Symbol |
| --- | --- | --- |
| Drums | peach `#ffb067` | ● circle |
| Keys | mint `#7cf2d6` | ▲ triangle |
| Bass | lilac `#c9a3ff` | ■ square |
| Vocal (June humming) | pink `#ff7eb6` | ♥ heart |

---

## The puzzles

Eleven beats in three acts: an intro, eight real puzzles (the finale included) and two quick
co-op moments between them, so the hard puzzles have room to breathe. The answers are in the table
under *Answers*. Timings are for a good team.

### Act 1 · Two Sides (about 15 min, players split by the glass)

#### 1. Press Play (intro, about 2 min)
- **Lounge:** the answering machine blinks. Pressing play gives the first half of June's message
  (the story above).
- **Booth:** a cassette on the reel deck gives the second half: the four parts, the color rule,
  and how to use the hatch in the glass.
- **Teaches:** the split. Voices carry through the glass as normal (decided: no muffling), so
  the challenge is describing what you see, not being heard.
- **3D:** two interactables that open a panel with June's words.

#### 2. The Suncatcher (about 5 min, the lounge acts and the booth watches)
- In the lounge window hang three glass suncatcher discs, amber, pink and mint, each with a
  cut-out shape: a **crescent**, a pair of **cat ears** and a **music note**. Pressing E turns a disc
  by 45°.
- The evening sun shines through them and throws their colored shapes through the studio glass
  onto the booth's back wall. From the lounge you can't see that wall.
- In the booth is a polaroid pinned to the wall: *"Biscuit on the moon"*. The crescent lies like a
  smile, the cat ears point straight up above it and the music note stands upright beside them.
- The booth players talk the lounge player into turning each disc until the projection matches
  the polaroid. Where all three colors overlap the light turns white, and tiny numbers etched
  into the glass line up inside it: the **tape hatch code**. The digits are small, so someone
  has to walk up to the wall to read them.
- **Why it's hard:** the person turning the discs is working blind. The booth has to describe
  rotations ("the ears are upside down, one more click"), and each disc has 8 positions, so
  guessing isn't practical.
- **3D:** discs are interactables with a rotation state. The wall projection is a textured,
  additive-blended plane drawn from the three rotations (a fake "light cookie"), so it costs
  nothing to render. The numbers only appear when all three rotations are correct.

#### 3. The Tape Hatch (about 1 min)
- A four-digit lock on the booth side of the hatch. Enter the code from the Suncatcher and the
  drawer slides open.
- **Unlocks the mechanic:** from here on you can pass **one** small item at a time through the
  glass. Put an item in from your side, and the other side takes it out.
- **3D:** reuses the keypad UI. The hatch is a two-sided container slot.

#### 4. Under and Over (about 3 min, each side finds something the other needs)
Biscuit has been "helping", and things have been batted into odd places.
- **Lounge:** crouch to look under the sofa, and there's a **brass key** tagged with the
  drum-machine symbol (●). The drum machine is in the booth.
- **Booth:** jump onto the stool, then onto the speaker stack, and there's a **toy mouse** on top.
  A note on the speakers says *"Biscuit's. He won't purr without it."* Biscuit is in the lounge.
- Each side passes its find through the hatch.
- **Teaches:** crouching and jumping are for searching, and the hatch is how the two sides share.
- **3D:** both items are only visible from the right height or angle: under-sofa from a crouch,
  speaker-top from standing on the stool. They become pick-ups that a player holds; the held item
  floats beside their blob so everyone sees who has what.

#### 5. Biscuit Keeps Time · DRUMS ● (about 5 min, the lounge counts and the booth enters)
- The brass key opens the drum machine's cover in the booth. Under it there's a **tempo dial**
  (40 to 200 BPM) and a sticky note: *"Biscuit sets the tempo. Always. (Per minute, of course.)"*
- In the lounge, give Biscuit the toy mouse. He curls round it and **purrs in a steady rhythm**,
  each purr a soft rumble you can hear and see as his belly puffs up.
- The lounge's wall clock ticks every second. The lounge players count purrs against the clock
  (21 purrs in 15 seconds) and work out **84 per minute**. They tell the booth, and the booth sets
  the dial to 84.
- The drum machine clicks and ejects the peach **DRUMS** tape. The booth plays it on the reel
  deck: the speaker stack thumps, the stuck booth door rattles loose ("it needs a good groove"),
  and the ON AIR lamp lights.
- **Why it's hard:** nobody says "count". The team has to link a sticky note in one room to a cat
  and a clock in the other, then turn a count into a rate.
- **3D:** Biscuit is a small animated low-poly cat with a few states (asleep on the record player,
  playing and purring, moving, sitting). The purr is a synthesized sound looped at exactly 84 BPM
  and placed in 3D at his position, and the clock tick is another 3D sound. The dial is a new
  panel UI with arrows and the value.

**End of Act 1:** the booth door opens and the apartment is one space again.

### Act 2 · Crossfade (about 17 min, whole flat; three parts can be worked in parallel)

From here a team can split up. That's on purpose: a good team will run 6, 7 and 8 side by side.

#### 6. The ON AIR Filter · KEYS ▲ (about 5 min)
- June's songbook is on the top shelf of the lounge bookcase; a quick jump reaches it. One page
  is labeled *"Golden Hour: the right hand"*, but it's covered in a mess of red and blue
  scribbles.
- In the booth, the ON AIR lamp has been glowing red since the drums went on. **Hold the page
  under the red lamp**, and the red scribbles vanish while the blue ones stay: six note names,
  **G E A G C D**, with a mint triangle ▲ in the corner.
- Play those notes on the lounge piano, which has June's little beginner stickers on the white
  keys. The lid pops up, and inside is the mint **KEYS** tape.
- **Why it's hard:** nothing says "use the lamp". The lamp has been on since the end of Act 1, and
  the page looks like garbage in normal light. A wrong note starts the tune again from the
  beginning, so guessing won't work.
- **3D:** the page has two textures, the scribbled one and the filtered one. It shows the
  filtered texture while it's held inside the lamp's red cone (a distance and angle check).
  The piano is a row of key interactables that play synthesized notes; the host checks the
  sequence.

#### 7. Biscuit's Favorite Song · BASS ■ (about 6 min)
- After Act 1, Biscuit falls asleep **on the lilac bass case** in the lounge and won't budge. You
  can't open the case with him on it. Petting him gets a sleepy tail flick.
- Up in the loft (crouch-walk), June's desk has her **unfinished crossword** for tomorrow's
  *Gazette*, a 5×5 mini. Every clue is about the apartment and its cat, for example *"Heard every
  second on the lounge wall (5)"* (TICKS) or *"A certain orange lodger's favorite toy (5)"*
  (MOUSE). It's solved by looking around, not by trivia.
- The shaded squares spell **TIDES**. In the lounge record crate, 12 records stand spine-out.
  One is *Slow Tides*, with a sleeve note in June's handwriting: *"Biscuit's favorite. He only
  likes it the way it was cut."* The run-out groove of the record is etched **"CUT AT 45"**.
- Put it on the record player at **45**. Biscuit's ears perk up, he stretches, hops off the case,
  and trots off to sit in the sunny window. Open the case: the lilac **BASS** tape.
- **Why it's hard:** it's a three-step chain (crossword, record, speed), the speed clue is hidden on
  the vinyl itself (pick the record up and look at it), and the wrong speeds sound plausible.
  At 33 or 78 the record plays too slow or too fast and Biscuit grumbles but stays put.
- **3D:** the crossword is a readable texture. The records are pick-ups with a spine texture and a
  close-up view. The record player has a speed switch (33/45/78), and the record's tune plays at
  `playbackRate` 33/45 or 78/45 of normal, so the speed matters to your ears as well.

#### 8. The Duet Box · VOCAL ♥ (about 5 min, needs two people at once)
- From somewhere in the loft comes the faint sound of a **music box** playing a hummed tune. The
  loft is full of identical cardboard moving boxes.
- Find it **by ear**: the sound is truly positional, getting louder and moving left or right as you
  turn. Biscuit's dusty paw prints lead the same way, for anyone who can't hear it.
- Inside the box is June's **duet music box**. It has two wind-up keys on opposite ends, and its
  base is too long for one person to reach both. A label reads *"Two hands, like everything
  worth doing."*
- **Two players hold E on the two keys at the same time** for three seconds. Let go early and it
  unwinds. The music box plays June humming *Golden Hour* all the way through, and the drawer
  in its base slides out: the pink **VOCAL** tape.
- **Why it's hard:** it's not hard to think through, but it's a test of coordination, in a cramped
  space where you have to crouch. It's the breather between the two big chains.
- **3D:** a positional sound emitter (with distance falloff). The box is a two-ended interactable,
  and the host checks that two different players' holds overlap for 3 s. The low ceiling is just
  colliders: the movement code already stops you standing up under it.

### Act 3 · Last Light (about 13 min)

#### 9. The Golden Hour Mix (about 6 min, booth and lounge together)
- Load the four tapes into the booth's four-track deck. Each channel strip is marked with a color
  and a symbol, so each tape has one right slot.
- Each channel has a **fader** with 10 notches. June's mix note is taped to the desk: *"Mix it
  like the skyline at golden hour."*
- Out of the **lounge window**, four buildings on the skyline each have one colored, symbol-shaped
  window lit on their roof (● ▲ ■ ♥). Count **how many stories tall** each of those buildings is.
  That's its fader level: **● 7, ▲ 3, ■ 9, ♥ 5**.
- Set all four faders right and the whole of *Golden Hour* plays through the apartment. This is the
  big payoff moment: all four parts you found, playing together for the first time. As it plays,
  the loft's roof hatch unlatches with a clunk.
- **Why it's hard:** the skyline has been in plain sight all game, and nobody says "count the
  stories". The booth and the window are on opposite sides of the apartment, so it's best done
  talking: one counts and one sets.
- **3D:** the skyline is part of the sunset window texture (already canvas-drawn) with four
  marked buildings. The faders are a panel UI. The song is the four synthesized parts mixed in
  the audio engine. Getting the levels right is checked on the host, and the parts can be heard
  at each fader's level, so the mix also *sounds* right when it's right.

#### 10. Up and Out (about 2 min, co-op)
- The roof hatch in the loft is heavy and springs shut. One player **holds it open** (hold E)
  while another climbs the steps under it onto the roof. Up top, they wedge it open with a loose
  brick, and everyone else can follow.
- **3D:** a hold-to-use interactable that removes the hatch's collider while held. The steps are
  ordinary stair colliders (the movement code steps up 0.35 m at a time).

#### 11. On Air · 47.21 (finale, about 5 min, two ends of the roof)
- The transmitter has a **frequency dial** and a **signal meter**. The antenna's steering wheel is
  at the far end of the roof, behind the water tank, where you can't see the meter.
- The frequency is the neon sign that's been glowing in the lounge since the first second:
  **4 7 2 1**, which is **47.21**, Dusk FM. (Experienced players will try 4721 on every lock in the
  flat. It never works until now. That's the joke, and the payoff.)
- The meter only climbs when the antenna points at the **lighthouse** out in the harbor. The
  player at the wheel turns it, while the player at the meter calls "warmer / colder".
- Tune to 47.21 with the meter in the green and press **BROADCAST**. The ending plays (see *The
  ending*).
- **3D:** a dial panel, plus a wheel interactable that rotates the antenna model; the meter is a
  needle driven by the angle difference. The sun is a sprite in the sky dome; its height follows
  the clock (below).

---

## Time, hints and failing gently

- **The sun is the timer.** It starts just above the sea and sinks slowly over 60 minutes. A small
  clock in the HUD shows the time for anyone who wants a number.
- **There's no game over.** If the sun reaches the sea before you broadcast, it **waits**, hanging
  there and glowing a bit redder (the city legend is true). You carry on and finish in
  *overtime*. The end card shows your time either way. This keeps the map friendly and never
  tense, per the design rules.
- **Hints by phone.** The rotary phone in the lounge calls June's answering service. Pick what
  you're stuck on and each call gives the next hint for it: a **nudge**, then a **clue**, then the
  **answer**. Everyone hears it. Hints are free (they never cost time); the end card counts
  them, so good teams can go for a no-hint run.

## Difficulty: why 8 / 10

- **Split information.** In Act 1 neither side can solve anything alone: each sees what the
  other needs.
- **Chains, not single locks.** Most parts take two or three linked steps (note, then cat and
  clock, then rate, then dial; crossword, then record, then speed).
- **Few signposts.** The world never says "count this" or "use the lamp". Clues are things June
  would really have left lying around.
- **Different senses.** Counting a sound, finding a sound, a color filter, spatial rotation,
  counting stories, and steering by ear.
- **A big red herring** (4 7 2 1) that's in plain sight from the first second, and pays off at the
  very end.
- **Still fair:** every answer is in the apartment, the color and symbol rule never changes, wrong
  answers give feedback (Biscuit grumbles, the piano resets, the meter stays low), and the hint
  phone is always there.

| # | Beat | Act | Needs | Good team |
| --- | --- | --- | --- | --- |
| 1 | Press Play | 1 | both sides | 2 min |
| 2 | The Suncatcher | 1 | both sides | 5 min |
| 3 | The Tape Hatch | 1 | booth | 1 min |
| 4 | Under and Over | 1 | both sides | 3 min |
| 5 | Biscuit Keeps Time (Drums) | 1 | both sides | 5 min |
| 6 | The ON AIR Filter (Keys) | 2 | anyone | 5 min |
| 7 | Biscuit's Favorite Song (Bass) | 2 | anyone | 6 min |
| 8 | The Duet Box (Vocal) | 2 | two at once | 5 min |
| 9 | The Golden Hour Mix | 3 | best with two | 6 min |
| 10 | Up and Out | 3 | two at once | 2 min |
| 11 | On Air · 47.21 | 3 | two places | 5 min |
| | **Total** | | | **about 45 min** (Act 2 in parallel saves some) |

## With more than two players

- Players alternate sides when they join in Act 1 (lounge, booth, lounge, booth). That's 1 and 1
  with two players, and 2 and 2 with four. Anyone joining after the booth door opens starts in
  the lounge.
- With 3 or 4, Act 2 runs truly in parallel, which is where bigger teams save time. Act 1 and
  Act 3 stay the same.
- The maximum is **6**. With 5 or 6 it still works, but people will be standing around. (Later
  maps may allow 8 or more.)

---

## How it gets built

### New shared systems (reused by every later map)
- **Map registry** (`client/maps/`): each map has `{ id, title, look, difficulty, minPlayers,
  maxPlayers, minutes, buildScene(), rules }`. The lobby lists maps from it, with difficulty,
  player count and time.
- **Map rules as a pure, unit-tested state machine** (like `rooms.js` today), run by the host:
  `rules.act(state, playerId, action) → { ok, reason }`. The host broadcasts state, and every
  client draws the world from that state. Late joiners get the current state.
- **Interactables** with ids, prompt text and an action. Kinds: *press*, *hold* (hold E),
  *co-op hold* (two players at once), *pick up / put down*, *container slot* (hatch, tape slots,
  record player) and *panel* (keypad, dial, faders, frequency).
- **Held items:** one per player, drawn floating beside their blob so everyone can see it.
- **Panel UI:** the current keypad, generalized to digit, dial and fader layouts in the theme.
- **Rooms and doors:** colliders per room, door colliders removed when a door opens, a low ceiling
  in the loft, and stairs (the movement code steps up to 0.35 m).
- **Sound emitters and synth parts:** the purr, clock tick, music box, records at a playback
  speed, piano notes, and the four *Golden Hour* parts, mixed at the fader levels.
- **NPC:** Biscuit, a small state-driven animated cat.
- **Sky:** the sun's height follows the game clock, and the ending fades the sky to night.
- **Hints:** the phone, with three levels per puzzle and a hint count shown on the end card.
- **Debug:** with `?debug=1`, `__game.skip('act2' | 'act3' | 'roof')` in the host's console jumps ahead with
  earlier puzzles solved, for testing.

### Build order
1. Shared systems plus the lounge and booth geometry, then Act 1 (puzzles 1 to 5).
2. The loft, then Act 2 (puzzles 6 to 8).
3. The roof, Act 3 and the ending (puzzles 9 to 11), plus the hint phone.
4. Lobby map picker with difficulty, a full two-player end-to-end run, then playtest timing and
   tune clues.

### Testing
- Unit tests for every puzzle's right answer, the wrong answers, and the order the acts unlock
  in.
- An end-to-end test with two headless players doing a full run through the real UI.
- A note of how long real playtests take, so the 45-minute target and the 8/10 rating stay honest.

---

## Answers (spoilers)

| Puzzle | Answer |
| --- | --- |
| Suncatcher | crescent as a smile, cat ears straight up, music note upright; reveals hatch code **6039** |
| Under and Over | brass ● key under the sofa; toy mouse on the speaker stack |
| Biscuit Keeps Time | 21 purrs in 15 s → **84** BPM |
| ON AIR Filter | **G E A G C D** on the piano |
| Biscuit's Favorite Song | crossword → **TIDES** → *Slow Tides* at **45** |
| Duet Box | find the box by ear, two players wind together for 3 s |
| Golden Hour Mix | ● **7**, ▲ **3**, ■ **9**, ♥ **5** |
| On Air | **47.21**, antenna at the lighthouse |

## Decisions

1. **Split start:** yes, the team starts on two sides of the glass.
2. **Voices through the glass:** not muffled, so there are no talkback buttons.
3. **Timer:** the sun waits. There's no fail; overtime is shown on the HUD.
4. **Hints:** three levels from the phone, free, counted on the end card.
5. **Players:** up to 6 (other maps may go to 8 or more).
6. **Biscuit:** stays, as part of three puzzles (the purr, the record, and his paw prints to the
   music box).
7. **Names:** *Golden Hour*, *Dusk FM 47.21*, *Port Amberly*, June Vale.
8. **Puzzles:** as designed.
