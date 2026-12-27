# Flip — the character

Working copy of the full moment map (with discussion history):
https://claude.ai/code/artifact/ae4e1045-8b41-4905-a03a-e1e69b4e1d3a
This file is the build contract. If they differ, this file wins.

## Who he is
An old, outdated household robot who became an eccentric inventor:
overexcited grandpa energy, wild, warm, easily distracted, a little
dramatic. He knows every word but has forgotten how to spell them, so he
needs the kid. He laughs with the kid, never at them. Name: not decided.

Story is minimal. He exists only at moments where the game already gives
feedback. No cutscenes, no backstory screens.

## How he looks (locked)
Reference: `design/reference/robot-character-sheet.png`.
Cream pod head and body, dark visor with two glowing teal eye shapes, no
mouth, small white bushy eyebrows on the visor's top edge, brass cap on
top, brass ear discs, brass neck ring, orange chest panel, detached
floating mitten hands, no legs, hovers. Expressions are eye shape +
eyebrow angle + hands.

## Poses (the puppet, `static/images/ui/robot/`; BACKLOG B-210)
He is a puppet of separate parts on one 505x505 canvas ("puppet px"),
built and tuned with the human on `design/reference/robot-puppet.html`;
`character.js` keeps that page's numbers.

| Part | Drawn from | What it does |
|---|---|---|
| body | `body.png` | breathes; rises (pop) and sinks with the head |
| head | `head.png` (empty visor) | turns about its neck |
| eyes | code (SVG) inside the visor | idle, wide, squint, confused (one big, one small), dots, happy (`^ ^` arcs); look about the visor; blink |
| scope mouth | code, a glowing line at the visor's bottom | the live waveform of his voice; faint and flat when quiet |
| cap glow and sparks | code, over the brass cap | flare on loud syllables and on 3 in a row |
| eyebrows | `browL.png`, `browR.png` | calm, up, frown, puzzled, worried, happy |
| hands | `hand-restL` / `hand-restR` (rest), `hand-wave`, `hand-point`, `hand-ball` (fist), `hand-palm` (palm up); the left hand mirrors the right-hand shapes, except rest | one hand pose per moment step, below |

Hand poses: rest (both mittens on the console's edge), wave, gasp, giggle
(fist at his mouth), shock (arms out), chin (fist at his chin), point (at
the dome), pointUp (up at the rail), shrug (palms up), cover (over his
eyes), pump (one fist up), pump2 (two fists up), clap; cheer, scratch and
grip are drawn but not used yet.

His body and head stand behind the console; his hands are a layer of
their own over the console's top edge, so they stay in view resting on it
(still under the controls, the rail and the blocks).

While he is shown (the play screen; the menu screens too, B-243, without the eyebrow's solo lift) he is never still: he floats, breathes,
his hands drift, his eyebrows bob out of step and now and then one lifts or
wiggles on its own; he blinks (sometimes twice) and his eyes wander. His
eyes and a small head turn follow a block the kid drags.

Talking: whenever a voice clip plays through `audio.js`, his voice drives four effects
together: the scope mouth draws it, his eyes pulse, his cap glows and
sparks on loud syllables, his head bobs on peaks; his eyebrows rise with
it. Muted, nothing plays, so nothing moves.

`prefers-reduced-motion`: pose and shape changes only, no floating,
bobbing or hops.

The still poses `static/images/ui/robot-*.png` (B-115) stay on disk and
are no longer drawn.

## Presence on the play screen
He stands **behind the console's left third**; the console is drawn over
him. Normally head and shoulders show (~75px). Movement is a vertical
slide, nothing else, except the small head-shake of "Speaker locked" (a ±4.5° turn about the neck, 90ms swings, 540ms; B-203):
- **Pop up** (react): rises ~20px over 180ms, ease-out, then settles.
- **Sink** (bored, idle 10s+): slides down until only the top of the head
  shows, 400ms; pops back up on the kid's next action.
- **Peek** (after the word's own second wrong check, the one that brings his letter (B-231: the TV's bulbs are the round's now, so this is no longer the miss that leaves one bulb lit), and rarely, at random, after the first wrong check too): only eyes above the edge for
  600ms, then normal.
Pose and movement change together; never more than one change per 300ms.
`prefers-reduced-motion`: pose swaps only, no sliding.

In a runner round (B-239) he runs on the track: both his layers are lifted
out of the console onto the bench's place, whole and about 72px tall (his
size for a lane), standing in his lane at `RUN.runnerX` across, and a tap
on a lane slides him there (`RUN.slideMs`, 180ms; under reduced motion he
is just there). He never covers the rail or a console control. His moments
are classic's where they mean the same (round start, picture, correct,
wrong check, the reveal, the dome nudge), with no sink and no peek duck (a
sink would drop him off the track, and the rows keep the pace, so there is
no kid idle, no All slots filled and no press nudge); the second miss is
his plain Wrong check, and when the next row comes with the right sign
glowing he points at it (Gate hint). On the track (B-240, runnerfx.js) he rises from behind the console as a runner round starts (300ms, ease-out), leans 8° into each lane change and back with his eyes and head leading (Runner lane), zips 12px forward through a right gate and bumps a sign he hits, bouncing back 14px with a wobble (Runner bump); cream puffs trail from his base ring. Under reduced motion he fades in, changes lanes without sliding and neither leans, zips nor bounces. On a player's first runner round (B-241), while its first row waits at the right edge for the kid's first tap and the ghost mitten taps the right gate's sign, he points at that gate after the picture's look (Runner demo).

In a round of the runner's letters mode (B-261) he runs on the same track,
lifted onto it as in gates mode, and his moments are the runner's where
they mean the same (round start; the picture, with its Hebrew guess, which
says what the word means, not how it is spelt; correct, as the last letter
spells the word; 3 in a row; a wrong check; the reveal; the dome nudge;
Runner bump; Runner lane; and Gate hint, his point at the hinted letter's
glowing block on each of its rows; and on a player's first letters round Runner demo, his point at the right letter's gate as each of its first word's two waiting rows comes, B-263), with no sink, no peek duck and no kid
idle. Each letter he catches that does not finish the word is Letter
caught: a glance up at its slot on the rail as the block lands there
(B-262). As the rows quicken he leans into the run, up to 6° (B-262,
runnerfx.js; not under reduced motion). No lines of his own.

In a sorting round (B-257) he stays behind the console, and the bins stand
on the bench over his head, drawn over him, clear of his head at rest. His
moments are classic's where they mean the same (round start, wrong check,
his second-miss peek, the reveal, correct, 3 in a row, kid idle and wake,
the dome nudge), with no Picture shown and no Hebrew guess (the card waits
with the TV off, and the guess would give its meaning away; the TV tunes
in only once the card is in its bin, and that lock brings Correct, not
the picture's look), no Block placed, no All slots filled and no press
nudge (there are no slots). His eyes follow the card while the kid drags
it, as they follow a block. On the word's second miss, after his peek,
the right bin's label glows and he points at it (Bin hint): up right of
him, a little steeper, steeply up, straight up over him, or with his left
mitten over his left side, by where that bin stands (character.js
`BIN_AIM`). As each card slides onto the rail (B-258, sortfx.js; after
his round-start wave on the round's first) he reads it (Card in): his
eyes up at the card on the rail over him, from its left end along to its
right, eyebrows up, his head a little tilted, then rest at 1 s. On a
player's first sorting round (B-259), while the ghost mitten carries the
first card's ghost into its bin, he points at that bin after reading the
card, as on the hint (Sort demo).

In a merge sorting round (B-265) he stays behind the console, and the
board's piles stand over his head and beside it, drawn over him, his
corner (the board's bottom left) empty, so at rest nothing covers him.
His moments are classic's where they mean the same, read from the joins
in place of a check (round start, a wrong join's wrong check, his
second-miss peek, the reveal, correct, 3 in a row, kid idle and wake, the
dome nudge), with no Picture shown and no Hebrew guess (the cards wait
with the TV off; it tunes in only once a join answers a word, and that
lock brings Correct), no Block placed, no All slots filled and no press
nudge (there are no slots). On a two-card join his Correct says the TV's
word and then the other card's (both the words' own clips) and no line
after them; 3 in a row counts each word answered, so a two-card join can
bring it. His eyes follow a pile while the kid drags it, as they follow a
block. On a card's second miss, after his peek, the card and its partner
pile glow and he points at that pile (Merge hint): up right of him, a
little steeper, straight up, or across to the place beside his head, by
where it stands on the board (character.js `MERGE_AIM`). As the cards are
dealt (B-266; after his round-start wave) he reads the board (Board in):
eyebrows up, his head tilted 6°, his eyes going over the places in the
order they were dealt (the top row left to right, the second row, then the
place beside his head), his hands at rest; then rest at 1.6 s. On a
player's first merge sorting round (B-267), while the ghost mitten carries
a card's ghost onto the other card of its theme, he points at that card
after reading the board, as on the hint (Merge demo); a new target while
his point still shows brings his point again. No lines of his own.

## Presence on the menu screens (BACKLOG B-243)
On the theme screen, the stage map and the round end he is drawn whole from his puppet parts (body, head with the visor's eyes and scope mouth, eyebrows, mittens), hovering, about 84px from his cap to his base ring, with the contact shadow. He takes no taps and never covers a tap target, card, station, star, bulb, word row, the key or the boss button. Theme screen: bottom left, beside the sticker book button, looking up at the cards. Stage map: beside the station played next, in the empty half of its row, at its outer edge, turned toward the station and pointing at it (up at the thief's face on it while its boss waits); when the next station changes he stands by the new one. Round end: left of the stars, his base just under the stage bulbs. His base ring stays inside the frame's safe area. He is alive as on the play screen (floating, breathing, his mittens drifting, his eyebrows bobbing, blinking, now and then twice, his eyes wandering, but not while he points). He talks with his voice (the scope mouth draws it, his eyes pulse) and swaps each pose in with his pop (~20px over 180ms, ease-out, then settles; half as high for a small one). His first moment on a screen comes once the screen's fade has cleared. He is hidden while a new game's crate plays (the crate's robot is him). While the day's box opens (B-254) he stays where he stands, over its light scrim, and watches it. He is not on the sticker book, and the start screen keeps its still, waving robot. `prefers-reduced-motion`: blinks and pose swaps only.
## During a boss (BACKLOG B-232)
The boss screen is the play scene, so he stands behind the console's left
third as ever, alive (floating, blinking, talking with his voice). He is
the kid's side against the thief, and his voice there is only the words
he reads: the word's own clip, as his voice, when a word card is flipped
on stages 1-2, on every pair, for a fake caught or called out (the right word, never
the fake) and for each fake that fixes itself at the end; no lines (boss
lines come later as content). His moments (character.js, no sound, no
lines):

| Moment | When | Pose / movement |
|---|---|---|
| bossIn | the boss starts (the lights go red) | wide eyes, worried, a gasp and a pop; then, as the alarm turns, he ducks behind the console (sink 300) |
| bossReady | the cards are dealt, the clock starts | pops back up, eyebrows set (frown), looking up at the table, then calm |
| bossPair | a pair, or a fake called out by a second tap (B-234) | cheers: happy eyes, a fist pump, a pop |
| bossFix | a fake fixes itself at the end | happy, a small pop, pointing up at it |
| bossOops | a miss, or a fake caught | puzzled, confused eyes, a shrug |
| bossWon | the thief burst, the part in the window | two fists pumping, a double pop |
| bossLost | the thief reached the vent | covers his eyes, then rest (never sad) |

## Moment map
| Moment | Pose / movement | Sound | His lines (B-224) | How often | Says (B-226) |
|---|---|---|---|---|---|
| Round start | waves with both hands, eyebrows up, pops up; then hands to rest | — | `start` | always | sometimes (1/2) |
| Picture shown | looks up at the TV, one of three at random: surprise (wide eyes, gasp, pop), giggle (happy eyes, fist at his mouth, head wiggle), shock (dot eyes, worried, arms out, pop, then wide eyes); then rest, head a little turned | — | the word's Hebrew guess (`hebrew/<theme>/<word>.mp3`), else his look's: `picture-surprise`, `picture-giggle` or `picture-shock`; only while he is quiet | always (a third each) | his look's line sometimes (1/2); the Hebrew guess always |
| Block placed (into a slot: from the bench, from another slot, or swapping one out) | rest pose, a glance down, then ahead; while the kid drags a block his eyes and head follow it | clack (made in code, an effect; B-246) | — | always | — |
| Block returned (to the bench by tap, drag or the reset lever) | as Block placed | — | — | always | — |
| Bolt placed (screw puzzle, B-236, B-248: the kid taps the next letter's bolt, which turns out and flies to its slot) | as Block placed: rest pose, a glance down, then ahead | — (the bolt's ratchet and clink are the puzzle's, made in code) | — | always | — |
| Letter caught (runner's letters mode, B-261: he catches the right letter and it goes into its slot, the word not spelled yet; the last letter is Correct) | as Bolt placed: rest pose, a glance up at the slot on the rail over him, head tilted up a little, as the block lands there (B-262: 0.5 s after the catch, its 300 ms flight and 200 ms seat; 0.2 s under reduced motion, its fade), then ahead 0.6 s later | — (the click and the clack as it lands are the runner's, made in code) | — | always | — |
| Gate hint (runner, B-239: a row comes with the right sign glowing, from the word's second miss; in the letters mode, B-261, the hinted letter's block glowing on each of its rows) | happy, eyebrows up, a small pop, pointing at the glowing gate (up, ahead or down from his lane), then rest | — | — (the hint pool's lines are about a letter) | each hinted row | — |
| Bin hint (sorting bins, B-257: the word's second miss, the right bin's label glowing) | after his peek, happy, eyebrows up, a small pop, his eyes and a pointing mitten on the glowing bin (up right, a little steeper, steeply up, straight up, or his left mitten over his left side), then rest at 1.6 s | — | — (the hint pool's lines are about a letter) | each word's second miss | — |
| Merge hint (merge sorting, B-265: a card's second miss, the card and its partner pile glowing) | after his peek, happy, eyebrows up, a small pop, his eyes and a pointing mitten on the partner pile (up right, a little steeper, straight up, or across beside his head), then rest at 1.6 s | — | — (the hint pool's lines are about a letter) | each card's second miss | — |
| Board in (merge sorting, B-266: the round's cards dealt onto the board, after Round start) | eyebrows up, his head tilted 6°, his eyes on each place in turn as it was dealt (the top row left to right, the second row, then the place beside his head, 0.3 s apart), his hands at rest; then rest at 1.6 s | — (the deal's paper slides are the board's, made in code) | — | each merge sorting round | — |
| Card in (sorting bins, B-258: a new card slides onto the rail, the round's first after Round start) | eyebrows up, his eyes up at the card on the rail over him and along it from its left end to its right as if reading, his head tilted 6°, his hands at rest; then rest at 1 s | — (the card's paper slide is the bins', made in code) | — | each new card | — |
| Runner bump (runner, B-240: a row's sign hit him, a wrong pass, the one before a reveal, or a pass nobody steered) | dot eyes, worried eyebrows, shock hands, head a little turned, a wobble on his base (his body and mittens rock 5° three times); then rest, or on a wrong pass his Wrong check look after it, on the reveal his Third miss look | — (the bump's clang, or a thud, are the runner's, made in code; the bulb it costs fizzles, B-246) | — | always | — |
| Runner lane (runner, B-240: the kid steered him into another lane; not the reveal's slide) | his eyes and a small head turn toward the new lane, leading his slide and lean, then ahead again | — (the whoosh is the runner's, made in code) | — | each lane change, when no other moment plays | — |
| Runner demo (runner, B-241: a player's first runner round, its first word's first row waiting at the track's right edge for the kid's first tap while the ghost mitten taps the right gate's sign; the letters mode, B-263: a player's first letters round, each of its first word's first two letter rows waiting there for the kid's tap while the mitten taps the right letter's block) | after the picture's look, his tutorial point at the right gate: happy eyes, eyebrows up, a pop, pointing up, ahead or down from his lane (as Gate hint), his finger wagging; rest at 2.4 s while the mitten goes on (on the letters mode's second waiting row the point alone, as that row comes; it cuts short his glance at the letter just caught, due at the same moment) | — | — | once per player (the demo word; in the letters mode once on each of its two waiting rows) | — |
| Sort demo (sorting bins, B-259: a player's first sorting round, its first card waiting on the rail with no drop yet while the ghost mitten carries its ghost into the right bin) | after Card in, his tutorial point at the right bin: happy eyes, eyebrows up, a pop, his eyes and a pointing mitten on the right bin (as Bin hint: up right, a little steeper, steeply up, straight up, or his left mitten over his left side), his finger wagging; rest at 2.4 s while the mitten goes on | — | — | once per player (the demo word) | — |
| Merge demo (merge sorting, B-267: a player's first merge sorting round, its board dealt with no join yet while the ghost mitten carries a card's ghost onto the other card of its theme) | after Board in, his tutorial point at the target card: happy eyes, eyebrows up, a pop, his eyes and a pointing mitten on it (as Merge hint: up right, a little steeper or straight up), his finger wagging; rest at 2.4 s while the mitten goes on | — | — | once per player (the demo round, until the kid's first join; again for a new target) | — |
| Plate fell (screw puzzle, B-236, B-248: a tap takes out a plate's last bolt and the plate falls off the board as the bolt leaves; it comes instead of Bolt placed when both happen) | as Block placed; about 1 in 5 times excited instead: wide eyes, eyebrows up, a gasp and a pop, eyebrows jumping, then rest | — (the plate's clang is the puzzle's, made in code) | — | always | — |
| Tray letter (screw puzzle, B-248: the kid taps a letter that is not the word's next one, and it flies up to the tray, a bulb on the TV's plate going off) | half the time his "hmm": squinting, frowning, a mitten at his chin, looking up at the tray, then rest at 1.3 s; else as Block placed. He never points at a bolt | — (the tray's clink is the puzzle's, made in code) | — | always | — |
| Tray snap (screw puzzle, B-248: letters in the tray snap into their slots, after a move or as a new word starts; it comes instead of Tray letter, Plate fell and Bolt placed when they happen together) | a small cheer: happy eyes, eyebrows up, one fist up, a small pop, looking up at the tray; rest at 1 s | — (each snap's click is the puzzle's, made in code) | — | always | — |
| Tray full (screw puzzle, B-248: a letter needs a tray slot and the tray is full; the round ends after this word) | covers his eyes, dot eyes, worried eyebrows, then rest at 1.4 s (never sad) | — (the thunk is the puzzle's, made in code) | — | always | — |
| All slots filled | points at the dome, eyes wide; about 4 in 10 times extra excited (double pop, finger wagging, eyebrows jumping); from the third round, as Block placed | clack (made in code, an effect; B-246) | none (B-226: his `press` line may come later, Press nudge) | first 2 rounds since the page was loaded (not stored) | — (his `press` line: Press nudge) |
| Press nudge (B-226: All slots filled, and the kid has neither pressed the dome nor moved a block for a random 4–7 s; a move or a press cancels it and the next fill starts the wait again; not the tutorial word) | his point at the dome, as All slots filled (he is still pointing) | — | `press`; only while he is quiet | at most once per word, in the first 2 rounds since the page was loaded (where All slots filled points at the dome) | rare (1/3) |
| Dome nudge (the word answered, correct or revealed, and the dome not pressed 4s after the answer; again every 8s until it is) | points at the dome (eyes wide, eyebrows up, head turned to it), pops up, wags the pointing finger, then rest | — | `press`, only on the word's first nudge (B-226); only while he is quiet | every 8s | rare (1/3), the word's first nudge only |
| Kid idle 10s | thinks (squint, frown, fist at his chin), sinks, then every few seconds peeks over the edge with no hands showing, looking left and right, until the kid's next input | — | `idle`; each peek, as he comes up: `peek` (a whisper); both only while he is quiet | once per word, while the word is open (an answered word gets the dome nudge instead) | `idle` rare (1/3); each `peek` rare (1/4) |
| Wake up (the kid's next input after the idle sink) | pops up, eyes wide | — | `wake` | after Kid idle | sometimes (1/2) |
| Greet (a player tapped on the start screen; the theme screen comes up; 2026-10-24) | on the theme screen, once its fade has cleared: he waves with both hands, happy eyes, eyebrows up, a pop; then rest, looking up at the cards (the start screen keeps its still, waving robot) | — | `greet`; the tap is the one that unlocks the sound, so audio.js waits for a `greet` clip to decode (`waitReady`) instead of skipping it | each time a player starts | always |
| Tutorial: round start (a player's first word ever, `state.tutorial`; 2026-10-24) | as Round start, before the picture locks | — | none (the drag line comes as the picture locks) | the tutorial word only | always (no line) |
| Tutorial: drag (the picture has locked and the kid has placed no letter; coach.js `coachStep` 'drag'; instead of Picture shown) | points, eyes wide, while the ghost mitten carries a letter to the slot | — | `tutorial-drag` | the tutorial word only | always |
| Tutorial: press (every slot full; instead of All slots filled) | points at the dome, eyes wide, while the ghost mitten taps it | clack (made in code, an effect; B-246) | `tutorial-press` | the tutorial word only | always |
| Tutorial: done (the tutorial word checked correct; instead of Correct or 3 in a row) | as Correct: he watches the TV's win, then pumps (B-227) | the win's chime with the win; when it ends he says the word as on Correct, then a line of pool `tutorial-done`, else the word's gag, else `correct` | after the word: `tutorial-done`, else `gag`, else `correct` | once per player | always |
| Key earned (the round end of a round that brought a theme key; keys.js, human 2026-10-24) | on the round end, as the key pops in: wide eyes, eyebrows up, a pop, pointing at it; then rest with happy eyes | — | after his round-end line: `key` | when a round brings a key | always |
| Theme opened (a key opens a locked theme on the theme screen) | on the theme screen: wide eyes, eyebrows up, a gasp and a pop; then rest with happy eyes | — | `theme-open` | each theme opened | always |
| Box ready (B-254: the theme screen shows with the day's box ready, daily.js `boxState`; after Greet when both come) | beside the sticker book button: happy eyes, eyebrows up, a pop, his tutorial point up at the box in the top row's right end (his right mitten raised beside his head, its finger aimed steeply up at the box), his finger wagging; rest at 2.4 s, his eyes still on it | — | — | each time the theme screen shows a ready box | — |
| Box opened (B-254: a tap opens the ready box) | as Theme opened: wide eyes, eyebrows up, a gasp and a pop; then, as the gift rises out of the box, rest with happy eyes, looking up at it | — (the lamps' pings, the burst and the gift's sounds are the box's, made in code) | on a gears gift, as the gift rises: `gear`; no line for a bulb or a decoration | each box opened | always |
| Lab nudge (B-255: the lab button glows for the first time for this player, lab.js `newToBuy`, something new to buy; once per player, lab.js `nudged`; after Greet and Box ready when they come) | beside the sticker book button: happy eyes, eyebrows up, a pop, his point across at the lab button to his right (his right mitten a little over its rest, its finger aimed level at the lab button, within 15° of its centre), his head and eyes turned to it, his finger wagging; rest at 2.4 s, his eyes still on it | — | — | once per player, the first time the lab button glows for them | — |
| Stage map (B-243: the stage map shows, from any other screen) | beside the station played next: happy eyes, eyebrows up, a small pop, pointing at it (up at the thief's face when its boss waits), his finger wagging; his eyes calm at 2.4 s, the point held | — | — | each time the stage map shows | — |
| New game (B-237: a new game's crate on the stage map or the round end) | drawn still from his puppet parts, not the console's puppet: `plateFell`'s excited look (wide eyes, eyebrows up, the gasp, head a little turned), his eyes on the crate; he pops up from the bottom left as the crate lands, his eyebrows jump and he bobs twice, then sinks as it goes (character.js `CRATE_POSE`, `crateLook`) | — (the crate's thud, creak and burst are made in code) | — | once per game per player | — |
| Wrong check | confused eyes, puzzled eyebrows, head-shake, shrug | — (the bulb it costs fizzles, made in code; B-246) | `wrong`, else `mumble` | always | sometimes (1/2) |
| The word's second wrong check (his letter comes; B-231) | ducks to his eyes (no hands), looks left and right, shivers, comes back | — (the bulb it costs fizzles, made in code; B-246) | `mumble` | always | sometimes (1/2) |
| Second miss: his letter (B-206; the word's own second wrong check) | when the peek ends: happy, small pop (half the pop), points up at his letter | — | after the line before it: `hint`, then his letter's name (`letters/<letter>.mp3`, "Eigh!" … "Zee!"), or the name alone | always | always |
| Boost given (`boostGiven`, B-219: a boost the kid paid for) | as his letter lands in its slot (or as the clean-up's extra blocks have puffed away): his second-miss letter's steps, happy, small pop, points up at it | — | as it lands, by the boost: `boost-slot` (Remember this one), `boost-first` (First letter), `boost-clean` (Clean-up); then, for a letter, its name, or the name alone | every boost | always |
| Third miss (the word's own third, or the round's last bulb going off, which then ends the round after the word; B-231) | covers his eyes (dot eyes, worried), then relief (happy eyes) as the blocks fly in | — (the bulb it costs fizzles, made in code; B-246) | `reveal-open` | always | always |
| Correct | while the TV's win plays (1 s, B-227) he watches it: looks up at the TV with happy eyes, his hands at rest, no pump, no talk; when it ends: fist pump, happy eyes, pop | the win's chime (made in code, an effect) with the win; when the win ends he says the word, clean and complete (the word's own clip, as his voice), then one line: the word's gag (`gags/<theme>/<word>.mp3`, or its `-2`, at random), else a line of pool `correct`; with neither, the word alone (B-246); a brass clink as each of its cogs lands in the gear counter (made in code) | after the word: `gag`, else `correct` | always | always |
| 3 correct in a row (the third only; the 4th and 5th in a row are Correct again, so each says its gag; human, 2026-10-24) | he watches the TV's win as on Correct (B-227); when it ends: two fists pumping, double pop, cap sparks | the win's chime with the win; when it ends he says the word as on Correct, then a line of pool `streak`, else the word's gag, else a line of pool `correct`; with none, the word alone (B-246) | after the word: `streak`, else `gag`, else `correct` | once per run of 3 | always |
| Round end | left of the stars, once the screen's fade has cleared: claps (2–3 stars: happy eyes, a small pop, his mittens clapping) / rest pose (0–1 stars, never sad) | the fanfare (made in code, an effect: three bright notes rising, about 0.64 s; B-230) as the screen shows; his line when it ends, never under it; nothing of the last word's voice plays on | after the fanfare, by the stars: 3 `end-high`, 2 `end-mid`, 0–1 `end-low` | always | always |
| Stage cleared (B-244: the round end of a round that cleared its stage, whatever the stars; in place of Round end) | left of the stars, as the cleared stage's bulb flares: the streak look (happy eyes, eyebrows up), both fists up and pumping with a double pop and his cap's sparks; then he claps (with a key, his point at it as it pops in comes instead) | the fanfare as the screen shows (as Round end); the bulb's power-up and the thief's cackle are the moment's, made in code | after the fanfare: `stage`, else his stars' end line | each round that clears its stage | always |
| Speaker locked (from B-219: a boost the kid can't afford; the speaker always plays the word since B-215) | head-shake, frown, shrug | a dud latch, two low clicks 60 ms apart (made in code, an effect; B-246), with the gear counter's flicker | `no-gears` | every time | always |

Voice lines: his new voice (pre-generated AI voice; `tools/voices.py`
makes the clips into `static/voice/`, read-only content, and
`static/voice/manifest.json` lists them; the lines are
`content/voice/robot-lines.json`'s pools and each word's gag and Hebrew
guess in `content/voice/word-lines.json`) arrives in batches. The game
plays what the manifest lists. On each moment he says a random clip of
the first pool in "His lines" that has one (`robot/<pool>-NN.mp3`; the
word's gag and Hebrew guess are its own clips); a moment with no new clip yet says nothing of his voice (B-246: the prototype clips in `static/sounds/` are no longer played; its effect still plays). On a correct check he first watches the TV's
win (1 s, B-227: none of his voice starts during it), then says the word
himself, then his line after it (B-223, the two Correct rows above); after his
letter lands (the second miss, a letter boost) he says its name (B-224).
The word he says and his lines are his voice, so he talks with them
(Talking, above), while the word the speaker plays is not. A moment that
comes on its own (the picture, kid idle and his peeks, the press nudge,
the dome nudge) says its line only while he is quiet: due while one of his clips plays,
it is dropped, never cutting him. How often he talks (B-226; the Says
column, character.js `CHATTER`, starting values the human tunes): an
always moment says its line every time; a sometimes or rare one says it
at its chance, and never while he talks or for 8 s after a clip of his
voice ended or was cut (`TALK_GAP`); the always moments and the word
itself are never dropped. A dropped line drops only his voice: his pose,
his moves and the effects (the clack, the latch, the fanfare) play as ever, and nothing plays in its place. Pools not wired yet: `murmur`,
`reveal-close`, `sticker`, `boost-slow` (BACKLOG
"Later / not now").

## Rules
- The target word is always spoken clean and complete; a quirk may
  follow it, never replace it.
- One voice clip at a time; a new clip cuts the previous one, except the
  target word.
  Never cut means by another clip: a speaker tap starts the word again
  from the speaker, and leaving the word (next, round end, back) stops
  the word he is saying and drops his line, as it stops the speaker's
  word (B-223).
- When the word's clip is not ready at a correct check, the word's gag
  is skipped too; a shared line plays alone, else nothing more (a gag
  never plays without the word).
- He never covers the rail, the blocks or the console controls.
- No English text from him on screen, ever.
