# Flip — progression and help (stages, gears, boosts)

Source: the human's Claude Doc "Flip — Progression & help system"
(decided 2026-10-13, lever rule 2026-10-15), copied here on 2026-10-21 so
agents can read it. "Build decisions" fills the doc's open questions with
starting values; the human may change any of them. Backlog: M4.

## Principles
- **A learning game, not a business.** Gears are earned only by playing
  and spent on boosts and lab decorations (B-253, the lab screen's shop);
  new themes open with theme keys (below). No real money in the
  game now.
- **The word is always hearable, on every stage.** The robot forgot the
  spelling, not the word. The speaker always plays the word.
- **No level picker.** Stages replace the three level buttons.
- **Help fades as the kid improves; earned help replaces it.**
- **Works without reading.** Stages, rewards and boosts are icons,
  lights, numbers, sound and the robot. Never English text.

## Stages
Each theme runs through its stages in order: 1, 2, 3, 4, 5, then `long`
(the theme's 7–10 letter words). A stage is the theme's words whose
`stage` field has that value (the word list puts 5 words in each of 1–5
and about 8 in `long`). A stage with no words in the data is skipped. A
new theme starts at its first stage.

Each stage turns one or two dials, never all at once:

| Stage | Words (from the word list) | Given letters | Extra letters | Right letters the lever keeps |
| --- | --- | --- | --- | --- |
| 1 | 3 letters, every letter heard | first letter, locked | 0 | lock |
| 2 | 3–4 letters, blends | 0 | 0 | lock |
| 3 | letter pairs (sh, ee, ck, oo) | 0 | 1 | lock |
| 4 | one trick (silent e, oa, ai) | 0 | 2 | lock |
| 5 | tricky or 6 letters | 0 | 2 | lock |
| long | 7–10 letters, in chunks | 0 | 0 | lock |

Extra letters are the beginner confusions first (round.js `CONFUSIONS`).
A round's stage rules apply to every word in it, review and fill words
included. All numbers are first guesses to tune in play.

**Clearing a stage.** A stage is cleared when every one of its words has
been checked correct at least once (with or without help; a word the
robot revealed does not count). The stage's boss then opens, and the
next stage opens once the boss is beaten (Bosses, below). A cleared
stage stays cleared, even if more words are added to it later.

**Rounds.** Rounds stay 5 words. A round of a stage takes, in this order:
up to 2 of the theme's missed words (`MISSED_BACK`), only words of this
stage or an earlier one (a miss of a later stage waits for its stage;
human, 2026-10-25); then the
stage's words not yet solved; then its solved words; then review words
from the theme's earlier stages. Only while a theme's data is still
partial (the voice batch has not landed), words from its next stages
fill the rest. The 5 are played in random order.

**Replay.** The kid can play any cleared stage again, and the current
one. A replay earns gears and stickers like any round.

## Bosses
Every stage ends with a boss, the thief bot (B-232, human 2026-11-07; the
approved mock is `design/reference/boss-thief.html`): a memory game
against the clock. Match each picture with its word before the thief
walks the fuse to the vent with the stolen part. The boss trains
reading the stage's words (the rounds train spelling them); its fake
cards train telling a right spelling from an almost-right one.

- **The gate.** A stage's boss opens once the stage is cleared. The next
  stage opens only when the boss is beaten; theme keys are still earned on
  clearing. Saved per player in progress.js (per theme `bosses`, the
  stages whose boss is beaten, and `bossLosses` per stage). A save from
  before the bosses counts its cleared stages' bosses as beaten (nobody
  loses an open stage).
- **Ways in.** On the stage map a cleared stage whose boss waits shows
  the thief's face on its station, pulsing; a tap starts the boss (a
  beaten one shows the stage's part instead, and a tap replays the stage). The
  round end of a round that just cleared a stage shows a thief button
  that starts it at once; the kid can also leave and come back.
- **The deck.** The stage's words, a picture card and a word card each:
  the theme's missed words of this stage first, then the rest at random.
  Plus fake word cards: a real word of the deck with a near spelling (two
  neighbouring letters swapped, or a look-alike letter: c/k, s/z, b/d,
  i/e, o/u and the like; the first letter kept; never a real word). Fakes
  look exactly like word cards. Dealt face down in rows of 5.
- **The table** (one table, starting values to tune in play; the seconds
  to the vent about 20% less than B-232's since B-247, human 2026-12-16):

  | Stage | Pairs | Fakes | Seconds to the vent | The robot reads a word card |
  | --- | --- | --- | --- | --- |
  | 1 | 5 | 0 | 60 | when flipped |
  | 2 | 5 | 0 | 56 | when flipped |
  | 3 | 6 | 2 | 68 | only on a match |
  | 4 | 6 | 2 | 64 | only on a match |
  | 5 | 6 | 3 | 60 | only on a match |
  | long | 6 | 3 | 76 | only on a match |

  A stage with fewer words than its pairs uses all it has. The robot
  reads with the word's own clip; a fake is never read.
- **Play.** The kid flips two cards. A picture and its own word card: a
  pair; the robot says the word, a zap knocks the thief back along the
  fuse (two pairs in a row: further), the pair leaves the table. Any
  other two, a miss: he laughs and they turn back; on every second miss
  (misses 2, 4, ...; `SWAP_EVERY` 2, a starting value; B-247, human
  2026-12-16) he also swaps two face-down cards in plain sight. A fake with its own word's picture: its wrong letters turn
  red, a bubble shows the right spelling, the robot says the right word,
  the thief jumps a step ahead; the fake stays on the table.
  A second tap on the first card up, a word card, calls it a fake (B-234;
  no new button, so nothing on screen gives a fake away). Only on the
  stages whose boss deals fakes (stages 3 to 5 and long); a second tap on
  a picture card, on stages 1-2 or while a beat plays does nothing, and
  one less than 500 ms after the flip (`RETAP_MS`) is ignored, so a fast
  double-tap never costs a turn. A fake: caught; its wrong letters turn
  red, it fixes itself as at the end, the robot says the right word, it
  zaps the thief back (the small knock-back), +1 gear, and it leaves the
  table (it is not shown at the end); he stops meanwhile, as for a pair,
  and the pairs in a row stay. A real word card: the second flip is given
  up, as a miss (he laughs, it turns back, and on every second miss he
  swaps two cards).
- **The clock is the thief.** He walks to the vent at the stage's speed,
  riding the burning end of one thick fuse bar across the top of the
  table (B-247, human 2026-12-16, in place of B-232's lit track, its lamps
  and the vent's alarm lamp): the bar is what is left of his way, full at
  the start, empty at the vent, green while more than half is left, amber
  down to a quarter, then red (starting values); a knock-back refills it
  a little, a push drains a step; in its last 5 seconds it shakes a
  little and ticks. No numbers, no words. When the last pair is found,
  the fakes still on the table are shown and fix themselves, and he
  bursts.
- **Win and lose.** Win: 1 to 3 stars by how far he was from the vent
  (under 45% of the way 3, under 75% 2, else 1), gears 1 per pair, +1
  for a second pair in a row, +1 per fake called out (B-234), +2 for the win, the boss beaten. Lose (he
  reaches the vent): the gears earned stay, nothing else is lost; a retry
  is offered. After 2 losses on the same boss he walks 10% slower, 10% more
  per further loss (at most 30% slower); beating him resets it.
- **The part goes into its machine** (B-249, human 2026-12-16; `machine.js`).
  Each stage's boss guards one part of the theme's machine: stage 1 a
  motor, 2 a drum, 3 bellows, 4 organ pipes, 5 a horn, long a big bulb
  (the Parade Organ's six, for every theme until M9 designs each theme's
  machine; the machine is a still placeholder until then). A stage's part
  is in its socket once its boss is beaten (progress.js `bosses`; a save
  from before the bosses counts its cleared stages', as the map does); an
  empty socket shows the part's outline. The machine is whole only with
  all six. On a win's end card the part flies from the console's window
  into its socket and clicks in (about 1.5 s; a tap skips to the end);
  with the last part the machine powers on once (about 2 s) and stays
  lit. Every win plays it, a replay's too (the thief stole it again).
  Where beating the boss opens a new game, the crate comes after, on the
  stage map. The stage map shows the machine small beside the theme's
  picture, and the thief holds the stage's own part (the boss screen, the
  lost card, the round end's peek, B-244).

## Games
A round plays one game for all of its words (B-233, M8; human
2026-11-26/27), on the same words, bulbs, gears, missed words, stage
progress and bosses. The games and the stage each opens with (`games.js`
`GAMES`; classic and the screw puzzle are built (B-236; one board per
round since B-248), the runner is
built (B-239), gates mode, and its letters mode (B-261), and the sorting
bins (B-257), and merge sorting (B-265); each game joins the table when it
is built, and build order is not unlock order):

| Opens with stage | Game | Kind | Counts toward clearing | Words |
| --- | --- | --- | --- | --- |
| 1 | classic (today's) | spelling | yes | the round's |
| 2 | runner, gates mode | recognition | no | the round's |
| 3 | screw puzzle | spelling | yes | the round's |
| 4 | sorting bins | recognition | no | solved words, across themes |
| 5 | runner, letters mode | spelling | yes | the round's, solved words first |
| long | merge sorting | recognition | no | solved words, across themes |

- **Unlocking.** A game is unlocked once its stage is open (cleared, or
  the current stage) in any theme, so it unlocks once, not per theme. A
  game a player was given stays theirs: the screw puzzle opened at stage 2
  until the runner was built (B-239), and a player whose crate for it has
  played (`newgame.js`) keeps it, and its icon on the shelf, though it now
  opens at stage 3.
- **The pick.** As a round starts: a recognition game with chance
  `RECOGNITION_SHARE` (0.25), one of the unlocked ones at random, but
  never right after a recognition round (recognition rounds must not slow
  the way to the next machine part); otherwise a spelling game: classic,
  or with chance `OTHER_SHARE` (0.5) another unlocked spelling game at
  random, never the same one as the round before (with only that one,
  the round is classic). With only classic unlocked, every round is
  classic. A game playing the solved words is left out while the player
  has fewer than its `minWords` solved words, and one with `minThemes`
  (the sorting bins, B-256, and merge sorting, B-265) while fewer than
  that many themes have its `perTheme` solved words each. The first word's tutorial
  is always classic. The last round's game is kept per player
  (`lastgame.js`), so the rules hold across reloads. Both shares are
  starting values to tune in play.
- **What counts.** Every game writes a word's result the same way and
  ends its round the same way. A recognition game's results do not count:
  its words are not solved (so they cannot clear a stage) and earn no
  sticker, and a missed word it gets right stays missed (recognizing a
  word is not spelling it; it comes back in a spelling game). Its gears,
  bulbs, stars and misses are as in any round. Bosses stay as they are,
  whichever games a stage's rounds played.
- **The screw puzzle** (M8a, B-235, B-236; redone by B-248 after the
  2026-12-16 playtest; `screw.js`; on the play screen `screwview.js` and
  `screwfx.js`): it opens at stage 3, since the runner is built (B-239);
  stage 2 before. A spelling game on one board for the whole round: every
  letter of the round's words is a bolt on a pile of see-through plates (3
  to 5 layers deep), in the bench's place (the TV with its picture and
  tune-in, the rail's slots, the speaker and the dome stay as in classic).
  The game serves the round's words one at a time, in the round's order;
  there are no levels inside a round. A tap on an uncovered plain bolt (no
  letter) unscrews it into a cup on the console, at the lever's place:
  free. A tap on an uncovered letter bolt that is the word's next letter
  (any bolt of it) sends it into the next empty slot. Any other letter (a
  later letter of the word, a later word's, a spare) goes to the first
  free slot of the tray, and the tray is the round's bulbs: as many slots
  as the round has bulbs (3, up to 5 with spare bulbs, `bulbs.js`), drawn
  as those bulbs on the TV's plate; a letter in a slot turns its bulb off,
  a slot freed turns it back on, and a letter in the tray costs nothing
  else. After every move, and when a new word starts, a letter in the tray
  that is the word's next one snaps into its slot, again and again while
  one is there. A letter that needs a tray slot when the tray is full
  stays on its bolt and the round is over (the round's usual end, as when
  its last bulb goes off): the words not finished are missed. A bolt under
  a plate above it is covered (seen through it, dimmed) and takes no tap;
  a plate falls once all its bolts are out. A word is done when its last
  slot fills (the TV's win and the robot's correct moment, then the dome
  goes on to the next word); it is clean (its sticker) when no letter went
  to the tray while it was the word on the TV, and it counts toward the
  stage. There is no check press, no lever, no hint, no robot letter and
  no reveal, and boosts are off. On stage 1 each word's first letter
  starts in its slot with no bolt for it; the stage's extra letters are
  not used (the board's spare letters take their place). The board
  (`makeBoard`): every letter the words need, 2 to 4 plain bolts and 0 to
  2 spare copies of their most common letters (never a letter that is in
  none of the words), at most about 12 bolts free at the start, no plate
  edge across a bolt's head; a solver (`solve`) keeps only a board won
  with the round's tray in at least 2 ways (different orders the plates
  fall in, counted to 10), drawing again up to 200 times, then with a
  layer less. A round has 5 words when their letters fit one board, else
  4, down to 2 (long words; `fitRound`), and a stage where not even 2 fit
  plays classic. Its numbers are starting values to tune in play
  (`BOARD`).
- **The runner, gates mode** (M8b, B-238; `runner.js`, its rules; on the
  play screen, built (B-239): `runnerview.js`; it opens at stage 2). It is a
  recognition game: a picture shows on the TV and the kid steers the
  robot through the gate that carries its word. The bench becomes a test
  track of three lanes, and he runs on it (the TV, the rail, the speaker
  and the dome stay). Rows of three gates roll in from the track's right
  edge toward him, one word per lane: the picture's word and two other
  real words of its theme, never misspelt (telling a right spelling from
  an almost-right one is the boss's job): one sharing its first letter
  when the theme has one, the other the nearest in length (the same
  length, then one letter more or less, then any), both from the round's
  stage or an earlier one first (a later stage's, the nearest first, only
  when those run out). A tap on a lane (or a swipe up or down, or the
  arrow keys) moves him there, and the lane he is in when a row reaches
  him decides. The right gate answers the word: its letters fill the
  slots (the rail shows none until the word is answered, as their count
  would give its length away), the word is correct, and the dome goes on
  to the next word. Another gate he was steered into is a wrong check, as
  in classic: a bulb off and one of the word's own misses; then the same
  three words come again, the lanes shuffled (the word in another lane).
  From the word's second miss the right sign glows on every row; on its
  third, or when the round's last bulb goes off, he steers himself into
  the right lane and passes it, and the word is revealed (missed). A row
  that reaches him at another gate with no tap on the track since it
  appeared counts as no answer (no bulb, no miss), and the next row waits
  at the edge until the kid taps a lane; at the right gate with no tap
  the word is correct. A hidden page holds the row. It has no lever, no
  check press and no boosts, and the stage's letters rules do not apply
  (no letter given, no extra letters: the slots stay empty until the
  answer). It plays without sound: every cue is the picture, a word, a
  light or motion. The tutorial word stays classic. Its numbers are
  starting values to tune in play (`RUN`): `approachMs` 5000 for a row's
  trip to him, plus `perLetterMs` 250 for each letter of the row's longest
  word over 4 (5 s for cat, 6.5 s for helicopter), `leadMs` 600 from the
  picture's lock to the word's first row, `gapMs` 900 from a row passing
  him to the next, `slideMs` 180 for his slide between lanes, and
  `runnerX` 0.22, his place across the track.
- **The sorting bins** (M8c, B-256; `sort.js`, its rules; on the play
  screen, built (B-257): `sortview.js`; it opens at stage 4). It
  is a recognition game: a word card comes with no picture, and the kid
  reads it and puts it in its theme's bin. While a card waits the TV is
  off (the picture would give the answer away). The card slides onto the
  rail (there are no slots), and the bins stand in one row in the bench's
  place, each with its theme's picture on its label and a lamp: 2 to 4
  bins, in the theme screen's order, so each bin keeps its place from
  round to round. A theme gets a bin when the player has solved at least 3
  of its words that its data still has; the game plays only with at least
  2 such themes (`games.js` `playable`, `minThemes`), and its crate comes
  only once it is both unlocked and playable. A sorting round needs a bin
  for the round's theme: when the round's theme has none, that round is
  classic. The round's 5 cards are solved words of the bin themes, taken
  one theme at a time in turn, starting with the round's theme (the others
  in a random order): a random solved word from each, then shuffled, so
  every bin gets at least one card (2 bins: 3 and 2; 4 bins: 2, 1, 1 and
  1). The kid drags the card into a bin, or taps a bin and the card goes
  there (each bin's column of the bench, from the rail to the console, is
  its tap and drop area); let go outside a bin, it slides back onto the
  rail, which counts as nothing. A sorting round's other bins' data come
  with it, so a card of any bin's theme shows its own picture, says its
  own clip and plays its own win; its stage progress is the round's
  theme's, as in any round, and its words count for none (a recognition
  game's). The right bin answers the word: the card stands in the bin
  and its lamp lights teal, the TV tunes in to the word's picture, and at
  its lock the word is correct (the TV's win, the robot's Correct moment,
  the gears) and the dome goes on to the next word; the cards sorted stay
  in their bins for the rest of the round. Another bin is a wrong check,
  as in classic: the card springs back onto the rail and the bin's lamp
  flashes red, a bulb off and one of the word's own misses. On the word's
  second miss the right bin's label glows amber (his hint) and the robot
  points at it; on its third, or when the round's last bulb goes off, the
  card flies into the right bin by itself, the TV tunes in, and the word
  is revealed (missed). The speaker plays the word, as ever. It has no
  lever, no check press and no boosts, and the robot's Picture shown and
  its Hebrew guess are left out (the guess would say what the card
  means). A word sorted wrong is a miss of its own theme (it comes back in
  a spelling round of that theme); a word sorted right stays missed if it
  was. There is no struggle swap: the cards are words the kid has already
  spelled. Its numbers are starting values to tune in play (`SORT`):
  `size` 5, the round's cards; `perTheme` 3, the solved words a theme
  needs for a bin; `minThemes` 2, the bins a round needs at least; and
  `maxBins` 4, the bins at most.
- **The runner, letters mode** (M8d, B-260; `letterrun.js`, its rules, on
  the runner's clock and steering; its play screen, built (B-261): the
  runner's track, `runnerview.js`, each gate a letter block; its feel,
  built (B-262): the letters' flight, the pace and its sounds; it opens at
  stage 5).
  It is a spelling game on the
  runner's track: the TV shows the word's picture, and the kid steers the
  robot through the gates that carry the word's letters, in order. The play
  scene is a runner round's (the TV with its picture and tune-in, the plate
  with the bulbs, the rail, the speaker and the dome, the track in the
  bench's place and the robot running on it). Unlike gates mode, the slots
  show from the start, empty, as in classic (the kid spells the word, so
  its length is no secret), and the next empty slot wears a soft amber
  ring. On stage 1 the first letter is given, locked; no stage has extra
  letters (the gates' wrong letters take their place). Rows of three gates
  roll in from the track's right edge, each gate holding one letter on a
  letter block: the next slot's letter, one of its confusion partners when
  it has one (round.js `CONFUSIONS`: b for d, e for i; at random when it
  has two, as c has k and s), and a later letter of the word that differs
  from it (the nearest after it first, else an earlier one), so the kid
  must know the order; a random letter fills a place still empty, no letter
  comes twice, and the lanes are random. A tap on a lane (or a swipe up or
  down, or the arrow keys) moves him there, and the lane he is in when a
  row reaches him decides. The right letter is caught: it flies into the
  next slot and locks there, and the next letter's row rolls in as the
  caught one rolls off, a little quicker for each letter caught on the
  word, so a long word gathers speed (each word starts calm again). When
  the last slot fills the word is correct (the TV's win, the robot's
  Correct moment, the gears, and its sticker when it is clean), and the
  dome goes on to the next word. A wrong letter he was steered into is a
  wrong check, as in classic: no letter goes in, a bulb goes off and one
  of the word's own misses counts; then the same three letters come again,
  the lanes shuffled (the right one in another lane). On the word's second
  miss he remembers that letter: its block glows amber on every row until
  it is caught (then the next letters are the kid's again), and he points
  at it. On its third, or when the round's last bulb goes off, he slides
  himself into the right lane and catches it, and the word's other missing
  letters fly into their slots: the word is revealed (missed). A row that
  reaches him at a wrong letter with no tap on the track since it appeared
  counts as no answer (no bulb, no miss): the same letters come again, and
  the row waits at the edge until the kid taps a lane; at the right letter
  with no tap he catches it. A hidden page holds the row. It has no lever,
  no check press and no boosts; the speaker plays the word on every stage,
  and the tutorial word stays classic. Its words are the round's, picked
  as classic's (`pickRound`), so it moves the stage on like any spelling
  round, and it plays them solved words first (round.js `solvedFirst`: the
  words the kid has solved, then the new ones, each group in the round's
  order), so the kid learns the speed on words already spelled; the
  struggle swap works as in classic. Its numbers are starting values to
  tune in play (`LETTERS`): `approachMs` 3600 for a letter row's trip to
  him for the word's first letter, `stepMs` 150 quicker for each letter
  caught on the word, never under `minMs` 2700 (`letterMs`), and
  `catchGapMs` 500 from a caught letter to the next letter's row (the time
  the caught row takes to roll off, so one row is on the track at a time);
  after a wrong or idle pass the next row comes `RUN.gapMs` (900) later,
  and the word's first row `RUN.leadMs` (600) after the picture's lock, as
  in gates mode.
- **Merge sorting** (M8e, B-264; `merge.js`, its rules; on the play
  screen, built (B-265): `mergeview.js`; it opens with the long stage). It is a recognition game on the player's solved words across
  themes: same-theme word cards merge into crates, crates into the full
  bin. The play scene stays (the TV, the plate with the bulbs and the
  counter, the rail, empty since there are no slots, and the console with
  the robot behind it, the speaker and the dome), and a board fills the
  bench's place. It has five places: two rows of two over the robot's
  head, and a fifth at the bottom right, beside his head. His corner at
  the bottom left stays empty, so at rest nothing covers him. The round's
  five words are each on a card in the sorting card's look, dealt at
  random into the five places: 3 random solved words of the round's theme
  and 2 of one other such theme, picked at random; no word comes twice.
  The cards have no picture, and the TV is off until a word is answered
  (a picture would give the theme away). The kid drags a card onto another
  card of the same theme, and they join. Two cards make a crate (the
  sorting bin's wood, no label), both cards standing in it, the newest in
  front and the other raised behind it, so both words show. A crate is
  dragged like a card: a card dropped on a crate of its theme joins it,
  and so does a crate dropped on a card. A pile that holds every card of
  its theme on the board (3 for the round's theme, 2 for the other) is
  **the full bin**: its label comes on with its theme's picture, its lamp
  lights teal, and it takes no more drags. A pile let go anywhere else
  slides back to its place, which counts as nothing. A right join answers
  each card in it that had no answer yet (the dragged card, or the card a
  crate was dropped on, and on two loose cards both): the TV tunes in to
  the answered word's picture (on two loose cards the dragged one's), and
  at its lock the word is correct (the TV's win, the robot's Correct
  moment, in which he says the word and on two loose cards the other
  card's word after it, and the gears). The board stays live: the kid can
  join again at once, and a new answer cuts what is playing, as a new word
  does. A join of another theme is a wrong check, as in classic: the
  dragged pile springs back to its place and both piles flash red, a bulb
  goes off, and one miss counts for the loose card in it (the dragged one
  when both are loose); two crates, or a crate dropped on a full bin, cost
  the bulb only, since their words are answered already. On a card's
  second miss it glows amber with the pile of its theme it should join
  (the biggest, ties the lower place: his hint), and the robot points at
  that pile; on its third, or when the round's last bulb goes off, the
  card flies onto that pile by itself and its word is revealed (missed),
  and a loose card it lands on is answered. When the last bulb goes off
  the board stops, and the cards not joined yet are words not reached:
  they get no result. A tap on a card or a crate says its front card's
  word, the way the speaker plays the word, and the speaker plays the word
  on the TV, so the word is always hearable. It has no lever, no check
  press and no boosts. The dome stays unlit while the board plays; it is
  "next" once both bins are full, or once the round's last bulb has gone
  off, and that press ends the round. The robot's Picture shown and its
  Hebrew guess are left out, as in the sorting bins. A theme can play when
  it has a sorting bin (at least 3 solved words that its data still has);
  the game plays only with at least 2 such themes (`games.js` `playable`,
  `minThemes`), and its crate comes only once it is both unlocked and
  playable. A merge round needs the round's theme among them: when it is
  not, that round is classic. A word joined wrong is a miss of its own
  theme; a word joined right stays missed if it was. There is no struggle
  swap: the cards are words the kid has already spelled. Its numbers are
  starting values to tune in play (`MERGE`): `cards` [3, 2], the round's
  theme's cards, then the other theme's; and `size` 5, their sum, the
  board's places.
- **A new game** (B-237; `newgame.js`). When a game unlocks (a boss won, or a round's end), the next stage map or round end the kid sees opens with its crate: about 2 s, the robot excited, the game's icon flying to the shelf of game icons under the stage map's picture; a tap skips it. The player's first round of a game with a demo (the screw puzzle; the runner, B-241; the sorting bins, B-259; the runner's letters mode, B-263; merge sorting, B-267, on its board until the kid's first join, its mitten carrying a ghost of a card onto the other card of its theme while the robot points at that card) shows it on its first word with the ghost mitten (on the screw puzzle, B-248, its round serves first a word with 4 or more letters to place, and the mitten taps a plain bolt, the word's first letter, a later letter of the word, which goes to the tray, and then the next letter, which goes in as the tray's letter snaps in after it, then lets the kid go on; no tap of the mitten fills the word's last slot, so on a word with fewer letters to place it stops sooner and the kid's tap finishes it; on the runner the first row waits at the track's right edge while it taps the right gate's sign, until the kid taps a lane, and the robot points at that gate; on the sorting bins it carries a ghost of the first card into the right bin, on a loop, until the kid drops the card into a bin or taps one, and the robot points at that bin; on the runner's letters mode its first word's first two letter rows each wait at the track's right edge while it taps the right letter's block, until the kid taps a lane, and the robot points at that gate; from the third row on they roll), and that word's first wrong pass or drop costs no bulb (on the screw puzzle its first letter in the tray does not cost the word its sticker). Each is kept once per player (`flip.newgame.v1`); a player who had the game before B-237 gets both once, and one who played the runner before B-241 gets its demo once.

## Repetition and stickers
- **Missed words return** in the next rounds of their stage or a later
  one (`missed.js`; see "Rounds").
- **Sticker on a clean spelling.** A word's sticker is earned the first
  time it is checked correct on the first check with no boost. A word
  solved after mistakes, the free hint or a boost still counts toward
  clearing its stage, just not the sticker. Stars per round are
  unchanged.

## Help
**Free hint (every stage).** After the second wrong check the robot
places one right letter (unchanged, B-206).

**Lever rule (every stage).** After a wrong check, a pull keeps the
letters that check found right (those still in their slots) and locks
them; everything else goes back to the bench, also when the kid moved
some letters since the check. Letters placed after the check are not
judged by the lever, so it never works as a free check. Pulling again
right after (nothing moved since) starts the word over. Before the
word's first wrong check, the lever sends back everything. The given
first letter, the robot's hint letter and a boost's letter always stay. (Kept letters may
become draggable on later stages; not now.)

**Gears.** Earned only by playing, never lost:
- 1 gear per correct word
- +1 more for a clean word (correct on the first check, no boost)
- +2 for finishing a round (reaching the round-end screen)

**Boosts.** The robot does the helping, as part of his half-remembering:

| Boost | What happens | Cost (gears) | Offered when |
| --- | --- | --- | --- |
| Remember this one | Kid taps any slot that isn't locked; the robot puts the right letter there, locked (even if the right letter was already there) | 3 | a slot isn't locked |
| First letter | The robot places the word's first letter, locked | 2 | the first slot isn't locked |
| Clean-up | The extra letters leave the bench and any slot | 2 | the word still has extra blocks |
| Slow say | The robot says the word in parts (fi…sh) | 1 | later: needs the new voice clips |

Boosts must never work as a free check: what is offered, and what
glows, never depends on whether a placed letter is right.

## Guardrails
- **One boost per word** (start at 1, tune in play).
- **No boost before the first try.** Boosts open once every slot of the
  word has been filled at least once.
- **A boost costs the sticker on that try only.** The word comes back
  later; a clean spelling then still earns the sticker.
- **Two rewards, two jobs.** Stickers are the collection and never
  spent; gears are only for spending, on boosts and lab decorations
  (B-253).
- **No gears, no boost.** A boost the kid can't afford isn't spent: the
  robot shakes his head (his held-back-speaker reaction) and the gear
  counter flickers.
- **Struggle help.** Three words in a row that weren't clean (a wrong
  check, a boost or a reveal) → the next 2 words of the round are
  swapped for solved words from the theme's earlier stages, without
  telling the kid. None on stage 1, or when there is nothing solved to
  swap in.
- **Mistakes never cost gears.**
- **Bulbs for the whole round** (B-231; the kid's idea, decided by the
  human 2026-10-28, from stage 1). A round starts with 3 bulbs plus the
  kid's spare bulbs; the TV shows them (up to 5) and they do not refill
  on a new word. Each wrong check, on any word, turns one off; the first
  word's tutorial costs none, nor does a new game's demo word's first wrong pass or drop (B-237, B-241, B-259, B-263), nor merge sorting's demo round's first wrong join (B-267). Per word nothing else changes: the robot's
  letter after the word's own second miss, the reveal after its own
  third, the lever rule. When the last bulb goes off, the word on screen
  is revealed (it counts as missed and comes back later) and the round
  ends after it: the round end shows the stars for the words solved out
  of the round's 5 and records the round as any finished round (progress,
  missed words, gears, keys). Words not reached are not played and not
  counted as missed. In the screw puzzle (B-248) the bulbs are its tray:
  a letter in the tray turns one off and a letter snapping out of it
  turns it on again; there is no wrong check, and the round ends when a
  letter finds no free slot (the words not finished are missed).
- **A spare bulb for a perfect round** (B-231). Every word of the round
  correct on the first check with no boost earns one spare bulb for the
  next round, at most 2 held. The next round starts with them; a wrong
  check turns a spare off first, the spares still lit at the round's end
  are kept and the ones turned off are gone, so a perfect round can earn
  one again. Kept per player (bulbs.js).

## Coming back
Reasons to come back tomorrow (ROADMAP M11, approved by the human
2026-11-02; B-250, `daily.js`). The rules and the count came first (B-250);
the box on the theme screen shows them (B-254, `daybox.js`).

- **The day.** A day is the device's local calendar day (no server, no
  login). A day counts as played when the player finishes a round (its
  round end, also a round its bulbs ended early) or a boss (won or lost).
  A round or a boss left with the back arrow does not count. Kept per
  player.
- **The streak** is the number of days played in a row. A missed day sets
  it back: the next day played makes it 1. Nothing else is ever lost. A
  clock set back changes nothing (a day before the last day played counts
  as nothing, and the streak still shows).
- **The day's box.** The day's first finished round (or boss) makes it
  ready; it is ready after playing, not on arrival, so the streak counts
  play and the gift is earned by playing. A ready box waits, also past
  midnight, and there is at most one: days played without opening it
  still bring one box. Once opened it shows open for the rest of the day
  it was opened on; the next day's first round makes the next one ready.
  A box from yesterday opened today shows open, and today's first round
  still brings today's.
- **Its gift**, with `n` the streak on the day the box is from:
  - every 7th day in a row (7, 14, 21, ...): a decoration for the lab of
    the dearest price the player does not own yet (one of them at random);
    with none left, 16 gears (2 x the most gears);
  - any other day, at random by weight: gears (0.6): 4 on the first day of
    a streak, one more each day in a row, up to 8; a spare bulb (0.2),
    only while the player holds fewer than 2 (the most, `SPARE_MAX`); a
    decoration (0.2) of the cheapest price not owned, only while one is
    left. A kind left out gives its weight to gears.
  - The draw is seeded by the player and the box's day, so the same box
    always holds the same gift.
  - No sticker: a word's sticker means it was spelled clean, and a box
    can't give that.
- **`BOX`** (starting values, to tune in play): `gears` 4, `perDay` 1,
  `maxGears` 8, `week` 7, `weights` gears 0.6, bulb 0.2, decor 0.2.
- **Where it is (B-254).** The day's box sits at the right end of the
  theme screen's top row, a small wooden crate with a brass latch and a
  round lamp. Waiting: its lamp dark (a tap only rattles it). Ready: its
  lamp lit amber, a glow round it, rocking now and then, and on a 7th day
  trimmed in amber bands with a star on its lid; the robot points up at it.
  Opened: its lid open, empty and dimmed; it takes no tap.
- **Opening it (B-254).** A tap on the ready box saves its gift at once
  (a reload mid-moment loses nothing) and plays about 2.6 s: the box flies
  to the middle and grows; under it a strip of 7 day lamps lights up to
  today's place in the streak's week (`(n - 1) mod 7 + 1`, the 7th bigger
  with a star) and today's lamp flares; the box shakes, its lid bursts
  off, and the gift rises and flies where it goes: gears as cogs into the
  header's gear counter (the robot says a `gear` line), a spare bulb into
  the player's picture button, a decoration to the lab button. The box is
  then back in its spot, open. A tap skips to the end.

## Build decisions (2026-10-21, starting values)
These answer the doc's open questions so the build can start; each can
change.
- Stages are per theme, not one ladder for the whole game. The doc's
  "15 words to clear a stage" was written before the word list; a stage
  is now the theme's 5 words of that stage.
- Progress is saved in the kid's browser for everyone (like the sticker
  book); saving it to an account comes with login.
- Theme keys (human, 2026-10-24; replaces "all themes stay open"):
  Animals and Food are open from the start. Clearing a theme's first
  stage earns a key, and the kid picks which locked theme it opens. A
  kid who finishes 6 rounds in a row without a key, holding none, gets
  one anyway, so nobody stays stuck with the same themes, and
  a theme is not bought with gears (they buy boosts and, since B-253,
  lab decorations). Keys are per player (keys.js).
- Slow say waits for the robot's new voice clips.
- Struggle help takes the nearest earlier stage's solved words first (each
  stage's at random), keeps a next word that already is one, and swaps
  fewer than 2 when fewer are solved; the swapped-in words play by the
  round's stage rules.

## Open questions (for play-testing)
- Are 5 words per stage and "every word solved once" the right bar?
- Gear amounts and boost costs.
- Should kept letters stay draggable on later stages?
- How stages look: lab rooms or machine upgrades (a Claude Design
  session; the first build uses the interim screen style).
