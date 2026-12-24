# Flip — visual and feel contract

## Direction
A homemade 1960s retro-tech word machine in an inventor's lab. The kid
operates the machine; it should feel like playing with a gadget, never
like filling in a worksheet. Handmade, claymation-like, warm lamp light,
real depth. Humour comes from the machine being homemade and a bit
unreliable, and from the robot. Not babyish, not flat, not neon.

Approved mockup: `design/reference/play-screen-v5.png` (play screen).
Implement to it; do not reinterpret. Theme, round-end and sticker-book
screens are not designed yet: see "Other screens (interim)".

## The layer model (most important rule)
1. **Scene** = images from `static/images/ui/`. Background, frame,
   console, check dome, reset lever, speaker button, mute switch, robot.
2. **Interactive and data parts** = code, drawn to match the scene's
   light: picture on the TV screen, bulbs, flip counter, slot rail,
   letter blocks, glows and motion.

Never replace an image asset with a CSS-drawn version of the same object,
and never draw a new scene object in CSS (buttons, boxes, panels). If an
object is missing, open a question issue; new scene objects are made in
an image model by the human.

Exception: on the interim screens (see "Other screens (interim)") the cream panels with a brass border and the icon buttons (small cream panels with an ink icon) are CSS by design until their design pass.

Exception (BACKLOG B-218): the gear counter on the play screen's console, on the brass plate between the speaker and the check dome (a brass cog drawn in code, inline SVG, with the count in split-flap digits; the face of the boost button, B-219), is a new scene object drawn in code until the Claude Design pass replaces it.

Exception (BACKLOG B-219): the boost tray (a small brass plate over the bench, just above the console, its notch pointing at the gear counter, which is the boost button; one cream key per boost that applies, its icon drawn in code, inline SVG, and its cost as small cogs; the amber glow round the slots "Remember this one" offers; a clear scrim under them) is a new scene object drawn in code until the Claude Design pass replaces it.

Tutorial (human, 2026-10-24): on a player's first word a ghost mitten shows what to do, with no words: the robot's own pointing mitten (`ui/robot/hand-point.png`, a puppet part, not a new object) carries a letter from the bench to the first empty slot on a loop, and once every slot is full taps the check dome. It never takes taps; it goes as the kid does the step. Under reduced motion it stays still at the slot or the dome (at the slot, fading in and out).

A new game's first round (BACKLOG B-237): on its first word the same ghost mitten plays the game once, with no words, then fades and lets the kid go on: on the screw puzzle (B-248) it taps a plain bolt (it spins out to the cup), the word's first letter (it flies to its slot), a later letter of the word (it flies up to the tray, its bulb goes off) and the next letter (it flies to its slot and the tray's letter snaps in after it, its bulb back on); its round serves first a word with 4 or more letters to place, and on a shorter word the mitten stops before the word's last letter (after the tray letter with 3 to place, after the first letter with 2); its taps are real taps, and that tray letter costs the word nothing (it stays clean). Once per player. Under reduced motion the mitten shows still at each bolt, then taps.

On the runner (BACKLOG B-241) the demo word's first row slides in and waits at the track's right edge, and the mitten fades in with its fingertip on the right gate's sign and taps it on a loop, as it taps the dome, until the kid taps a lane; then the row runs. Its taps only show (they are no taps of the game): the kid's own tap moves the robot and starts the row. That word's first wrong pass costs no bulb. Once per player. Under reduced motion the mitten stays still on the sign, fading in and out.

On the sorting bins (BACKLOG B-259) the demo word's card slides onto the rail as every card does, and the mitten fades in with its fingertip just inside the card's left end, presses, and carries a ghost of it (the card at 0.6), lifted 1.08 as a picked-up card, down to the right bin, the ghost shrinking on the way as a card into a bin does (over a bin near the screen's left edge it turns down more steeply on the way, up to straight down, so it stays inside the frame); it lets go over the bin's mouth, the ghost drops into the bin and fades there, and the mitten fades and comes back to the card, on a loop (2.6 s), until the kid drops the card into a bin or taps one. Its moves only show (they are no drop of the game): the card on the rail stays where it is, and the kid's own drop sorts it. While the kid holds the card the mitten hides. That word's first wrong drop costs no bulb. Once per player. Under reduced motion the mitten stays still on the card, fading in and out, then still at the bin with the ghost standing in it, fading in and out. The robot points at the right bin meanwhile.

A demo's mitten taps for real only where its tap does not answer the word for the kid (the screw puzzle's plain bolt and the word's first letters); where one tap would answer it (the runner's lane, the sorting bins' drop), its taps only show and the kid's own tap makes the move (B-241, B-259).

The first time on the menu screens (BACKLOG B-255): the same ghost mitten shows the day's box and the lab's bench, with no words, and its taps only show (the kid's own tap does it). The first time a player's day's box is ready (none opened yet), the mitten fades in below right of the box on the theme screen, moves onto it and taps it on a loop, as it taps the dome, until the kid opens it. The first time a player is on the lab screen with a decoration they can buy, it reaches down from above onto the cheapest one's drawing (the first of its price, left to right) and taps it twice, about 0.9 s apart (the preview, then the buy), then rests, on a loop (2.6 s), until the kid taps any decoration. Once per player each. Under reduced motion it stays still on the box or the decoration, fading in and out.

Exception (the boss, BACKLOG B-232): the thief bot, the stolen part, the vent, the fuse bar the thief rides (B-247, in place of B-232's lit track and the vent's alarm lamp), the card table and its cards, the console's middle window and the zaps (the boss screen, below) are new scene objects drawn in code (CSS and inline SVG, thief.js, lit from the upper left, in the palette) until a clay version and a design pass replace them.

Exception (the parts and the machine, BACKLOG B-249): each stage's part (the Parade Organ's six for every theme until M9 designs each theme's machine: stage 1 a ribbed brass motor with a lightning plate and a flywheel, 2 a parade drum, a teal shell with cream cords, brass hoops and two sticks crossed over it, 3 fireplace bellows, two wooden boards hinged at a brass collar with the pleated leather between them and a brass nozzle, 4 five brass organ pipes on a wooden base, the tallest in the middle, 5 a brass horn with its valves, its loop and a big flared bell, long a big light bulb, a glass globe with its filament on a brass screw base, its glass amber when lit) and the theme's machine (a still placeholder until M9: a parade organ's cabinet on two brass wheels, a teal body lit along its top and left with a brass trim, a cream crest with brass trim, ten lamps, two cogs and six sunken sockets: the bulb's in the crest, the pipes and the horn above, the motor, the drum and the bellows below) are new scene objects drawn in code (inline SVG, machine.js, lit from the upper left, in the palette, the ink outline the clay assets have), each readable at 64px. A socket with its part shows the part; an empty one shows the part's outline, dashed and dim (`--ghost-line`, cream at 55%). The machine is still and silent until it is whole; whole, its lamps and its bulb are lit.

Exception (the lab's decorations, BACKLOG B-251): the twelve decorations of the lab, three for each of its four spots (on the bench left of the TV's base, under the desk lamp: a stack of books, a potted fern, a toy rocket on its stand; on the TV cabinet's top left of the antenna: a rubber duck, a cactus in a clay pot, a bobblehead of the robot; right of it: a goldfish bowl, a snow globe, a lava lamp; on the bench right of the TV's base: a gumball machine, a valve radio, a brass trophy cup), are new scene objects drawn in code (inline SVG, decor.js, lit from the upper left with the contact shadow down-right, in the palette, the ink outline the clay assets have, no text and no letter), each readable at 40px, until a design pass replaces them. So are the lab screen's bench plates (B-253): a small brass plate under each decoration, 25px tall, lit from the upper left, with its price as a brass cog (the gear counter's) and split-flaps, its face amber with a soft amber glow when the kid can afford it, the unlit bulb's dark brown when not, and once owned a plain brass plate with two rivets and no price (CSS, labview.js).

Exception (theme keys, human 2026-10-24): the brass key and the padlock (the key holder on the theme screen, the key a round earned on the round end, the padlock over a locked theme's card) are new scene objects drawn in code (inline SVG, lit from the upper left like the gear counter's cog) until the Claude Design pass replaces them.

Exception (the day's box, BACKLOG B-254): the day's box on the theme screen (a small crate of the new-game crate's wood, its lid a plank, with brass corner brackets and rivets and a brass latch on its front holding a round lamp, dark as an unlit bulb or lit amber; the week's box trimmed in amber bands with a small amber star on its lid; open, its lid stands behind it and its dark inside shows) and, in its opening, the strip of the week's day lamps (a brass plate with rivets at its corners, the boost tray's brass, holding seven lamps in the TV bulb's look, the seventh bigger with a star; lit amber with a soft glow), its glow, sparks and today's lamp's ring, and the lit bulb a spare bulb gift shows (the TV bulb's look) are new scene objects drawn in code (inline SVG and CSS, daybox.js, lit from the upper left with the contact shadow down-right, in the palette) until a design pass replaces them; a gift of gears flies as the gear counter's cogs (cogs.js) and a decoration as its own drawing (decor.js).

Exception (the screw puzzle, BACKLOG B-236, B-248): its board in the bench's place, a pile of see-through tinted acrylic plates (teal and amber by turns of their height in the pile, a brighter rim and a cream shine along the top and left edges; a covered bolt reads through the plate over it, dimmed) and their bolts (letter bolts with a light cream head and the letter big in dark ink, Andika Bold, about two thirds of the head; charcoal hex plain bolts), the brass cup on the console at the lever's place (the lever is hidden in its rounds), and its tray, the round's bulbs on the TV's plate drawn bigger in its rounds (28px for 3, 22px for 4, 18px for 5, with the word counter's flaps at 14 x 19), a slot holding a letter a dark bulb with the letter on a light cream disc, the last free slot pulsing gently (an amber ring, 1.4 s; reduced motion: a steady ring), are new scene objects drawn in code (inline SVG and CSS, screwview.js and card.js, lit from the upper left, in the palette) until a design pass replaces them. No plate's edge crosses a bolt's head, plates overlap a little, every bolt's tap area is at least 48px, and at most about 12 bolts are free at the start.

Exception (a new game, BACKLOG B-237): the crate that brings a new game (a box and lid of the bench's wood with brass brackets and rivets, its dust, glow and sparks), the shelf of game icons under the stage map's picture (a brass ledge) and each game's icon (classic: a blank cream letter block over a slot in a brass rail; the screw puzzle: a brass plate with a charcoal hex bolt and a blank cream letter bolt) are new scene objects drawn in code (inline SVG and CSS, crate.js and gameicons.js, lit from the upper left, in the palette) until a design pass replaces them; the robot in the crate is drawn from his puppet parts.

Exception (the runner, BACKLOG B-239): its test track in the bench's place (three lanes of the bench's wood, darker, with cream dashes that scroll at the rows' speed, two brass guide rails with rivets between them), its gates (two hazard-striped posts in `--amber-deep` and `--charcoal`, a brass bar and a cream enamel sign with a brass border and rivets carrying a word in `--ink`, Andika 700, 24px, down to 18px for a long word; the right sign flips up teal, a wrong one flashes `--error` red and flips up, the hinted one glows amber) and the runner's icon on the shelf (a gate: brass frame, hazard-striped posts, a cream sign with three ink dashes, no letters) are new scene objects drawn in code (CSS and inline SVG, runnerview.js and gameicons.js, lit from the upper left, in the palette) until a design pass replaces them. So are the letters mode's (B-261): on its track each gate holds one letter on a cream clay letter block in place of the sign (the bench block's look: 44px, Andika Bold 30px in `--ink`, its contact shadow), hanging from the brass bar on two short brass rods in the lane's middle, the gate as narrow as the block allows (64px: the block, 3px each side, the posts); the caught letter's bar turns teal and its block is gone into its slot, a wrong one turns `--error` red, flashes and flips up, the hinted one wears an amber ring and glow pulsing on the dome's 1.2 s, the revealed one turns amber and flips up; and its icon on the shelf is the runner's gate with a blank cream letter block hanging in its sign's place and two cream speed dashes behind it (no letters). The lever is hidden in its rounds and the robot is lifted out of the console onto the track (both his layers, at his size for a lane, about 72px tall), in his lane, at `RUN.runnerX` across; he never covers the rail or a console control.

Exception (the sorting bins, BACKLOG B-257): its bins in one row on the bench, under the rail (open wooden bins of the bench's wood, a shade lighter, their dark inside showing over the front's lip, brass corner brackets and rivets, 72 x 64px, 8px apart, centred; 64 x 56 on a bench too short for them, as at 360x640), each with a cream label plate in a 2px brass rim on its front holding its theme's picture (the theme card's, 40px; 34 small) and a round lamp at its top right (dark as an unlit bulb; teal with the card in it; `--error` red on a wrong drop into it, until the next drop; amber, pulsing on the dome's 1.2 s with the label's glow, on the right bin from the word's second miss; amber, still, on the reveal), the word's card on the rail (a cream enamel sign, 46px tall, with a brass border and two rivets, its word in `--ink`, Andika 700, 26px, down to 20px for a 10-letter word), the cards sorted standing in their bins (the card scaled to the bin's inside, its word over the lip, the ones before it behind, each 5px higher and turned 3° one way then the other) and its icon on the shelf (a wooden bin with brass corners and a blank cream card with three ink dashes dropping into it, no letters) are new scene objects drawn in code (inline SVG and CSS, sortview.js and gameicons.js, lit from the upper left, in the palette) until a design pass replaces them. The lever and the bench's blocks are hidden in its rounds; the rail shows no slots. The bins stand 82px over the bench's bottom, clear of the robot's head at rest, and are drawn over him; each bin's tap and drop area is its column of the bench, from the rail's bottom to the console's top, 76px wide at least.

## Assets (`static/images/ui/`)
| File | What | Shown at (CSS px, 360 wide) |
|---|---|---|
| bg-lab.webp | lab + TV machine + bench, 1264x2739 | width 100%, anchored top |
| frame.webp | cream bakelite bezel, transparent window | border-image overlay |
| console.webp | control console (cream + brass plate) | safe width less 4px each side (324px), ~58px tall |
| dome-off / -ready / -pressed.webp | check button (also "next") | ~80px wide |
| lever-up / -down.webp | reset lever (same canvas, plate aligned) | ~40px wide |
| speaker-off / -on / -cap.webp | hear-the-word button; cap = blanked | ~38px wide |
| mute-switch-on / -off.webp | header mute switch (same canvas), knob right = sound on, knob left = muted, 180x59 | 60px wide (60x19.7) |
| robot/ body, head, browL, browR, hand-restL / -restR / -wave / -point / -ball / -palm | the robot puppet (505x505 canvas, aligned; hands 2x, placed by centre); the old robot-*.png poses stay on disk, not drawn | see CHARACTER.md |

The UI uses the `.webp` copies (same names and pixel sizes; BACKLOG B-229); the PNG/JPG originals stay in the repo, unused. `robot/` has no WebP copies: the puppet's parts and the tutorial's mitten stay PNG.

All scene sprites are lit from the upper left. Every sprite gets a soft
contact shadow (dark, blurred, offset down-right, ~40% opacity).

## Layout (play screen, 360x740 reference; scale with width)
- **Background:** `bg-lab.webp`, `width:100%`, anchored top. At 360 wide it
  is 780px tall. On taller screens fill below with `--bench-deep`; the
  console hides the join.
- **Frame:** fixed overlay, `pointer-events:none`, above everything:
  ```css
  border-style: solid;
  border-width: 29px 26px 38px 28px;          /* top right bottom left */
  border-image: url(../images/ui/frame.webp) 180 165 235 175;   /* no fill */
  ```
  Content safe area inside it: padding `16px 14px 22px 14px`.
- **TV screen** (in % of the background image): x 28%–70%, y 16.4%–30.5%.
  The word picture sits inside, masked to the screen's rounded corners,
  with faint scanlines and a soft teal glow.
- **TV tune-in** (BACKLOG B-214; `design/reference/tv-motion.html` layer 1,
  its numbers): on every new word (the round's first and each next one)
  the TV tunes in for ~1s, drawn in code on a canvas over the picture,
  inside the screen's mask and under its scanlines and glow: fine streaky
  snow (the prototype's cool grey grain), a dark sync bar rolling down,
  the picture rolling vertically (a black gap between frames) and tearing
  sideways from 230ms, slowing, locked still by 760ms; the snow is gone by
  930ms and at 1s the canvas fades off the picture (120ms). A short hiss
  with a channel click, made in code (Web Audio, `audio.js`), plays with
  it; silent when muted. A picture still loading keeps the snow going (2s
  at most). Input is never blocked. The robot's "Picture shown" comes at
  the lock. A sorting word (B-257) holds its picture back: while its card
  waits on the rail the TV is off (its screen dark, no picture, no
  tune-in), and it tunes in once the card is in its bin (a right drop or
  the reveal), with no "Picture shown".
- **TV after the lock:** alive but quiet: a faint cream bar (22% of the
  screen tall, opacity 0.07) rolls down the screen in 1.7s every 6–11s,
  and with half of them the screen dims to 0.92 for 90ms. Nothing while
  the play screen is hidden. Reduced motion: the picture fades in over
  250ms instead of the snow and roll (no hiss), then locks; no bar, no
  flicker.
- **TV picture life** (BACKLOG B-221; `design/reference/tv-motion.html`
  layer 2 "Life"): from the lock, a word whose data has `motion` shows as
  two layers framed exactly like its picture (they line up pixel for
  pixel): the plate (the background, the subject painted out), its glow
  breathing (brightness 1 → 1.07, 4.2s each way) under about 6 dim cream
  specks drifting up (at most 0.3 opacity, 9–16s each), and over it the
  subject (the cutout) looping its `idle` move around its `pivot` (`top`
  50% 12%, `bottom` 50% 88%, `center` 50% 50%): `sway` and `rumble` as
  the prototype, `bob`, `hop`, `wobble`, `float`, `breathe` and `spin` in
  the same small scale (at most about 2% of the picture or 3°, `spin`
  ±10°; loops of 1–3.5s), every move starting from rest so nothing jumps
  at the lock. The tune-in still rolls the full picture; a word without
  `motion` keeps its still picture. The quiet bar, the dim flicker and
  the wrong-check static show over the layers (they jitter with the
  static); the layers take no taps. Transforms, opacity and the plate's
  brightness only, no script per frame; stopped on a new word, off the
  play screen and while the page is hidden. Reduced motion: the two
  layers show still.
- **Brass plate** under the TV: x 24.5%–72.5%, y 33.3%–38.5%. Left: the
  round's bulbs, 3 to 5 (B-231; 4 or 5 drawn smaller and closer). Right: split-flap counter "2 / 5".
- **Slot rail:** brass, full safe width, directly below the machine
  (~y 347–413), rail padding 8px. A word breaks as rarely as possible
  (BACKLOG B-213): 1–6 letters, one row of 46x46px slots, gap 6px; 7–8
  letters, one row, never broken (a `break` in the word's data is
  ignored), the slots shrunk to the largest size that fits, never below
  36px (41px for 7, 36px for 8 at 360 wide), gap 4px, the letter in a
  slot ~0.58 of its size, a slot's tap and drop area the rail's full
  height (~52px); 9–10 letters, two rows of 46px slots split at the
  word's `break` (the letters on the first row: heli | copter), not by
  even halves, each row centred, with a small brass joint at the end of
  the first row and the start of the second that glows once (~600ms,
  steady under reduced motion) as the word appears; only a 9–10 letter
  word without a `break` falls back to the even split, with a console
  warning.
- **Letter blocks:** cream clay blocks lying on the bench below the rail,
  52px min, slightly rotated (±4°), in loose staggered rows (max 4 per
  row; with 2 extra letters (stages 4–5, B-215) a 10-letter word's 12 blocks put five on the first row in a play column narrower than 462px, that is on every phone, and a third row of three starts right of the robot's reach, B-207). Lowercase by default.
- **Console:** pinned to the bottom of the safe area, inset 4px from each
  side of it (324px wide at 360) so its lower corners clear the frame's
  rounded inner corners. On its brass plate,
  left to right: reset lever (far left), speaker (centre-left), the gear counter, which is the boost button (B-218, B-219; between the speaker's and the dome's tap areas, its tap area 48px tall), check
  dome (right). Reset and check stay far apart.
- **Robot:** behind the console's left third, head and shoulders visible
  (~75px); the console, the rail and the bench blocks are drawn above him (on 9–10 letter words his pop-up passes under the second block row; BACKLOG B-115, B-213).
- **Header:** split-flap logo "flip" top-left, mute toggle top-right, the music toggle just left of it on every screen but the play screen and the boss screen (B-245), and between them on the play screen and the boss screen only the back arrow (24px left of the mute toggle's tap area; B-201; on the boss screen to the stage map, B-232) and on the theme screen and the lab screen (B-253, whose header is the theme screen's) only the gear counter (a brass cog and the kid's gears in split-flaps, centred between the logo and the music toggle's tap area and never under it; B-218, B-245; at 360 wide the counter is at most 60px: two digits at 16px, three at 10px, four at 7px), inside the safe area over the shelf.
- **The lab's decorations** (BACKLOG B-251, B-252; lab.js `SPOTS`, decorview.js): the ones the player shows stand in four spots round the TV, placed like the TV in % of the background and scaled with the scene: on the bench left of the TV's base, under the desk lamp (x 5–19%, standing on y 41.5%, 52px tall at 360 wide), on the TV cabinet's top left of the antenna (x 30.5–41.5%, on y 15%, 40px) and right of it (x 57–68%, on y 15%, 40px), and on the bench right of the TV's base (x 82–95%, on y 41.5%, 52px); each drawing stands on its box's bottom, centred. They lie over the lab picture and under everything else on the play screen (the TV's picture and a win's subject out of its screen, the plate, the rail, the bench, the console, the robot), take no taps, and never overlap the TV's screen, the plate, the rail, a bench block's rest place, a console control, a header control's or the back arrow's tap area, or the safe area's edges (at 360x740, 360x640 and in a 480 wide column). In every game (classic, the screw puzzle, the runner, the sorting bins), its letters mode too (B-261); not on the boss screen.

## Palette (sampled from v5; use as CSS variables)
```
--bench:#582703  --bench-deep:#2a1405  --cream:#efe0be  --ink:#2a1c10
--brass:#b98c36  --brass-dark:#6b4a1c  --teal:#27665e   --teal-glow:#3fe0d0
--amber:#ffd87a  --amber-deep:#e8a23a  --charcoal:#2c241c --bulb-off:#84582c
--error:#d9583b
```
No other colours without a DECISIONS entry. Tints within ±15% allowed.
`--fuse-go:#7ac242` (B-247) is the boss's fuse bar's green only; nothing else uses it.

## Type
- Letter blocks: **Andika Bold** (Google Fonts), single-storey a and g,
  the shapes beginners write. 30px+ on 52px blocks. Lowercase default;
  an uppercase option is a display setting only (data unchanged).
- Flip counter and logo: **Courier Prime Bold**, cream on charcoal flaps.
- Text that colours or marks single letters in separate spans sets `font-variant-ligatures: none` and gives each letter its own box (Andika joins fi/fl/ff into one glyph).
- No other text on screen (see "Words on screen").

## Words on screen
The players cannot read English yet. The only words allowed on screen
are the target word (on the blocks, and revealed in the slots) and the
"flip" logo, and a player's own name, typed by the kid (any language;
under their card on the start screen and beside their picture on the
theme screen; human, 2026-10-24). Numbers are allowed. In a runner
round (B-239) the gates' other words show too: real words of the theme,
never misspelt, as the boss's word cards are (B-232), since telling the
word among them is the game. In a sorting round (B-257) the word on the
card and the words of the cards sorted into the bins show: the player's
solved words, of more than one theme, never misspelt. In a letters round (B-261) each gate shows one letter on a letter block, as the bench does: the next slot's letter, a look-alike of it when it has one, another letter of the word, or a random letter; never a word. Every other label, message and button
is an icon, a light, a sound, motion or the robot. No result-line text.

## Controls and states
- **Check dome** (`#check-btn`): `off` while slots are empty or partly
  filled. When all slots are filled: `ready`, glow pulsing slowly
  (opacity 0.45↔1, 1.2s each way, ease-in-out, infinite) until pressed or a block is
  taken out. Press: `pressed` for 120ms, then the result. After a correct
  answer or a reveal it is `next`: the lit dome blinks on and off (1.2s a blink: lit 480ms, an ember at 0.2 for 408ms, 156ms changes) and, while lit, its glass shines and an amber halo spills past its rim onto the console and the bench, under the blocks (B-212); pressing it goes to
  the next word (the dome is both check and next). After a wrong check it
  stays `off` until a block moves (drag, tap or the reset lever), or until the robot's second-miss letter completes the word (a stage with extra letters, B-207, B-215), when it is `ready` at once. On the screw puzzle (B-236, B-248) the dome never checks: it stays `off` until the word is answered (only the next letter goes into a slot, and the word settles once its last letter lands) or a letter finds the tray full, then it is `next`. So does the runner (B-239): `off` until the gate he runs through answers the word, or the reveal, then `next`. And the sorting bins (B-257): `off` until the right bin answers the word (at the TV's lock), or the reveal, then `next`. And the runner's letters mode (B-261): `off` until the last letter he catches spells the word, or the reveal, then `next`.
- **Reset lever** (`#reset-btn`): tap → `lever-down` for 250ms, rail shakes
  ±4px for 200ms, the blocks it sends back hop to their starting spots (300ms,
  30ms stagger) and the letters it keeps stay in their slots; lever springs back. Tap area 48x48. Which letters it keeps, the same on every stage (PROGRESSION.md "Lever rule", B-215b): after a wrong check a pull keeps the letters that check found right that are still in their own slot, and they lock with the locked look; every other letter goes back, also one moved or placed since the check, even a right one (the lever never judges a letter the check didn't, so it is never a free check). A pull again right after a pull (no block dragged, tapped or placed by the robot since) starts the word over: every letter goes back, the ones a pull locked too, and the check is forgotten. Before the word's first wrong check a pull sends every letter back. The given first letter (stage 1, B-204, B-215), the robot's second-miss letter (B-206) and a boost's letter (B-219) stay through every pull.
- **Locked letter** (a slot with the `locked` flag: stage 1's given first letter, a letter the last wrong check found right that the lever keeps, on every stage, until a start-over pull sends it back (B-215b), the robot's second-miss letter, from B-219 a boost's letter): one look for all, a brass plate riveted into the slot in place of the cream block (B-211). Brass face (`--brass-hi` → `--brass` → `--brass-dark`, lit from the upper left), the letter in `--ink` (25px) stamped in with a `--brass-hi` line under it, a small brass rivet in each corner, and sunk: 86% of the slot, so the hole's dark rim shows round it, its top shaded by the rim, no shadow of its own. It never lifts or moves. When a letter locks (the lever, or the robot's letter as it lands) it clunks in: drawn as a placed block it presses in to 0.8 (90ms, ease-in), turns to brass at the hit and comes up to its locked size (110ms, ease-out); no sound. Reduced motion: no press; a letter the lever keeps dips in opacity (200ms), the robot's letter only fades in where it lands (its fly-in's fade).
- **Speaker** (`#speak-btn`): plays the word's audio. `speaker-on` while
  playing. A word with no audio file shows `speaker-cap` and ignores taps. On every stage a tap plays the word, before and after the word is answered; it never holds the word back (B-215, PROGRESSION.md: the word is always hearable; B-203's held-back speaker is gone).
- **Mute toggle** (`#mute-btn`): top-right, one button: the small cream speaker glyph (code; wave, or cross while muted) then the brass switch (`mute-switch-on` knob right = sound on, `mute-switch-off` knob left = muted, stacked and swapped by class). Remembered in localStorage. On the screens with the music toggle its tap area starts at the speaker glyph (96x48; B-245); on the play screen and the boss screen it is 106x48.
- **Music toggle** (`#music-btn`, B-245): in the header just left of the mute toggle, on the start, theme, stage map, round end and sticker book screens (the play screen and the boss screen have the back arrow there): two beamed eighth notes as a cream glyph (code, 22px) with a contact shadow and no face, in a 48x48 tap area that ends where the mute toggle's begins; off: the notes dimmed to 0.45 and a small cream cross at their lower right; `aria-pressed`. On by default; remembered on the device. The mute is the master: muted, no music whatever the toggle shows; unmuting brings it back if the toggle is on.
- **Back** (`#play-back-btn`): play screen and boss screen (B-232) only, in the header left of the mute toggle: the sticker book's line arrow as a cream glyph (code, 30px) with a contact shadow and no face, 48x48 tap area. Tap → the theme's stage screen at once, the round dropped (B-201, B-217).

## Feedback (no words)
- Wrong check: blocks in wrong slots wiggle ±6px (300ms); one of the round's bulbs
  flickers three times and goes dark (`--bulb-off`; none on the tutorial word, B-231, nor on a new game's demo word's first wrong tap, pass or drop, B-237, B-241, B-259); the TV picture gets a
  150ms static flicker; robot: Wrong check moment (CHARACTER.md).
- Second miss (the word's own second wrong check, every stage; B-206, B-231): the wrong blocks wiggle as above; then the block in the first wrong slot hops back to its bench spot (the lever's hop), then that slot's right letter flies in from where it lay (the reveal's fly-in) and locks, clunking in as it lands (the locked look, "Controls and states"); robot `confused` peek, then `happy` with a 10px pop when the peek ends. No sound beyond the fizzle of the bulb it costs (B-246) and his voice.
- Third wrong (the word's own third, or the round's last bulb, after which the round ends; B-231): correct blocks fly into the slots in order (120ms stagger), from wherever they lie (another slot or, on a stage with extra letters, their bench spot, starting at the bench's size); an extra letter in a slot hops back to its bench spot (B-207);
  robot: Third miss moment (CHARACTER.md).
- Correct: slots pulse once (a word with an entry in its theme's wins file plays that win instead: Motion, "Per-word wins", B-228); the TV picture plays the word's own win
  (BACKLOG B-222; `design/reference/tv-motion.html` layer 3 "Win"): its
  subject does the word's `win` move once, at once, free to leave the TV screen meanwhile (drawn over the TV's frame and the lab; the plate, the flash and the scanlines stay inside; BACKLOG B-227), then
  goes back to its idle (paused meanwhile): `cheer`, `bungee` and `drive`
  (the subject blurred on its fast part, with its exhaust puffs) as the
  prototype; `hop-spin` (a high hop with one full turn in the air, a
  squash on landing), `wobble-flop` (wobbles, topples over to one side,
  springs back up), `splash` (dips, leaps in an arc while teal and cream
  drops fly), `pop` (a squash, a bouncy pop to 1.25, settles) and `zoom`
  (shoots off the top, blurred, a beat up over the TV's frame, drops back
  in from above); each lasting 1 s (B-227: `WIN_MS`, each beat eased on its own keyframe), every move ending exactly where it
  started. A word without `motion` (or whose layers are not showing yet):
  the whole picture does the `pop`, inside the screen. With it, once, the TV screen flashes
  warm white (200ms) and up to 40 sparks (amber, teal, cream) burst from
  the TV, 600ms, removed after. Reduced motion: the flash, and the
  picture's opacity dips to 0.7 and back over the 1 s; no move, no sparks.
  When the win ends (B-227), small cogs, one per gear the word earns, fly from the TV into the console's gear counter, its count flipping up as each lands (600ms at most; reduced motion: the count just changes; B-218), and as they set off each decoration in the lab plays its reaction once (B-252; decor.js `REACT`, 600 ms at most: the duck hops, the top book flips up, the goldfish flips, the gumball machine shakes, and so on); a new word stops it; reduced motion: no reaction; robot: Correct moment (CHARACTER.md: he watches the win, then pumps and says the word).
- Next slot (the runner's letters mode, B-261): while a letters word plays, its next empty slot wears an amber ring (2px `--amber` with a soft `--glow-amber` glow) pulsing on the dome's 1.2 s (opacity 0.45↔1, ease-in-out); it moves to the next slot as each letter is caught and is gone once the word is answered. Reduced motion: a steady ring.
- Never block input for more than 300ms. `prefers-reduced-motion`:
  replace motion with opacity fades; the dome glows steadily instead of
  pulsing or blinking (`next` keeps its lit look, shine and halo).

## Motion
Calm-tactile, 120–300ms, ease-out; small overshoot `back.out(1.4)` only for
a block snapping into a slot, for star pops and for a sorting card springing out of a wrong bin (B-258). Block pick-up: scale 1.08,
shadow lifts, 120ms.

Screen changes (BACKLOG B-242) fade through the lab's dark, like a CRT changing channel: the new screen shows at once under a veil of `--bench-deep` that jumps to opaque and fades away in 200 ms, ease-out; also as the page first shows the start screen. The veil lies over the screens and under the header, the boost tray, a new game's crate and the frame (the machine's body stays). It takes no taps, so the new screen takes taps at once, and what starts with the new screen starts as before: the round end's stars, the TV's tune-in and the boss's entrance dimmed for their first 200 ms, a new game's crate over the veil. No fade between the play screen and the boss, nor on a re-render of the same screen. The same fade under reduced motion (an opacity fade).

Per-word wins (BACKLOG B-228): on a correct check, a word with an entry in
its theme's wins file (`static/data/wins/<theme>.json`, approved by the
human on the Word Win Preview page) plays its own 1 s win instead of the
shared move, exactly as `design/reference/word-wins.html` plays it: the
subject's track (each beat eased out on its keyframe, with its blur or
fade), its parts (a body and its parts, each turning at its own pivot,
inside the moving subject; a fixed part, the dolphin's water, stays put),
its frame swaps (the bat's wings-open drawing), its jolts of the TV
picture, and its particles drawn in code over the TV, not clipped by its
screen (puff, dust, feathers, sparks, stars, drops, clang, swoosh, bubble,
rings, ping, ink, moon, tangle; the reference's own drawings and colours,
DECISIONS 2026-10-28). The subject may leave the screen as B-227 set up,
unless the win says `clip` (crab, mouse: they leave by an edge and stay
inside the screen). The TV's warm flash and the sparks come at the win's
peak. A word with no entry (duck, every other theme), or whose layers are
not showing yet, plays the shared win (Feedback, Correct). Reduced motion:
the flash at the peak and the opacity pulse; no move, no particles.

## Sound
On by default, mute toggle remembered. The robot's voice: on each moment
a line of his new voice from the pool CHARACTER.md's moment map names
("His lines", B-224; the clips `static/voice/manifest.json` lists; on a
new picture the word's Hebrew guess when it has one; after his letter
lands, the second miss or a letter boost, its name, `letters/`), and where the pool has no clip yet nothing of his voice (B-246: the prototype clips in `static/sounds/` are no longer played):
correct → the win's chime with the TV's win (B-227: two bright notes made in code, triangle waves, about C6 then G6, the second 0.09 s after the first; on every correct check, the tutorial word's too; a word with its own win, B-228, has the chime at the win's peak and its own sounds with it, made in code as the reference player makes them, each at its time: the cat's purring motor and sputter, the giraffe's slide, boings and dizzy wobble, and so on, through one gain of 0.55; under reduced motion too), then, once the 1 s win has played, the robot says the word, then his line (CHARACTER.md, B-223); each cog that flies into the gear counter lands with a brass clink made in code (B-246: two sine pings, about 1.9 and 2.9 kHz, 80 ms, as its digit flips). Wrong (also the second miss and the reveal) → his line, and the fizzle of the bulb it costs. A bulb going off → a 300 ms fizzle made in code, a band-passed low buzz stuttering with the bulb's three flickers, in every game but the screw puzzle (whose bulbs are its tray: a letter landing in it clinks instead, B-248), never when no bulb goes off (B-246). The robot's head-shake (`speakerLocked`; from B-219 a boost the kid can't afford) → a dud latch made in code, two low clicks 60 ms apart, with the gear counter's flicker and his `no-gears` line (B-246).
Round end → a short fanfare made in code (B-230: three bright notes rising, triangle waves, about C5, E5 and G5, 0.12 s apart, the last held about 0.4 s; an effect), as the round-end screen shows; his end line (and the key line after it) starts when the fanfare ends, never under it, and nothing of the last word's voice plays on into the round end (the word he says, his line, a clip still due all stop as it shows). `celebration/tada.mp3`, a clip of the prototype character's voice, is no longer played.
Block into slot → a clack made in code (B-246: a short low-passed noise knock over a 170→110 Hz sine thump and a quiet 2.4 kHz tick, its pitch ±4 % at random; not a block back to the bench or the reset lever; the reveal fly-in plays no clack, only his `reveal-open` line). One voice clip at a
time; a new one cuts the previous, except the target word: the word stops
the voice clip playing, and a voice clip due while the word plays is
dropped. How often he speaks is CHARACTER.md's Says column (B-226): a sometimes or rare line is dropped while he talks and for 8 s after his voice went quiet, and a dropped line plays nothing in its place. The clack, the fizzle, the dud latch and the clinks (B-246, made in code, through one gain of 0.35, quieter than his voice), the TV's tune-in hiss (B-214, made in code), the win's chime (B-227, made in code), a word's own win's sounds (B-228, made in code), the round end's fanfare (B-230, made in code; his end line waits for it), the boss's sounds (B-232, made in code), the screw puzzle's (B-236, B-248, made in code: a ratchet as a bolt turns, a clink as it lands, a clang as a plate falls, the tray's lower clink as a letter lands in a bulb, a bright click as one snaps out to its slot, a thunk when the tray is full; quieter than his voice) and a new game's crate's (B-237, made in code: a thud as it lands, a creak, a burst as it opens; a tap that skips the crate stops them) and the runner's (B-240, made in code: a whoosh on a lane change, a click as a right sign flips up, a clang on a wrong bump, a thud on a bump nobody steered, a rising whirr as the reveal steers him; quieter than his voice) and the sorting bins' (B-258, made in code through one gain of 0.35: a soft paper slide as a card comes onto the rail, a hollow wooden thunk as it drops into a bin with the lamp's tick, a spring's boing as it springs out of a wrong bin, the runner's whirr as the reveal flies it; a new card or leaving the round stops them) and a stage cleared's (B-244, made in code: a rising power-up as the bulb flares, the boss's cackle as the thief peeks; leaving the round end stops them) and the machine's (B-249, made in code: a clunk as the part clicks into its socket, a low thump, a brass knock, a latch's tick and a soft puff; a whole machine's power-on, its motor humming up, a tick per lamp and a parade organ's chord; a tap that skips the moment stops them) and the lab screen's shop (B-253, made in code through the lab sounds' gain: a 1960s cash register's bell as a decoration is bought, two bright sine pings, about 2.1 and 3.2 kHz, over a short noise click, about 250 ms; the clack as one lands in its spot; a soft whoosh as one comes down; the dud latch on too few gears; leaving the lab stops them) and the day's box's (B-254, made in code: two dull wooden knocks when a box not ready is tapped; as it opens a sine ping per day lamp, a step higher each (F5 up), and a bright two-note chord for the 7th; the new-game crate's burst as its lid bursts off; then by the gift, a brass clink per cog as it lands in the gear counter, B-244's power-up, shortened, for a spare bulb, or a sparkle, a quick rising triangle arpeggio, for a decoration; a tap that skips the moment stops them) are effects and may overlap anything. Muted: nothing
plays; a speaker tap that would play the word is ignored, and the robot's head-shake still comes, silently. All playback goes through `audio.js`.

Music (B-245): "the lab radio", a lounge loop made in code, nothing fetched (8 bars at 92 bpm in F major, about 20.9 s: vibraphone chords, a walking plucked bass, brushes on 2 and 4, a theremin's tune on bars 5–8). It plays at 0.12 on the start, theme, stage map, round end, sticker book and lab screens (B-253) (his voice plays at 1, the effects through 0.55), on the play screen at a third of that, and not on the boss screen (the thief's clock is the music there); it fades over 600 ms between screens and ducks to 0.35 under his voice and the word (120 ms down, 600 ms back). It starts with the first gesture, fading in over 1.5 s, never before; it stops while the page is hidden and comes back at the start of the bar it was in. Its own toggle (Controls, "Music toggle"); the mute stops it with everything else. `static/sounds/background/` is not played.

## Other screens (interim, until designed)
Start (who's playing; 2026-10-24), theme, stage map, round-end and sticker book use: `bg-lab.webp` blurred 6px and
darkened 40% as backdrop, the same frame, cream panels with a brass
border in CSS, the palette and fonts above, and icons instead of English
labels (play ▶, themes ▦, stickers ★, back ←). Theme cards show the
theme's picture, not its name, two to a row. These are placeholders; a design pass
will replace them.

Theme keys (human, 2026-10-24): a locked theme's card shows its picture greyed and dimmed under a brass padlock. While the kid holds a key the locked cards glow amber and their padlocks rock now and then, and the key holder (a brass key and the count in split-flaps) shows top right, beside the player's name; a tap on a glowing card opens it: the padlock rises, swells, turns and fades away and the picture brightens (`unlock`), and the robot says his theme-open line. With no key a locked card does nothing. On the round end the key a round earned pops in right of the stage bulbs after the stars (`keyPop`), and the robot says his key line after his end line.

Spare bulb (B-231): on the round end of a perfect round that brought a spare, a lit bulb (the TV bulb's look, 28px) right of the stars pops in after them (`sparePop`: swells to 1.4 and settles while its light comes on, 0.4 s; reduced motion a fade), before the stage bulb's flare and the key's.

Stage cleared (B-244): on the round end of a round that cleared its stage, after the stars and the spare bulb, the cleared stage's bulb flares: it swells to 2.2x as its light comes on, an amber glow ring spreads from it and 10 amber and cream sparks burst, then it settles (about 700 ms; reduced motion: its light fades in). Then the key pops in; then the thief, laughing, the stolen part (the stage's own, B-249) raised in his claw, peeks up from behind the score panel's top edge at its right, left of the key, for about 900 ms (reduced motion: he fades in and out). While beating the stage's boss will open a stage that brings a new game, a small sealed crate (the new-game crate, 26px, still) sits on the next stage's dark bulb on the round end and on the stage map's next station, whose panel is dimmed by a dark layer instead of the closed stations' filter so the crate shows in full light.

The robot (B-243) stands on the theme screen, the stage map and the round end, whole and hovering, about 84px tall: bottom left beside the sticker book button; beside the stage map's next station, in the empty half of its row; left of the round end's stars, which, with the stage bulbs under them, start 86px in from the safe area's left edge (the stars 56px), the spare bulb and the key still right of them. His base ring stays inside the frame's safe area. He never covers a tap target, card, station, star, bulb, word row, the key or the boss button, and he never makes a screen scroll (CHARACTER.md "Presence on the menu screens").

The machine on the stage map (B-249): beside the theme's picture, level with it in the top row's right half, the theme's machine small (8px shorter than the picture, its bottom level with the picture's, so it stays clear of the header's toggles; 84px at most, 72px at 360x640) with its parts so far and the others' outlines, still, no taps. (Not under the picture: at 360x640 the stations already fill the height left.)

New game (B-237): under the stage map's picture a brass ledge holds the icons of the games the player has (classic's first, then each game whose crate has played; no taps). When a game unlocks, the next stage map (or round end) opens with its crate, about 2.2 s, over everything but the frame and under a light scrim: the sealed crate drops in and lands with dust and a thud, the robot pops up from the bottom left in his excited look, the lid creaks and bursts off with a glow and sparks, and the game's icon rises out of it and flies to its place on the shelf (on the round end it fades where it hangs). A tap anywhere skips it. Once per player. Reduced motion: fades only.

Start screen (human, 2026-10-24): the game opens on it. The robot, still and waving, stacked from his puppet parts (not the old still poses), over a grid of square cream cards, three to a row: one per player on the device showing the animal picture the kid picked (a word picture's cutout), and a new-player card with a plus while there is room (6 players at most). A card is the start. The picker shows the pictures no player has taken; with no player yet it shows at once and has no back arrow. A picture picked opens the name step: the picture, a cream name field (Andika Bold 24px, centred, any language, optional, 12 characters at most), back and go (a check mark); go or the keyboard's enter adds the player and starts. Each card shows the player's name under the picture (cut with an ellipsis when long). The theme screen has the player's picture on a small icon button, top left, back to the start screen to switch player, and their name beside it in cream.

Lab screen (B-253): the theme screen's lab button (right of the sticker book button, which keeps its place, 48px apart; an ink paintbrush on a cream icon button) opens it, fading through the veil as any screen. It is the play scene, sharp (`bg-lab.webp` as the play screen draws it, no blurred backdrop), with the TV off (the background's own dark screen) and the decorations shown in their spots (as on the play screen). The header is the theme screen's: the logo, the gear counter, the music toggle and the mute. Back (the sticker book's arrow on a cream icon button) sits top left under the header and returns to the theme screen. No robot. The bench, in the rail's, bench's and console's place, is the shop: the twelve decorations in 4 columns, one per spot left to right so each column stands under its spot (about 77px wide at 360), 3 rows with the cheapest at the top, sharing the height left (no page scroll down to 360x640); each stand is a tap target of its column's width and its row's height, the decoration (64px at most) over its plate. Not owned: a price plate, lit when the kid can afford it; when not, dark, the decoration dimmed to 0.6. Owned: a plain plate; the one up in its spot stands faded (0.35) on the bench. Taps: a first tap on one not owned previews it: it lifts (1.08 with the pick-up's shadow, 120ms), its plate pulses (1.2 s), and it shows in its spot at 0.6, bobbing 3px every 1.2 s, the one there hidden meanwhile. A second tap on it, 500 ms or more after the first, buys it with gears: the bell; small cogs (one per 4 gears of its price, 8 at most, 50ms apart) fly from the header's counter to its plate, the count flipping down a step as each lands; then the plate drops away (200ms) as the decoration flies up into its spot (300ms, `back.out(1.4)`), lands with the clack and plays its reaction once, while the one there before flies back down to its bench place (300ms) with the whoosh. With too few gears: the dud latch and the counter's flicker, and the preview ends. A tap on another decoration previews that one; a tap anywhere else on the screen ends the preview. An owned one not shown flies up to its spot (and reacts as it lands), the one there coming down; a tap on the one shown, on the bench or up in its spot, brings it down and leaves the spot empty. A tap that buys, puts up or takes down a decoration during a motion, or leaving the lab, ends the motion at once. Reduced motion: the preview keeps its place on the bench with the lifted shadow (no lift, pulse or bob); no cogs or flights, what changes fades in (200ms) with the same sounds, no reaction. Something new to buy (B-255): while a decoration the player does not own costs no more than their gears and more than the gears they had when they last opened the lab, the theme screen's lab button glows as a card a held key can open does (its amber ring and glow, pulsing every 1.2 s; reduced motion: the glow, still); opening the lab puts it out until a dearer one comes within reach. The first time it glows for a player, the robot points across at it (his finger within 15° of its centre).

Day's box (B-254; PROGRESSION.md "Coming back"): the theme screen's top row ends with the day's box, 56px, after the key holder (the player's name is cut with an ellipsis to make room), 8px lower than the row's other buttons so none of it lies in the header's mute toggle's tap area. It is a button with an `aria-label` only, its look daily.js `boxState`'s: waiting, its latch's lamp dark and the box still (a tap rattles it ±4° twice in 300ms with two dull wooden knocks, nothing else); ready, its lamp lit amber, a soft amber glow round the box, and every 3 s a rock like a held key's padlock (reduced motion: no rock), and on a 7th day of a streak (14th, 21st, ...) trimmed in amber bands with a small star on its lid; opened, its lid standing open behind it, the box empty and dimmed to 0.6, taking no tap. As the theme screen shows a ready box the robot points up at it, his finger aimed at the box. A tap on a ready box opens it in a fixed layer over the theme screen (the scene's column, under the frame, clipped, as a new game's crate), about 2.6 s: a light scrim (the robot stays over it and gasps); the box flies to the middle (40% down), growing to 120px (400ms); under it the strip of the week's seven day lamps fades in and lights them one by one, 70ms apart, up to today's place in the streak's week, each with a ping, and today's lamp flares (1.6x and an amber ring, 240ms); the box shakes (±3°, 200ms); its lid bursts off up and away with an amber glow and 8 amber and teal sparks; the gift rises out of it (56px over it), hangs and flies where it goes (400ms): gears, one small cog per gear (22px) into the header's gear counter, its count flipping up as each lands, each with the cog's clink; a spare bulb (lit, the TV bulb's look, 40px) into the player's picture button, which pops (1.15x), with a short power-up; a decoration (its drawing, 64px) to the lab button, which pops, with a sparkle. Then the strip fades, the scrim fades and the box flies back to its spot, open. A tap anywhere skips to the end. Reduced motion: fades only, at the same times, with the same sounds.

Conventions on these screens: numbers are Courier Prime split-flaps; "sticker" is an amber disc with a light star (dark = none); earned / unearned, mastered / missed and a theme's stages cleared / not cleared are lit / dark (stars, bulbs), never ticks, crosses or outlines. There is no level picker: how hard a round is comes from its theme's stage (PROGRESSION.md "Stages", B-215).

## Boss screen (BACKLOG B-232)
The thief bot at the end of every stage (PROGRESSION.md "Bosses"; the approved mock `design/reference/boss-thief.html`, its rules and feel). It is the play scene: the sharp lab, the frame, the header (logo, the back arrow to the stage map, the mute toggle), the console with the robot behind it and the check dome, which is the zapper (its off look, lit while a zap leaves it; no taps). The TV picture, the plate, the rail, the bench, the lever, the speaker and the gear counter are hidden; in the console's middle sits a round brass window with dark glass, where the part drops when the thief is beaten. The lab is dimmed red while the boss runs.
- **Under the logo** (360x740): the pairs found (one small dark card each, lit teal when found) on the left, the kid's gears (a cog and split-flaps) on the right; then the thief's track: the fuse bar (B-247), a thick brass casing (22px at 360) across the full width, its right end running into the vent (a charcoal grille box), the thief standing on it; then the card table: green felt (the teal) in an ink edge with a brass ring, the cards face down in rows of 5, the last row centred. A card is 3:4: its back amber stripes in a cream border with a brass cog; its face cream paper, a picture filling it, or the word in Andika Bold as large as its longest line fits, in two lines at the word's break for 7 letters or more (the B-213 chunks). The only words are the cards' target words (a fake is a misspelt one); no other text.
- **The thief:** a wind-up tin robot that belongs in the lab, about 116px wide at 360: a red tin can of a body (`--error`, lit and shaded within the tints) with brass rivets and a seam, one big lens eye (a brass rim, dark glass, an amber iris whose pupil looks at the cards he picks), a brass grille mouth, an antenna with a blinking red lamp, a wind-up key on his back that turns, thin brass legs that tiptoe, a claw holding the stolen part (the stage's own, B-249: the motor, the drum, the bellows, the organ pipes, the horn or the big bulb, at half its size). Poses: sneak (walking: tiptoe, body bob), laugh (the eye squints, the grille opens, the body shakes, the key spins fast), hit (the eye spins, a spring pops out of his head, a smoke puff), swap (the claw reaches down), point (an arm along the fuse bar), escape (dives into the vent), burst (bolts, springs and his key fly apart).
- **The clock is the thief** (B-247, human 2026-12-16; B-232's lamps and the vent's alarm lamp are gone): one thick fuse bar is the clock a kid reads at a glance. In its dark run lies the cord, a braided fuse lit from above, from the burning end to the vent: full at the start, empty at the vent, draining smoothly as a pure function of his clock (what is left of his way). Its colour by what is left: green (`--fuse-go` #7ac242, a new colour, DECISIONS 2026-12-18) above half, amber (`--amber-deep` lit 15%) down to a quarter, then red (`--error`), each change a 0.3 s blend. At the burning end a cream and amber spark flickers with tiny sparks spinning off it (red in the red), lit while the boss is in play. The thief stands on the bar riding its burning end: it runs from behind his heel at the start to his toes at the vent. A knock-back refills the cord a little with a flash of the zap's teal (0.5 s); a push drains it a step. In its last 5 s, while he walks, the bar shakes slightly (±1.5 px, 0.16 s) and ticks: the fuse's tick, louder than his walking tick, every 0.25 s (his tick every 0.5 s before). No numbers, no words.
- **Entrance:** the lights flicker and dim red, an alarm light turns over the lab with its sound and a drumroll, the robot ducks behind the console, the thief drops in with a clank, points along the fuse bar to the vent and laughs while the bar fills once from empty to full, from him to the vent (0.8 s, ease-out), so the kid sees what it is before it runs, then the cards are dealt onto the table; his clock starts when the last has landed, and the spark lights.
- **Beats:** a card flips in 3D (0.4s). A pair: a jagged zap (cream core, teal glow) flies from the dome to the thief, sparks, he is hit and knocked back, the pair swells and drops off the table (a bigger zap for a second pair in a row). A miss: he laughs, the cards turn back; on every second miss (B-247) he then hops onto the table, grabs two face-down cards, slides them to each other's places and hops back. A fake caught: it shakes, its wrong letters turn red with a wavy underline (`--error`), a cream bubble over it shows the right spelling with the fixed letters in teal, underlined; he laughs and jumps ahead. A fake called out (a second tap on a word card up, stages with fakes; B-234): its wrong letters turn red, then as at the end its letters spin out and the right ones drop in (teal), it glows and zaps him, and it swells and drops off the table. The end: the fakes left turn up together, red letters; one by one the wrong letters spin out and the right ones drop in (teal), the card glows and zaps him; then the final big zap, he swells and bursts, the part drops into the console's window.
- **End card:** a cream panel over a dark scrim: won, the theme's machine across its top (240px at 360, its parts so far in their sockets, the others' outlines), three stars (lit by how far he was from the vent) and the gears won ("+N") under it; lost, the thief laughing with the part and the gears won; back (the arrow, to the stage map) and play again (a turning arrow). Icons only.
- **The part goes into its machine** (B-249, human 2026-12-16; about 1.5 s): as the won card shows, the machine slides up into view (350 ms, inside its box, which clips it); the part flies from the console's window into its own socket on a high arc, spinning (from 250 ms, 600 ms), the last quarter turn still off, then turns to fit (250 ms) and clicks in at 1.1 s: it presses in from 0.9, its outline goes, the socket's rim lights once (amber, 400 ms), 8 cream specks of dust puff out and a clunk sounds. With the last part (the machine whole) it then powers on once, about 2 s: its lamps come on one by one (70 ms apart), its parts move once each in stage order (the motor hums and its flywheel spins twice, the drum bounces, the bellows squeeze, the pipes stretch up, the horn wobbles, the bulb swells and lights), its cogs turn, with the motor humming up, a tick per lamp and a parade organ's chord (F major). A tap on the card skips to the end (the part in its socket, a whole machine lit); every win plays it, also a replay's. Where beating the boss opens a new game, its crate comes after, on the stage map. Reduced motion: the machine fades in, the part fades in at its socket at the click, the rim's light fades in and out, the lamps and the bulb fade on together; nothing flies, turns, puffs or moves; the sounds still play.
- **Ways in:** on the stage map a station whose boss waits has the thief's face on its top right corner, pulsing, and is the start; a beaten boss shows the stage's part there (B-249). The round end of a round that just cleared its stage has a pulsing button with the thief's face between themes and play again.
- **Sound:** all made in code (audio.js): flip, drumroll, alarm, clank, cackle, tick, zap, hit, buzz, swap slide, boom, fanfare (and whoosh, swell, escape, gear, and the win's chime on a fake caught or called out, and the fuse's tick in its last 5 s, B-247), effects the mute stops; the robot's voice is only the words he reads.
- **Reduced motion:** no shake, no flying cards (they fade), the thief slides without bouncing and fades in and out, no sparks or bolts, the alarm light and the pulses stand still; the clock still runs. The fuse bar (B-247): it fades in instead of filling, does not shake in its last 5 s and its spark glows still; its colour, its flash and the ticking stay.

## Runner (BACKLOG B-239, B-240)
The track fills the bench's box: three lanes of the bench's wood, darker, split by two brass guide rails, with cream dashes that scroll at the row's speed while it rolls and on at 0.35 of it once the word is answered. Gates come in from the right edge (hazard-striped posts, a brass bar, a cream sign with a word). The robot runs on the left, about 72 px tall, cream puffs drifting back from his base ring (at full rate while a row rolls, slower once the word is answered or while no row rolls).
- **Start:** he rises from behind the console onto the track as the round starts (300 ms, ease-out), clipped at the track's edge so he never crosses the console.
- **Lane change:** he slides (180 ms, ease-out) and leans 8° toward the lane and back, his eyes and head turning first.
- **Right pass:** the sign turns teal and flips up (rotateX, 200 ms, 80 ms after he reaches it) with a teal flash and a ring of 8 cream and teal sparks; he zips through (12 px forward and back); the word's letters fly from the sign into the slots one after another (the reveal's fly-in, 300 ms each, 120 ms apart), each slot opening as its letter sets off; then the slots pulse.
- **Wrong pass:** he bumps the sign and bounces back 14 px (180 ms); the sign shakes ±4 px, flashes `--error` red, then flips up and the row rolls on; a bulb goes off (none on a new game's demo word's first wrong pass, B-241).
- **Nobody steered:** a soft bump; the sign flips up, no red.
- **Hint:** the right sign's amber glow pulses on the dome's 1.2 s.
- **Reveal:** after the bump he slides himself into the right lane, waits 300 ms, then passes as on a right pass, in amber.
- **Reduced motion:** he fades in instead of rising; no puffs, lean, bounce, zip or sparks; the flash stays, flips and flying letters become fades and the hint's glow is steady; the rows still roll and he changes lanes without sliding.
- **Sound** (made in code, effects the mute stops, quieter than his voice): a whoosh on a lane change, a click as a right sign flips up, a clang on a wrong bump (the bulb it costs fizzles, B-246), a thud on a bump nobody steered, a rising whirr as the reveal steers him. Without sound every outcome shows: the teal flip and the letters landing, the red sign, the bump and the bulb, the amber glow, his own steering.

## Sorting bins (BACKLOG B-257, B-258)
The bins stand in one row on the bench, under the rail, their bottoms 82 px over the bench's bottom; the card waits on the rail's middle with the TV off. Each bin is an open crate: the card that goes in sinks under its front edge and stands in it, and its lamp stays dark until the card reaches it, so the light reads as the card's doing. Everything that flies is a copy of the card (sortfx.js, B-258); while one is in the scene the play screen clips, so nothing in flight can make the page scroll.
- **A new card** (B-258): slides in along the rail from its right end (300 ms, ease-out), 4 px past its place, and settles back (120 ms); a soft paper slide. The robot reads it (CHARACTER.md, Card in).
- **Drag:** the card lifts 1.08 with the pick-up's shadow (120 ms, a block's), and the robot's eyes follow it. Let go with its centre over a bin's column (the bench from the rail's bottom to the console's top), it goes into that bin; anywhere else it slides back onto the rail (200 ms, ease-out). A tap on a bin's column does the same as a drop there.
- **Into a bin** (B-258): let go over its column, the card glides to the bin's mouth (120 ms, ease-out); on a tap it flies there on an arc (300 ms, ease-in-out, its top 36 px over the line). Then it drops in (200 ms, ease-in, 26 px), shrinking to the bin's inside.
- **Right bin:** as the card lands the bin squashes (0.94 tall and 1.03 wide about its bottom, and back, 160 ms), its lamp lights teal with a flare 1.8 times its size (600 ms), six cream specks of dust puff from its lip and the cards already in it jostle back behind it (240 ms, a little overshoot); a hollow wooden thunk with the lamp's tick. The card stands in the bin (scaled to its inside), the TV tunes in to the word's picture and at the lock the word is correct: the TV's win, the cogs, the robot's Correct moment; the dome is `next`.
- **Wrong bin:** the card dips into the bin (120 ms, ease-in) and springs out on an arc back to its place on the rail (400 ms, `back.out(1.4)`, its top 30 px up); the bin rattles ±4° twice (300 ms) and its lamp flashes red twice (400 ms), then stays red until the next drop; a softer thunk, the tick and a spring's boing. A bulb goes off (it fizzles, B-246; none on a new game's demo word's first wrong drop, B-259).
- **Hint** (the word's second miss): the right bin's lamp and label glow amber, pulsing on the dome's 1.2 s, and the robot points at it.
- **Reveal** (the third miss, or the round's last bulb): after the wrong bin's dip and spring back, the card lifts off the rail by itself (14 px, 1.08, 200 ms, ease-out), glows amber and flies on an arc into the right bin (400 ms, ease-in-out, its top 48 px up), then drops in as on a right drop, its lamp amber and still; the runner's whirr as it flies. The TV tunes in.
- **Reduced motion:** no lift (the card keeps its size, as a block does), no slide back (the card is back at once); fades only: a new card fades in on the rail (200 ms); a card into a bin fades out where it is (200 ms) and in at its bin (200 ms) as the lamp lights; a wrong drop dims the card to 0.35 and back (400 ms) as the lamp flashes red; the reveal, after that, glows the card amber on the rail (200 ms), then fades it out and in at its bin. No arc, bump, squash, rattle, dust or jostle; the lamps' light and flashes stay and the hint's glow is steady. The same sounds.
- **Sound** (made in code, effects the mute stops, through one gain of 0.35, quieter than his voice): the paper slide, the thunk and the tick, the boing, the whirr; the win's chime comes with the TV's win, as ever. Without sound every outcome shows: the teal lamp and the TV coming on; the red lamp, the card springing back and the bulb; the amber glow; the card flying by itself.

## Screenshots (implementer produces, reviewer checks)
- `tools/shot.mjs`, viewport 360x740, device scale 2, saved under
  `.agent/screenshots/<backlog-id>/<state>.png`.
- One screenshot per affected screen and per state in the acceptance
  criteria. Desktop shots, when an item names them: `--viewport 1024x740` (the column is 360 wide there: above 481px `--scene-w` is min(480px, 100vh x 360/740)); an item that names the column at 480 is also shot at `--viewport 1024x987`.
- A screenshot taken during motion is timed so that everything its name or the item lists shows in that one frame (e.g. a bulb off after its 300 ms flicker, a sign before it flips), and DECISIONS gives the time after the transition it was taken.
- Every screen change fades through the veil (B-242): a screenshot of a screen at rest is taken at least 200 ms (screens.js `FADE.ms`) after its screen change, and a shot timed 'N ms after a tap' that changes the screen counts from the screen change, with both times in DECISIONS.
- A screen whose layout follows the player's progress (the stage map's next station, the round end's stage bulbs and key) is also shot at 360x640 in its lowest case (a fresh player: station 1), and anything placed by measuring the layout stays inside the frame's safe area (`--safe-side`, `--safe-bottom`).
- A throwaway page shot with `tools/shot.mjs` (a contact sheet, a paused motion) has `<meta name="viewport" content="width=device-width,initial-scale=1">`, so it lays out at the viewport's CSS width and its boxes show at their stated size; DECISIONS gives one box's size measured on the PNG (B-251).
- A frame taken by pausing motion puts every running motion (GSAP's global timeline as well as every Web Animation) at the same time after the transition, so the frame shows the whole screen at that moment (B-258's sort-bounce showed the bulb its wrong drop cost still lit).
- A screenshot whose name or acceptance line has the robot pointing is taken after his pose has settled (character.js `TIMING.hands`, 350 ms after the point starts), so his finger is on its target in that frame (B-259).

## Screen checklist (reviewer, every screenshot)
- Play screen matches `design/reference/play-screen-v5.png` in layout,
  materials and light.
- Scene objects are the image assets; nothing in their place is CSS-drawn.
- No English on screen except the target word and the logo; numbers ok.
- Only palette colours; fonts as above.
- Tap targets ≥48px (slots may be 46px; on a 7–8 letter word a placed letter's tap area may be 40–45px wide when it spans the rail's full height, B-213).
- In the header no visible element (the gear counter's cog or digits) lies inside a toggle's or the back arrow's 48x48 tap area.
- A tap target just under the header keeps its whole box out of the header toggles' and the back arrow's tap areas, checked with `elementFromPoint` at 360x740 and 360x640 (B-254's day's box sits 8px under its row for this).
- Nothing clipped, overlapping, or scrolling sideways at 360px (on the play screen `document.documentElement.scrollWidth` equals the viewport width and `scrollHeight` its height; a positioned glow box past the column edge adds scroll, a `box-shadow` does not).
- A drawing mirrored to face the other way (`scaleX(-1)`) keeps the upper-left light: its contact shadow falls down-right and its highlights stay on its upper-left side (mirror those cues back).
- A game in the bench's place keeps its 48px tap targets over fitting a window shorter than 740px: it may pan vertically there (no more than classic's 9–10 letter words do at that size), never sideways, and its DECISIONS entry gives the pan at 360x640 next to classic's (B-248).
- An outline or ghost of a drawing (an empty socket's dashed part) shows every silhouette shape of the drawing, also those inside nested groups; one screenshot shows the outline and the filled drawing side by side.
