# Flip — backlog

Agents take the first item that has no `blocked:` and no `done:`.
Keep items small: one PR, one sitting. Each needs acceptance criteria.
`status:` lines are written by the orchestrator only (see CLAUDE.md).
Screenshots: 360x740 per DESIGN.md "Screenshots", under
`.agent/screenshots/<id>/`.

## M0 — plumbing test
### B-000 Add a health endpoint
- why: prove the agent loop end to end
- acceptance: GET /health returns JSON {"ok": true}; a test covers it; screenshot of the JSON in a phone-size browser exists
- status: done: https://github.com/kadmon76/flip/pull/2

## M1 — Playable round on a phone
Build order: tooling → theme → 5-word round → round-end → juice → sticker book.

### B-101 Screenshot tool and dev hook
- why: every later item must prove specific screen states (wrong, correct, revealed, 3 stars) in 360x740 screenshots; a plain headless `--screenshot` flag cannot drive state.
- acceptance:
  - `tools/shot.mjs <url> <out.png> [--eval '<js>'] [--wait <ms>]` exists. Node 22 only, no npm packages. It launches the headless Chromium under `~/.cache/ms-playwright/`, connects over the DevTools protocol, sets viewport 360x740 at device scale 2, runs `--eval` JS in the page if given, waits for `document.fonts.ready` plus `--wait` (default 300ms), saves a 720x1480 PNG, and exits non-zero on any failure.
  - `main.js` exposes `window.flip = { state, setState }` so `--eval` can drive screens. Nothing else reads `window.flip`.
  - A 5-line usage comment at the top of `tools/shot.mjs`.
  - Screenshots produced by the tool: `theme.png` (fresh load) and `play.png` (after `--eval` starts a round). Non-UI item: DESIGN checklist skipped; existing look is not yet restyled.
  - `manage.py check` and `manage.py test` pass.
- status: done: https://github.com/kadmon76/flip/pull/4

### B-102 Remove legacy frontend files
- why: `script.js`, `ui.js`, `style.css`, `mobile-fixes.css` are old code that agents may copy from by mistake; the new modules already replace them.
- acceptance:
  - The four files are deleted. `index.html` loads only `game.css` and `main.js`. `grep -rn "script.js\|ui.js\|style.css\|mobile-fixes" templates static` returns nothing.
  - `static/js/data.js` is deleted if nothing imports it; otherwise it stays and this is noted in the handoff.
  - The game still runs: `theme.png` and `play.png` show the same layout as B-101's screenshots.
  - `manage.py check` and `manage.py test` pass.
- status: done: https://github.com/kadmon76/flip/pull/5

### B-103 Theme screen to DESIGN
- why: the first thing the kid sees; sets the palette and type for every later screen.
- acceptance:
  - `game.css` defines the DESIGN.md palette as CSS variables on `:root` and uses them; no other colour literals remain in `game.css`.
  - Page background is the paper colour; header shows "Flip" in Fredoka One; body text 16px or larger.
  - One button per theme from `themes.json` (both existing themes appear), each a full-width card with 16px side gutters, at least 120px tall, showing the capitalised theme name and the image of the theme's first word. Tapping it starts a round.
  - At 1024px wide the content is centred with max width 480px (screenshot `theme-desktop.png` at 1024x740).
  - Bottom-left 96x96 mascot corner is empty.
  - Screenshots: `theme.png`, `theme-desktop.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/6

### B-104 Play screen layout to DESIGN
- why: the core screen; must fit a phone without scrolling and use the palette.
- acceptance:
  - Layout top to bottom: card with image, hearts, word counter ("2 / 5"), letter boxes, letter tray, result line, Check and Next buttons. All visible without scrolling at 360x740 for words up to 8 letters.
  - Tiles and boxes are at least 48x48px; boxes may shrink to 40px only for 8+ letter words. Tiles use Fredoka One, 28px or larger.
  - Card, tiles and boxes are white surfaces with the DESIGN shadow; filled boxes use the primary colour; disabled Check is visibly muted.
  - Mascot corner empty. Desktop centred at max width 480px.
  - Screenshots: `play-empty.png` (a 4-letter word), `play-long.png` (an 8+ letter word set via `--eval`), `play-desktop.png` at 1024x740. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/8

### B-105 Tap to place and drag feel
- why: touch-first; dragging alone is fiddly for a 9-year-old, tapping is faster and drag should feel tactile.
- acceptance:
  - Tapping a tray tile places it in the first empty box; tapping a placed tile returns it to the tray (existing). Both go through `setState`, no state on DOM.
  - Drag pick-up: scale 1.08 and lifted shadow in 120ms. Drop into a box: snap with `back.out(1.4)` in 200ms. Drop elsewhere: return in 300ms or less.
  - `prefers-reduced-motion`: no scale or overshoot, snaps are instant.
  - Screenshots: `play-tapped.png` (first box filled after one tap via `--eval` dispatching a click on a tile), `play-two-placed.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/10

### B-106 Check, wrong and reveal states
- why: the mistake rules in CLAUDE.md must be visible and consistent.
- acceptance:
  - Wrong check: one heart turns to the error colour and fades to muted, result line says "Not quite, try again", placed tiles stay, dragging still works.
  - Third wrong check: boxes fill with the correct tiles, result line says `The word is "duck"`, dragging disabled, Check disabled, Next enabled.
  - Correct check: result line says "Correct!", boxes turn to the accent colour, dragging disabled.
  - Next always advances; an unchecked word counts as wrong. Word counter increments. After the fifth word Next shows the round-end screen.
  - A word is recorded as `correct: true` only when checked correct with at least one heart left.
  - Screenshots via `--eval`: `play-wrong.png`, `play-correct.png`, `play-revealed.png`. Checklist passes.
- status: done: superseded by B-114 (https://github.com/kadmon76/flip/pull/31); old PR closed

### B-107 Round-end screen with stars
- why: the session ends here; stars are the reward the kickoff asked for.
- acceptance:
  - `static/js/score.js` exports `starsFor(correct, size)` with no DOM dependency: 5/5 → 3, 4/5 → 2, 2–3/5 → 1, 0–1/5 → 0. A Django test runs it through `node` and checks all four bands.
  - Screen shows three star outlines with the earned ones filled in the accent colour, the score "4 / 5", and the five words each with its image thumbnail and a tick or cross.
  - "Play again" starts a new round in the same theme (new random words, hearts and results reset). "Themes" returns to the theme screen. Both buttons at least 48px tall.
  - Mascot corner empty. Fits 360x740 without scrolling.
  - Screenshots via `--eval`: `round-end-3.png`, `round-end-1.png`, `round-end-0.png`. Checklist passes. `manage.py test` passes.
- status: done: https://github.com/kadmon76/flip/pull/14

### B-108 Character voice: audio.js and mute toggle
- why: the character's voice is the reason the kid keeps playing; it must be the only place sound is played.
- acceptance:
  - `static/js/audio.js` preloads pools from the existing files: `correct/*`, `error/*`, `celebration/tada.mp3`, `swipe/*`. `play(kind)` picks a random clip from the pool; a new voice clip stops the one playing. File names with spaces are URL-encoded.
  - Sounds fire on: correct check (correct), wrong check and reveal (error), round-end shown (tada), tile placed in a box (swipe). Nothing else in `static/js` constructs `Audio` (grep).
  - The robot's clips come from `MOMENTS[moment].sound` in `static/js/character.js`, not from a second trigger list. The swipe plays whenever a block goes into a slot, including the block that fills the last slot (`filledEarly`/`filled`), and not when a block returns to the bench or the reset lever fires.
  - `state.muted` exists, persisted to localStorage key `flip.muted`. A mute toggle in the header top-right, at least 48x48px, switches icon between speaker and muted speaker. Muted means no sound plays at all.
  - First user gesture unlocks audio; no console errors from autoplay policy on load.
  - Screenshots: `header-sound-on.png`, `header-muted.png`. Checklist passes.
  - Mute look (issue #39, answer B): until switch images exist, ship the interim cream glyph (28px, in a 48x48 tap area, top-right, wave or cross), as already built on branch `agent/wip/B-108-20261011-020002`; start from that branch. The brass switch is B-108b.
- status: done: https://github.com/kadmon76/flip/pull/44

### B-108b Mute switch from images
- why: v5 shows the mute control as a brass switch with a cream knob (issue #39, answer B).
- acceptance:
  - Uses `static/images/ui/mute-switch-on.png` (knob right, sound on) and `mute-switch-off.png` (knob left, muted): same 180x59 canvas, transparent, lit from the upper left, no baked-in cast shadow (add the DESIGN contact shadow in CSS). Assets are read-only.
  - The toggle becomes the small cream speaker glyph (about 14px, code, wave or cross) followed by the switch, both on the logo's centre line at the top right as in v5. The switch keeps its 3:1 shape, about 60x20px at 360 wide. One button covers glyph and switch, tap area at least 84x48. The two images are stacked and swapped by class (as the lever and dome do), so there is no flash on the first toggle. No game logic changes.
  - Screenshots: `header-switch-on.png`, `header-switch-off.png`, plus a 3x zoom of both. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/47

### B-109 Wrong feedback: wiggle and heart fade
- why: a mistake should feel gentle and clear, not punishing.
- acceptance:
  - On a wrong check, tiles sitting in a box with the wrong letter wiggle ±6px horizontally for 300ms, and those boxes get a `wrong` tint in the error colour that stays until the kid next moves a tile.
  - The lost heart (already error-coloured from B-106) fades to muted over 200ms when the kid next moves a tile, alongside the wrong tint clearing. Input is never blocked.
  - `prefers-reduced-motion`: no wiggle, tint only.
  - Screenshots via `--eval`: `play-wrong-boxes.png` showing the tinted wrong boxes and a lost heart. Checklist passes.
- status: done: superseded by B-114 (https://github.com/kadmon76/flip/pull/31); old PR closed

### B-110 Correct feedback: confetti, box pulse, star pop
- why: the moment of success is the game's main reward beat.
- acceptance:
  - On a correct check the boxes pulse once and up to 40 confetti particles in palette colours burst from the card using GSAP (already loaded), total 600ms, removed from the DOM afterwards. Input is not blocked.
  - On the round-end screen the earned stars pop in one after another with `back.out(1.4)`, 200ms each.
  - `prefers-reduced-motion`: fades only, no confetti.
  - Screenshots: `play-correct-confetti.png` captured with `--wait 200` after the check, `round-end-3.png` after the stars settle. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/20

### B-111 Sticker storage and "new stickers" on round-end
- why: the sticker book needs persisted mastery before it can be shown.
- acceptance:
  - `static/js/stickers.js` exports `load()`, `add(theme, word)`, `has(theme, word)`, `all()` over localStorage key `flip.stickers.v1` with shape `{ "<theme>": ["duck", ...] }`. Corrupt or missing data yields an empty book. No DOM dependency.
  - A Django test runs the module through `node` with a fake localStorage and checks add, has, dedupe, and corrupt JSON.
  - A word is added when it is checked correct with at least one heart left.
  - The round-end screen shows "New stickers: N" (N counts only words not already in the book) and puts a sticker badge next to those words in the list.
  - Screenshots via `--eval` seeding localStorage: `round-end-new-stickers.png` (some new), `round-end-no-new.png`. Checklist passes. `manage.py test` passes.
- status: done: https://github.com/kadmon76/flip/pull/22

### B-112 Sticker book screen
- why: the collection the kid walks away with; the M1 finish line.
- acceptance:
  - A "Stickers" button on the theme screen (at least 48px tall) shows `screen-gallery`; a "Back" button returns to the theme screen.
  - For each theme in `themes.json`: a heading with the count "3 / 12", then a 3-column grid at 360px. Mastered words show the image and the word; unmastered words show the image greyed out (CSS filter) with "?" instead of the word.
  - Empty state text when no stickers at all, in the character's tone (one short line).
  - The screen scrolls vertically; nothing is clipped horizontally. Mascot corner rule does not apply here.
  - Screenshots via `--eval` seeding localStorage: `gallery-empty.png`, `gallery-some.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/24

## M1b — Restyle to the approved play screen (v5)
Build order: scene → controls → robot → other screens. Reference:
`design/reference/play-screen-v5.png`, rules in DESIGN.md and CHARACTER.md.

### B-113 Play screen scene and layout to v5
- why: the play screen still uses the old pastel look; v5 is approved.
- acceptance:
  - Background `bg-lab.jpg` full width, anchored top; frame overlay via
    border-image exactly as in DESIGN.md "Layout"; content inside the
    safe area.
  - The word picture is shown inside the TV screen area (x 28–70%,
    y 16.4–30.5% of the background), masked to rounded corners, with
    scanlines and teal glow.
  - Brass plate shows three lives bulbs (lit = `--amber`, lost =
    `--bulb-off`) and a split-flap counter "n / 5" in Courier Prime Bold.
  - Brass slot rail with 46px slots, 6px gap; 6 letters in one row at
    360px; 7–10 letters wrap into two even rows.
  - Clay letter blocks in Andika Bold, lowercase, 52px min, ±4° rotation,
    loose staggered rows of max 4. Fonts loaded from Google Fonts.
  - No English text on the play screen except the target word and the
    "flip" logo; the result line is removed (feedback comes in B-114).
  - Palette variables from DESIGN.md replace the old ones; no other
    colour literals.
  - Screenshots: `play-4.png` (duck), `play-6.png` (rabbit),
    `play-10.png` (helicopter). Each compared to the v5 reference.
- status: done: https://github.com/kadmon76/flip/pull/28

### B-114 Console controls: check/next dome, reset lever, speaker
- why: the controls are physical objects on one console (v5); the dome is
  both check and next; the kid asked for a hear-the-word button.
- acceptance:
  - `console.png` pinned to the bottom of the safe area; on its plate,
    left to right: reset lever, speaker, check dome, positioned as v5.
  - Dome states per DESIGN.md "Controls and states", including the slow
    ready pulse when all slots are filled, and next-word behaviour after
    a correct answer or a reveal. `#next-btn` is removed (DECISIONS entry).
  - Reset lever returns all placed blocks to their start spots with the
    lever, rail-shake and hop animation. Tapping a single placed block
    still returns only that block.
  - Speaker plays the word's audio file from the content JSON through
    `audio.js`; `speaker-on` while playing; if a word has no audio file,
    show `speaker-cap`. (Easy/normal gating comes with the modes item.)
  - Wrong / reveal / correct feedback per DESIGN.md "Feedback", with no
    text. Existing wiggle/confetti code is reused and restyled, not
    duplicated.
  - `prefers-reduced-motion` behaviour as in DESIGN.md.
  - At 360x740 a 10-letter word (two slot rows, three block rows) fits with the console and the robot's head and shoulders without overlap; if the DESIGN numbers cannot all fit, open a question issue before changing block size, blocks per row or the console.
  - Screenshots: `console-empty.png`, `console-ready.png` (all slots
    filled), `wrong.png`, `correct.png`, `revealed.png`.
- status: done: https://github.com/kadmon76/flip/pull/31

### B-115 Robot behind the console
- why: the character is the reason kids come back; he must react.
- acceptance:
  - Robot sprite behind the console's left third, z-order below the
    console, head and shoulders visible.
  - At 360x740, 7–10 letter words leave no room for the ~20px pop-up above the second block row: the robot is drawn below the bench blocks in z-order and never covers them (DECISIONS, B-114 10-letter fit entry).
  - Pose and pop/sink/peek movement driven from state per CHARACTER.md
    "Moment map", from a single data table in `static/js/character.js`
    (moment → pose, movement, sound). No pose logic elsewhere.
  - Idle timer: 10s without input → thinking then sink; any input pops
    him back.
  - Screenshots: `robot-idle.png`, `robot-confused.png`,
    `robot-excited.png`, `robot-sunk.png`.
- status: done: https://github.com/kadmon76/flip/pull/33

### B-116 Interim restyle of theme, round-end and sticker book
- why: these screens still use the old look and English labels.
- acceptance:
  - All three per DESIGN.md "Other screens (interim)": blurred darkened
    lab backdrop, same frame, cream panels with brass border, palette,
    fonts.
  - No English labels: theme cards show the theme picture; buttons are
    icons (▶ play again, ▦ themes, ★ stickers, ← back). Numbers allowed.
  - Round-end shows stars, the five words (picture + the word, which is
    allowed) with a lit or dark bulb each, and the new-sticker badges.
  - Screenshots: `theme.png`, `round-end-3.png`, `round-end-0.png`,
    `stickers-some.png`.
- status: done: https://github.com/kadmon76/flip/pull/35

## M2 — Levels and hints
Decided by the human on 2026-10-10 (DECISIONS.md, "M2 levels and hints").
Three levels, picked with icons (1, 2 or 3 lit bulbs, no text), default easy.
Each miss gives more help: 1st miss shows which letters are wrong (exists),
2nd miss the robot gives one letter, 3rd miss reveals the word (exists).
Build order: way out → level picker → speaker per level → easy start →
lever → 2nd-miss hint → hard distractors → missed words return → level-up nudge.

### B-201 Back to themes from the play screen
- why: there is no way out of a round.
- acceptance:
  - A back icon button (line arrow, the same SVG as the sticker book's back, at least 48x48px) on the play screen, in the header to the left of the mute toggle (B-108), clear of the logo and of the robot. No text.
  - Tapping it goes to the theme screen at once, no confirmation. The unfinished round is dropped: no stars, no stickers, no results kept.
  - Any word clip playing stops.
  - Screenshots: `play-back.png` (play screen with the button), `theme-after-back.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/51

### B-202 Level picker and level in state
- why: the kid chooses how hard a round is.
- acceptance:
  - `state.level` is `'easy' | 'normal' | 'hard'`, default `'easy'`, persisted in localStorage key `flip.level` (read/write wrapped in try/catch; a missing or bad value is `'easy'`).
  - Theme screen: a row of three panel buttons above the stickers button showing 1, 2 and 3 bulbs (the lives bulb look); the chosen one is lit and pressed (`aria-pressed`), the others dark. `aria-label`s "easy", "normal", "hard". No text on screen.
  - The level is fixed for the round once a theme is tapped; changing it affects the next round.
  - Pure helper `levelRules(level)` (no DOM) returns the per-level rules used by B-203…B-207 (`hearBefore`, `firstLetterGiven`, `leverDropsWrongFirst`, `distractors`, `shortWordsFirst`); a Django test runs it through `node`.
  - Screenshots: `theme-level-easy.png`, `theme-level-hard.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/51

### B-203 Speaker per level
- why: hearing the word is the main help on easy and a reward on every level.
- acceptance:
  - Easy: the speaker plays the word at any time (today's behaviour).
  - Normal and hard, before the word is answered: the speaker does not play the word. Instead it plays the "hmm no" voice clip (`static/sounds/error/hmm no.mp3`, a placeholder until new lines exist) and the robot does a short confused "no" (moment `speakerLocked` in `character.js`: confused pose, a small head-shake). The speaker looks the same as normal; no lock icon.
  - On every level, once the word is answered (correct or revealed), the speaker plays the word.
  - Mute (B-108) silences all of it.
  - Screenshots: `speaker-locked-robot.png` (normal, after tapping the speaker). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/51

### B-204 Easy: first letter given, short words first
- why: an easy start for beginners.
- acceptance:
  - On easy the word's first letter starts in the first slot, locked: it cannot be dragged, the lever never removes it, and it is drawn as placed with a small lit-edge "locked" look (DESIGN tokens). Its tile is not on the bench.
  - On easy a round prefers words tagged `"difficulty": "easy"` in the theme JSON, then fills up with the shortest remaining words. Normal and hard pick as today.
  - A word whose only missing letters are the given one still needs a check (the dome lights when all slots are full, as now).
  - Screenshots: `play-easy-start.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/56

### B-205 Lever: wrong letters first, pull again to start over
- why: the kid fixes only what was wrong, but can always start the word over.
- acceptance:
  - Easy, after a wrong check: the first pull sends back only the letters in wrong slots; the letters in right slots stay and lock with the same "locked" look as B-204. The next pull (any time later, while placed unlocked or locked letters remain besides the given first letter) sends back every letter except the given first letter and unlocks them.
  - Normal and hard: one pull sends back every placed letter (today's behaviour). Letters are never locked.
  - Before any wrong check, on every level, a pull sends back every placed letter (except the easy given letter).
  - Pure helper `leverResult(level, current)` (no DOM) returns the letters that go back and the ones that lock; a Django test covers easy-after-wrong, easy-second-pull, normal and before-check.
  - Screenshots: `lever-easy-after-wrong.png` (wrong letters gone, right ones locked), `lever-easy-second-pull.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/56

### B-206 Second miss: the robot gives one letter
- why: help grows with each mistake instead of jumping from "wrong" to "here is the word".
- acceptance:
  - On every level, the wrong check that leaves one bulb lit also places one letter: the first slot that is empty or wrong gets its correct letter, flown in from the bench like the reveal fly-in (a wrong letter in that slot goes back to the bench first). That letter locks.
  - The robot plays a new moment `hintGiven` (happy pose, small pop) after his confused reaction to the miss, per CHARACTER.md "Presence" spacing.
  - A word answered correctly after a hint still counts as mastered (bulbs left).
  - Screenshots: `hint-second-miss.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/56

### B-207 Hard: two extra letters on the bench
- why: hard means choosing the right letters, not only ordering them.
- acceptance:
  - On hard the bench gets 2 extra letters that are not in the word, picked from a confusion table in a pure helper (pairs such as b/d, p/q, c/k, s/z, m/n, i/e, a/e, u/o: prefer the partner of a letter in the word, else a random letter not in the word). Never a letter already in the word.
  - The check ignores the extras; they can be placed and are wrong where placed. Reveal and the second-miss hint never use them.
  - The bench still fits 10-letter words plus 2 extras at 360x740 without overlap (new rows if needed; layout.js test extended).
  - Screenshots: `play-hard-extras.png`, `play-hard-10-letters.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/59

### B-208 Missed words come back
- why: practice lands on the words that are hard for this kid.
- acceptance:
  - A word missed (revealed or skipped) is remembered per theme in localStorage (`flip.missed.v1`, only read/written in one module, like stickers.js).
  - The next round of that theme includes up to 2 remembered missed words, in random positions; a word spelled correctly is removed from the list.
  - Stickers only for correct words (unchanged).
  - A Django test runs the round-picking helper through `node`.
- status: done: https://github.com/kadmon76/flip/pull/59

### B-209 Level-up nudge
- why: kids move up when ready, never forced.
- acceptance:
  - After two rounds in a row with 3 stars on the same level (not stored across page loads), on the round-end screen the robot (or, if the robot is not on that screen, a pulsing glow) points at a "next level" icon button (the next level's bulbs). Tapping it sets the level and starts a new round of the same theme. On hard there is no nudge.
  - Screenshots: `round-end-level-up.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/59

### B-210 Robot as a puppet
- why: six still pictures feel stiff. A puppet of separate parts with code-drawn eyes and a voice-driven "mouth" feels alive and lets the kid connect his voice to him. Approved by the human on 2026-10-11 after several rounds on a test page.
- reference: `design/reference/robot-puppet.html` is the approved test page. Serve the repo root over http (e.g. `python3 -m http.server`) and open `/design/reference/robot-puppet.html`. Its numbers (positions in "puppet px" on a 505x505 canvas, rotations, timings, eye sizes, eyebrow offsets, hand poses per moment) are the spec; port them, don't reinvent them. It is a single-file prototype: split it to fit the frontend architecture in CLAUDE.md.
- assets (read-only): `static/images/ui/robot/` has `body.png` and `head.png` (505x505 canvas, already aligned; the visor is empty), `browL.png`, `browR.png` (same canvas), and the hand shapes `hand-restL.png`, `hand-restR.png`, `hand-wave.png`, `hand-point.png`, `hand-ball.png`, `hand-palm.png` (2x density, placed by their centre; the left hand uses the right-hand shapes mirrored, except rest). The old `robot-*.png` poses stay in place until this item replaces their use.
- acceptance:
  - Layers: body, head (rotates around its neck pivot), eyebrows (inside the head), two hands. Eyes are drawn in code (SVG) inside a visor clip, as in the reference.
  - Hands are drawn above the console's top edge (a separate layer over the console) so they stay visible; the body and head stay behind the console as today. Hands never cover a console control's tap area or a bench block; adjust the rest pose if the lever is in the way and note it in DECISIONS.
  - Ambient life on every screen where he is shown: float, breathing, blinking (with an occasional double blink), eyes wandering, hands drifting, eyebrows bobbing out of step plus an occasional solo lift or wiggle.
  - Eyes and a small head turn follow the block the kid is dragging.
  - Moments as in the reference, driven by `character.js`'s `MOMENTS` table: round start, new picture (random of surprise / giggle / shock, looking up at the TV), letter placed, all slots filled (point at the dome; about 4 in 10 times the extra-excited version), kid idle 10s (think, sink, then every few seconds peek over the edge with no hands showing, until the kid's next input), wake up, wrong (head shake and shrug), wrong with peek (ducks to his eyes, looks left/right, small shiver, comes back), third miss (covers eyes, then relief), correct (fist pump), 3 in a row (two fists, double pop, cap sparks), round end (clap), speaker locked (head shake, shrug).
  - Talking: whenever a voice clip plays through `audio.js`, an AnalyserNode drives all four effects together: the scope mouth (a glowing line at the bottom of the visor showing the live waveform, faint and flat when quiet), eyes pulsing with loudness, cap glow and sparks on loud syllables, head bobs on peaks; the eyebrows also rise with loudness. Mute (B-108) silences the sound and therefore the effects.
  - `prefers-reduced-motion`: pose and shape changes only, no floating, bobbing or hops.
  - CHARACTER.md "Poses" and "Moment map" are updated to the puppet (parts, hand shapes, the moments above); the robot rule in CLAUDE.md "Project-specific rules" is updated for the hands-over-the-edge layer.
  - Pure parts (moment table, pose lookup, hand pose per moment, the loudness smoothing) get a Django test through `node`.
  - Screenshots: one per moment at 360x740 (`robot-<moment>.png`), plus `robot-talking.png` mid-clip and `robot-peek.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/63

### B-211 Locked letters you can see at a glance
- why: on easy, letters that stay put (the given first letter, right letters after the lever, the robot's hint letter) must look clearly different from letters the kid can move. B-204's thin amber edge on the brass bar is invisible at phone size (human, 2026-10-15, on #52).
- acceptance:
  - A locked letter differs from a movable one in at least two ways, and the difference is obvious at real phone size (360x740 screenshot, not zoomed): for example a different tile colour or material, sitting sunk/fixed into the slot, and a fixed-looking detail that fits the lab machine (brass rivets or a clamp on the tile). No words; a lock icon only if nothing else reads clearly.
  - Fits DESIGN.md's retro lab look; colours from DESIGN tokens or new tokens added to DESIGN.md.
  - One look for every locked letter (B-204 given letter, B-205 lever lock, B-206 hint letter), driven only by the slot's `locked` flag.
  - When a letter becomes locked (lever or hint), a short "clunk" moment (small press-in motion; a sound only if a fitting one exists).
  - Pick the look yourself: try 2–3 options, keep the clearest, put the others' screenshots in the PR. Don't ask the human.
  - DESIGN.md "Controls and states" records the chosen look.
  - Screenshots: `locked-easy-start.png`, `locked-after-lever.png` (locked and movable letters side by side). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/63

### B-212 Next-word dome you can't miss
- why: after a correct word the kid must see at once that the dome means "go on". In the 2026-10-15 preview playtest its blink was too weak to notice (also raised 2026-10-13). This is about being noticed, not the overall look; the bolder restyle comes later.
- acceptance:
  - Once a word is correct, the check dome blinks clearly brighter and bigger than now (light that reaches past its rim, a visible on/off rhythm), obvious at 360x740 on a phone without zooming. Stays in DESIGN.md's palette and style.
  - If the kid has not pressed it after about 4 seconds, the robot nudges toward it (a point or look at the dome, per CHARACTER.md; a voice line only if a fitting clip exists) and repeats at most every 8 seconds.
  - The "all slots filled" ready pulse before a check stays calmer than the next-word blink, so the two read differently.
  - `prefers-reduced-motion`: a steady strong glow instead of blinking.
  - Screenshots: `dome-next-on.png`, `dome-next-off.png` (both blink phases), `dome-robot-nudge.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/63

## M3 — Long words and a TV that tunes in
Decided by the human on 2026-10-16 (long words) and 2026-10-18 (TV motion, prototype v3).
Content (the word list, word pictures, voice) is made in chat sessions and lands in its own PRs. The theme files under `static/data/` are written by that content batch from the word list, never by an agent; content stays read-only here.
Build order: long words → TV tune-in. Picture life and win are now M5 (the theme data carries each word's `motion` fields).

### B-213 Long words: one row up to 8 letters, chunk break for 9–10
- why: splitting a long word in an arbitrary place ("helic / opter") hides the word's shape, which is the thing being learned. Words should break as rarely as possible, and when they must, the break should teach something: a compound word's parts or a syllable chunk. Decided by the human 2026-10-16.
- acceptance:
  - Slot sizes by word length (in `layout.js`, `slotLayout`):
    - 1–6 letters: unchanged, 46px slots, 6px gap, one row.
    - 7–8 letters: one row, no break, even when the word entry has a `break` field. Slots shrink to the largest size that fits the rail, never below 36px (about 40px for 7 letters, 36px for 8 at 360 wide), gap 4px. Letters inside the slots scale with them (about 0.58 of the slot size).
    - 9–10 letters: two rows at full 46px, split at the word entry's `break` (the number of letters on the first row), never by even halves. Each row is centred.
  - Bench blocks stay 52px for every word length. Only the slots change size.
  - Small slots stay easy to use: at 36–40px a slot's tap and drop area covers the full rail height (about 52px tall), so tapping a placed letter to send it back still works for a kid's finger. Drop snapping still picks the nearest slot.
  - Data: `break` comes from the word data format (the content batch writes it; e.g. `helicopter` 4 = heli | copter, `submarine` 3 = sub | marine, `motorbike` 5 = motor | bike). A 9–10 letter word with no `break` falls back to the even split and logs a console warning. If the theme data doesn't carry `break` yet when this runs, the tests and screenshots use a test entry that does; don't edit the theme files.
  - Brass joint: when a word breaks, a small brass joint sits at the end of the first row and the start of the second, showing it is one word in two chunks. It is drawn in code in DESIGN.md's palette (brass, brass-dark, cream). Its exact look is provisional; the human may restyle it later in Claude Design, so keep it in one small, easily replaced component. When a broken word appears, the joint glows once (about 600ms; a steady state under `prefers-reduced-motion`).
  - Locked letters (B-211) and the second-miss hint letter (B-206) stay clearly visible in 36px slots.
  - Layout fit: at 360x740 every word of 1–10 letters still fits without overlap with the console, dome and robot, including hard mode's 2 extra letters (B-207). Extend the layout tests for the new sizes and the split rows.
  - DESIGN.md "Layout" slot rail line is updated to this ladder (replacing "Six slots fit one row; 7+ letters wrap into two even rows"), with a DECISIONS entry.
  - Screenshots: `long-7-scooter.png`, `long-8-letters.png` (any 8-letter test word), `long-10-helicopter.png`, `long-9-motorbike.png`, `long-10-hard-extras.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/71

### B-214 TV tune-in on every new word
- why: the TV is an old analog set, so each new word should tune in like changing the channel. It makes every new picture a small event and sets up the funny picture motion that comes next. Approved by the human on 2026-10-18 (prototype v3).
- reference: `design/reference/tv-motion.html` is the approved prototype. Serve the repo root over http (e.g. `python3 -m http.server`) and open `/design/reference/tv-motion.html`. Its layer 1 "TV" (`tuneIn`, `hiss`, `ambientRoll`, the `.tune` canvas and `.roll` bar) is the spec: port its numbers and drawing, don't reinvent them. Its layers 2 and 3 (life, win), its bat and taxi pictures and its page layout are for a later item; leave them out.
- acceptance:
  - On every new word (the round's first word and each next word), the TV plays the tune-in for about 1 second: fine streaky snow, a dark sync bar rolling down, the word's picture rolling vertically and tearing sideways, slowing, then locking still. Drawn in code over the picture, inside the TV screen's rounded mask and under its scanlines and glow (DESIGN.md "TV screen").
  - A short hiss with a channel click plays with it, made in code (Web Audio, no sound file), started through `audio.js` (the only place sounds play) and silent when muted.
  - After the lock, the TV stays alive but quiet: a faint bar rolls past every 6–11 seconds, and a rare 90ms dim flicker. Nothing that pulls the eye from the letters.
  - Never blocks input: the kid can drag and place letters while the TV tunes in.
  - The robot's "Picture shown" moment (CHARACTER.md) starts as the picture locks, not during the snow.
  - The wrong-check static flicker (DESIGN.md "Feedback", 150ms) still works; it may reuse the new snow drawing.
  - Works with today's pictures and with the new `.webp` word pictures under `static/images/words/` (4:3, teal background).
  - `prefers-reduced-motion`: a 250ms fade in instead of the snow and roll; no ambient bar or flicker.
  - Performance: the drawing loop runs only during the tune-in and stops at the lock; nothing animates while the play screen is hidden. Smooth on a mid-range Android phone.
  - Architecture: the tune-in is one-shot motion keyed on the word changing (a transition, like `feedback.js`'s TV static); the CLAUDE.md architecture list names where it lives. No state outside `state.js`.
  - DESIGN.md records the tune-in and the ambient bar next to the TV screen line.
  - Screenshots: `tv-tune-snow.png` (early in the tune-in), `tv-tune-roll.png` (picture rolling), `tv-locked.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/71

## M4 — Stages instead of levels, gears and boosts
Decided by the human on 2026-10-13 (stages, gears, boosts) and 2026-10-15 (lever rule); build decisions 2026-10-21. **Read PROGRESSION.md first**: it is the source for every item here, and its tables are the starting numbers. CLAUDE.md "Product rules" already describe where M4 ends up.
Looks: new screens and controls use the interim style (DESIGN.md "Other screens", the lab palette, no English text). The human will restyle them later in Claude Design, so keep each new visual piece in one small, easily replaced component. Choose the interim look yourself and record it in DECISIONS; don't open a question issue only about looks.
Since 2026-10-23 the theme data is full (four themes, 130 words, every stage); the stage and round tests keep a frozen copy of the earlier partial data (`spelling_game/fixtures/sparse-data/`). Every item must work with sparse stages and with full ones.
Build order: stages replace levels → lever rule → stage rounds and clearing → stage map and replay → gears → boosts → struggle help.

### B-215 Stages replace the level picker
- why: difficulty should come from moving forward in the game, not from a picker the kid doesn't understand (playtest 2026-10-13: the three bulb buttons were unclear, and the stickers button under them got pressed as if it were "start"). PROGRESSION.md "Principles", "Stages".
- acceptance:
  - New `stage.js` replaces `level.js` (pure, no DOM, no module state; a Django test runs it through `node`): `STAGES` = `[1, 2, 3, 4, 5, 'long']`; `stagesOf(data)`, the stages a theme's data has words in, in that order; `stageRules(stage)`, PROGRESSION.md's table as `{ givenFirst, extras }` (anything that is not a stage gets stage 1's rules).
  - `state.round.stage` replaces `state.round.level`. Gone: `state.level`, the level streak `state.streak` (the robot's own `streak` moment, from the round's results, stays), `level.js`, reading or writing localStorage `flip.level` (a stale value is simply ignored), the level-up nudge (B-209: `#level-up-btn`, its `.level-up` styles, main.js's `onLevelUp` wiring and `levelUpFor`), and the level picker (`#level-picker`, `#level-easy`, `#level-normal`, `#level-hard`). Removed ids leave the template and CLAUDE.md's id list, with a DECISIONS entry. The theme screen shows the theme cards and the stickers button.
  - round.js `makeWord(entry, stage, newId)` reads `stageRules`: `givenFirst` gives the first letter, locked (as easy did); `extras` puts that many extra letters on the bench, `CONFUSIONS` first (as hard did). A round's stage rules apply to every word in it, review and fill words included.
  - Words are picked by `stage`, never by `difficulty`. The data's `difficulty` field is no longer read (the content batch drops it later; don't edit the data).
  - The speaker plays the word on every stage, before and after it is answered: `speakerAction` no longer gives `'locked'`. `speaker-cap` stays for a word with no audio file, as today. Keep the `lockedTaps` counter and the robot's `speakerLocked` moment and its "hmm no" (character.js plays them when `lockedTaps` changes): nothing from the speaker adds to it any more, and B-219 adds one when the kid can't afford a boost. CHARACTER.md's "Speaker locked" row says it now comes from a boost the kid can't afford (B-219).
  - Until B-215b, the lever behaves on every stage as easy's did (`leverDropsWrongFirst`).
  - Until B-216, a tapped theme plays a round of its first stage: up to 2 missed words back (as today), then that stage's words at random, filled from the theme's other stages (nearest first) when it has fewer than 5.
  - Docs: DESIGN.md's level-picker convention and the speaker's held-back line (B-203) follow the stage rules; CLAUDE.md's architecture list replaces the `level.js` bullet with `stage.js` and updates the round.js and controls.js bullets.
  - Tests: the level tests become stage tests.
  - Screenshots: `theme-no-levels.png`, `stage1-first-letter.png`, `stage3-one-extra.png` (stage forced through the dev hook). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/76

### B-215b Lever rule on every stage
- why: after a wrong check the lever should keep what the kid got right, on every stage, without ever working as a free check (human, 2026-10-15; PROGRESSION.md "Lever rule").
- acceptance:
  - State on `current`: `rightAtCheck`, the tile ids the word's last wrong check found right, per slot (null before any wrong check), and `justPulled`, true after a lever pull and false after any block move (drag, tap or a robot letter landing). After a pull `returnAll` sets the status back to `'playing'` as today, so `justPulled` is what tells a second pull apart.
  - A pull (drag.js `leverResult`, `returnAll`, no level or stage argument): with `justPulled` true, start over: everything goes back but the given letter, the robot's hint letter and a boost's letter (B-219), including letters a pull locked, and `rightAtCheck` is cleared. Otherwise, after a wrong check (`rightAtCheck` set): the blocks in `rightAtCheck` that are still in their own slot stay and lock; everything else goes back, also blocks moved or placed after the check (the lever never judges a letter the check didn't). Before the word's first wrong check: everything but the given, hint and boost letters goes back.
  - DESIGN.md "Controls and states" (reset lever, locked letter) describes this rule instead of easy's; CLAUDE.md's drag.js bullet is updated.
  - Tests through `node`: a pull right after a wrong check; a wrong check, a block moved, then a pull; a wrong check, a new block placed in an empty slot, then a pull (it goes back); a second pull; a pull before any check; the given and hint letters through all of them.
  - Screenshots: `lever-after-check.png`, `lever-after-move.png` (a wrong check, one block moved, then a pull: the checked-right letters stay, locked), `lever-start-over.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/76

### B-216 Stage rounds, clearing a stage, and the next stage
- why: the kid moves forward by playing; each stage is a short set of words, and clearing it opens the next (PROGRESSION.md "Stages").
- acceptance:
  - New `progress.js`, the only place localStorage `flip.progress.v1` is read or written (every read and write in try/catch, as stickers.js): `{ "<theme>": { "solved": [word, ...], "cleared": [stage, ...] } }`, keyed by the theme keys as they are (`animals`, `transportation`), like stickers and missed words. Pure helpers, tested through `node`: `currentStage(data, progress)`, the first stage of `stagesOf(data)` not cleared (all cleared: the last one); `afterRound(progress, data, stage, results)`, which adds every word checked correct this round to `solved` (help counts; a revealed word does not) and adds `stage` to `cleared` once all of its words in the data are solved, and says whether it was just cleared. A cleared stage stays cleared, even when the data later adds words to it.
  - round.js `pickRound` for a stage follows PROGRESSION.md "Rounds": up to `MISSED_BACK` missed words, then the stage's unsolved words, then its solved words, then words from earlier stages, then, only if still short, from later stages (nearest first); 5 words in random order. Tests use today's data (transportation stage 1 is only `bus`, stage 2 is empty) and a full test theme.
  - Tapping a theme plays its current stage. The round's stage is fixed for the round.
  - Progress is recorded once per finished round, in `onNext`'s round-end branch (where missed words are recorded). A round left with the back button records nothing.
  - Round-end: under the stars, a row of the theme's stage bulbs (one per stage, lit = cleared; DESIGN.md "Other screens" conventions). When the round cleared its stage, that bulb lights with a pop as the stars finish (reduced motion: it is simply lit). Play again (▶) starts the theme's current stage, so after a clear it is the next one.
  - Screenshots: `round-end-stage-cleared.png`, `round-end-not-cleared.png`, `play-next-stage.png` (the first word after clearing stage 1: no given letter). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/76

### B-217 Stage map: see your progress, replay a stage
- why: the kid sees how far they got in a theme and can go back to a cleared stage for confidence, missing stickers or gears (PROGRESSION.md "Replay").
- acceptance:
  - Tapping a theme card opens a new stage screen (`#screen-stages`) for that theme. It shows the theme's picture at the top and one station per stage in `stagesOf(data)` (up to 6), in the interim style: a cream panel button with the stage number as a split-flap digit (the `long` stage shows a small brass joint between two chunks, the B-213 joint, instead of a digit) and one bulb. Cleared: bulb lit, tappable. Current: bulb pulsing amber, the button raised and glowing, tappable; this is the screen's obvious start. Not open yet: bulb dark, button dimmed, not tappable. Tap areas at least 48x48; aria-labels name the stage number. No text.
  - Tapping a cleared or current station starts a round of that stage. A replay of a cleared stage records solved words (and, from B-218, gears and stickers) but clears nothing new.
  - The stage screen's back arrow (the sticker book's back glyph) goes to the theme screen. The play screen's back arrow (B-201) now goes to the theme's stage screen.
  - When every stage is cleared, all stations are lit and the last one also gets the current station's glow, so there is still one obvious start.
  - Theme cards show the theme's progress as a small row of bulbs under the picture (lit = cleared).
  - Screenshots: `stages-new-theme.png` (only stage 1 open), `stages-mid.png` (two cleared, the third current), `stages-all-cleared.png`, `theme-cards-progress.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/80

### B-218 Gears: earn them, see them; stickers for clean words
- why: gears are what the kid earns by playing and spends on boosts; stickers become the reward for a clean spelling (PROGRESSION.md "Gears", "Repetition and stickers").
- acceptance:
  - New `gears.js`, the only place localStorage `flip.gears.v1` (a whole number, 0 or more) is read or written, in try/catch. Pure helpers tested through `node`: the gears for a word result and for a finished round.
  - Each word's result records `clean`: checked correct on the first check, with no boost (B-219 adds `boosted`).
  - Earned: 1 gear for a correct word, 1 more if it is clean, 2 when the round reaches the round-end screen. Never lost: gears earned in a round the kid leaves with the back button stay (unlike that round's stickers, B-201). A word's gears are added at its correct check.
  - Stickers: `stickers.js` `add` is called only for a clean word (CLAUDE.md "Product rules"). Stars are unchanged.
  - Shown: a gear counter, a brass cog drawn in code with the count in split-flap digits, on the theme screen (in the header) and on the play screen, where it sits on the console between the speaker and the dome as the face of the boost button B-219 builds (not tappable yet). On a correct word, small cogs fly from the TV to the counter and the count flips up (600ms at most; reduced motion: the count just changes).
  - Round-end shows the round's gears: the cog and "+N" in split-flap digits. Numbers only.
  - DESIGN.md: the cog counter on the play screen is a new scene object drawn in code; record it as an exception to "The layer model" (like the interim screens' CSS panels) until the Claude Design pass replaces it.
  - Screenshots: `gears-play.png`, `gears-fly.png` (mid-flight), `gears-theme.png`, `round-end-gears.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/80

### B-219 Boosts: pay gears, the robot remembers a letter
- why: help the kid chooses and pays for, so the free help can fade (PROGRESSION.md "Boosts", "Guardrails").
- acceptance:
  - The console's gear counter (B-218) becomes the boost button. It is off (dimmed, taps ignored) until every slot of the current word has been filled at least once, after a boost was used on this word (one per word), and once the word is answered.
  - Tapping it opens a small brass tray above the console, over the bench, with the boosts that apply now (PROGRESSION.md "Offered when"): Remember this one (3 gears) when a slot isn't locked, First letter (2) when the first slot isn't locked, Clean-up (2) when the word still has extra blocks (on the bench or in a slot). Each is an icon drawn in code with its cost as gear pips (one small cog per gear). Tapping outside the tray closes it; no tap goes through it to a block below.
  - Never a free check (PROGRESSION.md): what the tray offers and what glows never depends on whether a placed letter is right.
  - Remember this one: every slot that isn't locked glows; the kid taps one; the robot puts the right letter there with the second-miss hint's motion (B-206: a block already in the slot hops back, the right one flies in and locks), also when the right letter was already there (it still costs). First letter: the same for the first slot, with no slot to pick. Clean-up: the extra blocks puff away (300ms) from the bench and from any slot; the other blocks keep their spots.
  - A boost's letter is marked `boost: true` on its slot (not `hint`: feedback.js's hint fly-in and the robot's `hintGiven` key on the first `hint` slot, and the free hint must still work after a boost). It is locked, and the lever (B-215b) and the reveal keep it like the hint letter. The robot plays a new `boostGiven` moment (`hintGiven`'s steps) as it lands; CHARACTER.md's moment table gets its row.
  - The gears are taken when the boost happens. Not enough gears: nothing is spent and the tray closes; `lockedTaps` goes up by one, so the robot plays his `speakerLocked` head-shake with its "hmm no", and the gear counter flickers.
  - A boosted word's result has `boosted: true`: it still counts for its stage (B-216) and earns its correct-word gear, but no clean bonus and no sticker (B-218).
  - `boost.js` holds the pure rules (which boosts are offered, the costs, the per-word limit) tested through `node`; CLAUDE.md's architecture list names it.
  - DESIGN.md: the boost tray is a new scene object drawn in code; record it as an exception to "The layer model" until the Claude Design pass, next to B-218's counter.
  - Screenshots: `boost-off.png`, `boost-tray.png`, `boost-pick-slot.png`, `boost-placed.png`, `boost-no-gears.png`, `boost-cleanup.png` (a stage with extras, through the dev hook). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/80

### B-220 Struggle help: easier words after three hard ones
- why: a kid who keeps missing gets an easy win before they give up (PROGRESSION.md "Guardrails").
- acceptance:
  - After three words in a row in a round that were not clean (a wrong check, a boost or a reveal), the next two words not yet shown are swapped for solved words from the theme's earlier stages. Swapped-out words stay unsolved and come back in later rounds. Nothing happens on stage 1, or when no earlier word is solved. The kid isn't told.
  - A pure `swapForStruggle(...)` in round.js, tested through `node`; main.js applies it before the next word.
  - Screenshots: `struggle-swap.png` (the swapped-in word on the play screen, after three forced misses). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/90

## M4b — The robot's new voice
Decided by the human on 2026-10-19 (per word: the clean word, then its own gag line; shared lines per moment; Hebrew guesses only where funny) and 2026-10-21/22 (the voice "FLIP ROBIT -FINAL" on Eleven v4, clean words with "!"). The clips are made by `tools/voices.py` into `static/voice/` and listed in `static/voice/manifest.json` (DECISIONS 2026-10-22); since 2026-10-23 every word's `audio` in the theme data is its new clip (`words/<theme>/<word>.mp3`, DECISIONS 2026-10-23).
`static/voice/` is content: read it, never add, edit, rename or re-encode a file there or in `content/voice/`. Only some lines are voiced so far and more arrive in batches (a rerun of the script adds files and manifest entries, nothing else), so everything here works from what the manifest lists today and picks up new clips with no code change. A moment with no new clip yet keeps today's prototype clip (`static/sounds/`).
Line pools and what each moment wants: `content/voice/robot-lines.json` (`pools`, each with its `moment`) and `content/voice/word-lines.json`. The manifest's keys are the files that exist, relative to `static/voice/`; a shared line's file is `robot/<line id>.mp3` and its pool is the id without its `-NN` (`robot/correct-02.mp3` → `correct`).

### B-223 Correct word: the robot says the word, then his gag
- why: on a correct word he should say the word itself mixed with his celebration (human, 2026-10-13), and each word has its own gag line tied to its picture's joke (human, 2026-10-19).
- acceptance:
  - audio.js fetches `/static/voice/manifest.json` once at `init` (a missing or broken manifest counts as an empty one, no console error). Pure helpers, tested through `node` with stand-in manifests: the clips the manifest lists per pool, and a word's gag clips (`gags/<theme>/<word>.mp3`, and `<word>-2.mp3` when it exists).
  - On a correct check (moments `correct` and `streak`) he says the word, clean and complete, from the word's `audio`, then, when it ends, one line: on `correct` the word's gag (one of its gag clips at random), else a random line of pool `correct`; on `streak` a random line of pool `streak`, else the word's gag, else pool `correct`. With none of these clips, the prototype `correct` pool plays after the word as today's clip does. The word is never cut (CHARACTER.md "Rules"); the line after it is his voice clip like any other: one at a time, cut by the next voice clip, by a speaker tap or by leaving the word.
  - Both clips are his voice: they go through the analyser, so the scope mouth, eyes and cap move while he says the word and the gag (B-210). The current word's word and gag clips are fetched and decoded when the word starts (a new word), so they are ready at the check; a clip not ready at the check is skipped, never waited for.
  - The speaker (`speakWord`, B-215) is unchanged: it plays the word as today.
  - Mute and the first-gesture unlock work as today; muted, nothing plays.
  - Docs: CHARACTER.md's moment map ("Correct", "3 correct in a row") and its "Voice lines…" paragraph; CLAUDE.md's audio.js bullet (the manifest, the new clips, and that `static/voice/` is read-only content).
  - Tests: the helpers above; the order word → line; the fallbacks (no gag, no pool line, no clip at all); nothing over the word.
  - Screenshots: `correct-talking.png` (right after a correct check, the scope mouth showing his voice). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/90

### B-225 Apply #86 answer to B-223
- why: a gag never plays without the word (the human, issue #86 B, 2026-10-23); CHARACTER.md "Rules": the target word is always spoken, a quirk may follow it, never replace it. Today, when the word's clip is not ready at a correct check, his line plays alone, and that line can be the word's gag.
- acceptance:
  - On a correct check (moments `correct`, `streak` and the tutorial's `tutorialDone`), when the word's clip is not ready, the word's gag is skipped too: his line is a ready clip of the first of the moment's other lines that has one (`tutorial-done`, `streak`, `correct`), else the prototype `correct` clip, as today. A gag never plays without the word (CHARACTER.md "Rules").
  - With the word's clip ready, nothing changes: the word, then the line as B-223 and B-224 built it.
  - The rule is in audio.js's pure part (`sayPlan` or `pickLine`), tested through `node` with stand-in manifests: a correct check with the word not ready never picks a gag (`correct`, `streak`, `tutorialDone`); with the word ready, the gag as today.
  - Screenshots: `correct-no-word.png` (a correct check with the word's clip held back, the scope mouth showing his shared line). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/102

### B-224 His shared lines on the moments, the Hebrew guess, the letter names
- why: the robot's personality lives in his lines (CHARACTER.md, `claude/flip-robot-lines.md`); the prototype clips don't fit him (human, 2026-10-10).
- acceptance:
  - character.js's moment table names, per moment, the pool of his new lines it plays (CHARACTER.md's moment map gets the column), and audio.js plays a random clip of that pool that the manifest lists; with no clip in the pool, the moment's prototype sound as today (or nothing, where it has none). Starting map, recorded in DECISIONS: `roundStart` → `start`; `picture` → the word's Hebrew guess (`hebrew/<theme>/<word>.mp3`) when it exists, else `picture-<variant>` (surprise, giggle, shock); `filledEarly` and `domeNudge` → `press`; `kidIdle` → `idle`; the peeks → `peek`; `wake` → `wake`; `wrong` → `wrong`, else `mumble`; `wrongPeek` → `mumble`; `hintGiven` → `hint`; `thirdMiss` → `reveal-open`; the round end by its stars: 3 → `end-high`, 2 → `end-mid`, 0–1 → `end-low` (the tada stays as an effect, under or before the line); `speakerLocked` (a boost the kid can't afford) → `no-gears`; `boostGiven` → `boost-slot`, `boost-first` or `boost-clean` by the boost.
  - Letter names: when his letter lands (`hintGiven`, `boostGiven` for Remember this one and First letter) he says its name (`letters/<letter>.mp3`, "Eigh!" … "Zee!") after his line, or alone when the moment has no line.
  - All rules of his voice stay: one clip at a time, never over the word, nothing while muted. A line that can't play now (the word is playing, not decoded yet) is dropped, not queued.
  - Pools not wired here (`greet`, `murmur`, `reveal-close`, `sticker`, `stage`, `gear`, `boost-slow`) get one line each in "Later / not now".
  - Pure helpers (moment → pool, pool → its clips, the picture's choice, the letter clip) tested through `node` with stand-in manifests.
  - Docs: CHARACTER.md moment map (the pool per moment); DESIGN.md "Sound" where it lists the pools.
  - Screenshots: `picture-talking.png` (a new picture, him saying his line). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/90

## M5 — Living pictures
Approved by the human on 2026-10-18 (prototype v3: "every word picture should be lively with a humorous approach, with the humour emphasised in the correct-word animation"). Reference: `design/reference/tv-motion.html` (serve the repo root and open `/design/reference/tv-motion.html`), layers 2 "Life" and 3 "Win"; its layer 1 is B-214. The data is read-only. A word entry's optional `motion` object has `subject` and `plate` (image paths: the cutout and the background with the subject painted out), `idle` (`sway`, `bob`, `hop`, `rumble`, `wobble`, `float`, `breathe` or `spin`), `pivot` (`top`, `bottom` or `center`) and `win` (`cheer`, `drive`, `bungee`, `hop-spin`, `wobble-flop`, `splash`, `pop` or `zoom`); later it may also carry `face` or `win_image` (see "Later").
Build order: life → win.

### B-221 Picture life on the TV
- why: every word picture should feel alive and a little funny, not a still.
- acceptance:
  - A word whose data entry has `motion` shows, once the tune-in locks, as two layers: `motion.plate` (the background) with `motion.subject` (the cutout) over it, framed exactly like `image` is today (they line up pixel for pixel with the full picture). The tune-in still draws from `image`. A word without `motion` (`duck` today) shows its still picture as before.
  - The subject loops its `idle` move around its `pivot` (`top` about 50% 12%, `bottom` about 50% 88%, `center` 50% 50%; the prototype's bat uses 51% 14% and its taxi 50% 88%). `sway` and `rumble` are the prototype's `IDLE` keyframes and timings. The others are new, in the same small scale (the subject moves at most about 2% of the picture or 3°, loops of 1–3.5s): `bob` (a gentle up and down), `hop` (small hops with a squash on landing and a pause between), `wobble` (a rock side to side from its base), `float` (a slow drift up and down with a slight tilt), `breathe` (a slow scale to about 1.02 from the pivot), `spin` (a slow turn back and forth, about ±10°, never a full turn). One table in code.
  - The plate's glow breathes (brightness 1 → 1.07, 4.2s each way) and about 6 dim specks drift up (the prototype's motes).
  - Never in the way: the layers take no taps; the TV's quiet bar and flicker and the wrong-check static still show over them; the robot's "Picture shown" timing is unchanged.
  - Performance: transforms and opacity, plus the plate's brightness for the glow; no per-frame script; all of it stops on a new word, on leaving the play screen and while the page is hidden. Smooth on a mid-range Android phone.
  - `prefers-reduced-motion`: the two layers show still; no idle, glow or specks.
  - A new `picture.js` (a subscriber after `renderTv`) renders the layers and runs the life; it never mutates state; its tables and pure helpers are tested through `node`; CLAUDE.md's architecture list names it. The data has no `face` or `win_image` yet; leave the peek and win frames out.
  - DESIGN.md records the life layer next to the TV lines.
  - Screenshots: `life-cat.png`, `life-bus.png`, `life-helicopter.png`, `life-duck-still.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/90

### B-222 Each word's own win on a correct answer
- why: the correct answer is where each picture's joke pays off (the human's example: the bat opens its wings), instead of the same burst on every word.
- acceptance:
  - When a word is checked correct, its subject plays its `win` move once, inside the TV's mask, then goes back to its idle. `cheer` (1.9s), `bungee` (1.4s) and `drive` (1.5s, with its exhaust puffs) are the prototype's `WIN` moves. New, in the same spirit, big and silly, 1.2–1.9s, each ending exactly where it started: `hop-spin` (a high hop with one full turn in the air, a squash on landing), `wobble-flop` (wobbles, flops over to one side, springs back up), `splash` (dips, then leaps in an arc while teal and cream drops fly), `pop` (a squash, then a big bouncy pop to about 1.25 and settle), `zoom` (shoots off the top with a blur and drops back in from above).
  - With it, the TV's warm flash and sparks (today's correct-check flash and burst) play once, not twice. The slots' pulse and the robot's Correct moment stay as they are.
  - A word without `motion`: the whole picture does the `pop` move, with the flash and sparks.
  - Reduced motion: the prototype's opacity pulse (400ms); no move, no sparks.
  - Performance: as B-221; a win move may also blur its subject for its fast part (the prototype's `drive`).
  - It lives in `picture.js` (B-221); CLAUDE.md's celebrate.js bullet says the TV's win, flash and sparks now start there. DESIGN.md "Feedback" (Correct) is updated.
  - Screenshots, each mid-move: `win-cat-cheer.png`, `win-taxi-drive.png`, `win-dog-hop-spin.png`, `win-helicopter-zoom.png`, plus `win-reduced.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/90

## M6 — A quieter robot, then the opening screen and login
Decided by the human on 2026-10-26: the prototype is ready as a game; next come a quieter robot, an opening screen (the lab "power-on", tap to start) and login (a parent's Google sign-in, progress kept on the server). Only the first is itemised here; the opening screen and login get their items once their details are settled in chat.

### B-226 A quieter robot: fewer lines, the "press it" line later and not every time
- why: the robot talks too much; the "press the button" line plays every time the kid fills the last slot, and it should come only after a few seconds, with some randomness, and not every time (human, 2026-10-26).
- acceptance:
  - All slots filled, word not checked yet (`filledEarly`): his point at the dome and the dome's blink stay as today, with no line at that moment. His `press` line comes only if the kid has neither pressed the dome nor moved a block for a random 4–7 s, and then only with chance 1/3; at most once per word. A move or a press cancels it. Nothing of this in the tutorial word (`tutorialPress` stays as it is).
  - The dome nudge after a correct word (`domeNudge`, B-212): his point keeps repeating as today, but only the first nudge of a word may say a `press` line, with chance 1/3; later nudges are silent.
  - Three tiers of moments, each moment's tier and chance in one table in character.js, as starting values recorded in DECISIONS (the human will tune them):
    - always: `correct`, `streak` (the word, then his line), `thirdMiss`, `hintGiven`, `boostGiven`, `speakerLocked`, the round end, `greet`, `keyEarned`, `themeOpen` and the tutorial moments.
    - sometimes (chance 1/2): `roundStart`, `wrong`, `wrongPeek`, `wake`, and `picture`'s `picture-<variant>` line. A word's Hebrew guess, when it has one, always plays (those exist only where funny).
    - rare: `kidIdle` (chance 1/3), his peeks' whisper (chance 1/4), the `press` lines above (1/3).
  - A quiet gap: after any line of his ends, a "sometimes" or "rare" line is dropped for 8 s (`TALK_GAP`, in the same table). The "always" moments and the word itself are never dropped by it.
  - A dropped line drops only the voice: the pose, the moves and the effect sounds (swipe, error, tada) play as today. A moment whose line is dropped plays no prototype clip in its place.
  - The chances, the 4–7 s wait and the gap are pure (no DOM), passed a random function, and tested through `node`: each tier at fixed draws, the gap, the press line cancelled by a move, at most one press line per word.
  - Docs: CHARACTER.md's moment map (a column or a note per moment: always / sometimes / rare); CLAUDE.md's character.js and audio.js bullets where they say which moments speak.
  - Screenshots: `filled-quiet.png` (all slots filled, him pointing, the scope mouth off). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/106

### B-227 Correct word: the picture's 1-second win first, then the robot speaks
- why: the win should be easy to see and fun, and not compete with the robot (human, 2026-10-27, after the "Win Length Test" prototype: 1 second chosen; the robot says the word after the win; his gag line stays as it is, after the word). Each word gets its own win story later (Word Win Review page, M5); this item sets the timing, the sound and the room to move that those stories will use.
- acceptance:
  - On a correct check the TV picture's win (picture.js, B-222) plays at once and lasts 1 s (`WIN_MS`, one constant, the human may tune it): every move of `WIN` and the reduced-motion pulse are retimed to fit it, keeping their shapes. Easing goes on each keyframe, not on the whole animation, so the beats land where the keyframes say.
  - During the win the subject may leave the TV screen: it is drawn above the TV's frame and the scene (not clipped by the screen's rounded corners), while the plate, the flash and the scanlines stay inside the screen. When the move ends the subject is back in its place inside the screen. A word with no `motion` keeps today's `pop` of the whole picture, clipped as today.
  - A shared win chime, made in code in audio.js like the TV's hiss (no file): two bright notes (about C6 then G6, triangle wave), the second starting about 0.09 s after the first, started with the win. It is an effect: it may overlap anything, the mute stops it. It plays on every correct check (`correct`, `streak`, `tutorialDone`), alongside the moment's existing effect sound.
  - The robot stays quiet during the win: on `correct`, `streak` and `tutorialDone` he looks up at the TV with happy eyes (no pump, no talk) for `WIN_MS`, then does today's pump. His voice (the word, then his gag or streak line, as today) starts when the win ends (`waitFor`), not at the check. Nothing else of his voice starts during the win.
  - The cogs still fly from the TV into the gear counter (B-218); they start when the win ends.
  - iPhone silent switch: code-made sound (Web Audio: his voice, the effects, the hiss, the chime) also plays with the phone's silent switch on. At the first gesture that unlocks sound, audio.js sets `navigator.audioSession.type = 'playback'` where the browser has it, and starts a looping silent clip made in code (a short WAV of zeros as a blob URL, in an `<audio>` element) so the page counts as playing media; the mute pauses it, unmute resumes it. Recorded in DECISIONS.
  - Pure helpers (the retimed move table, `WIN_MS`, the robot's wait for the win, the chime's notes) tested through `node`.
  - Docs: CHARACTER.md moment map (Correct, 3 in a row, Tutorial done: he watches the win, then speaks); CLAUDE.md's picture.js, audio.js and character.js bullets where they describe the win and the correct check; DESIGN.md "Sound" (the chime).
  - Screenshots: `win-out.png` (mid-win, the subject partly outside the TV screen), `win-then-word.png` (just after the win, the scope mouth showing the word). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/110

### B-228 Each animal's own win on a correct word
- why: every word picture should act out its own funny win, with its own sound (human, 2026-10-18 and 2026-10-27); the human approved all 32 Animals wins one by one on the Word Win Preview page (2026-10-27/28). The data and the drawings are in the repo; this item plays them in the game.
- needs: B-227 (the 1-second win first, the subject free to leave the screen, the chime, the robot waiting).
- content (read-only, written by Claude in chat): `static/data/wins/animals.json` (`ms` 1000; per word: `pivot`, `peak`, optional `clip`, `frame`, `parts`, `shake`, and `subject`, `fx`, `sfx`; the `story` is for people, never shown) and the part drawings in `static/images/words/animals/` (`<word>-body.webp` plus one file per part, `bat-win.webp`; the bat's plate and subject were replaced to line up with its win drawing). The reference player is `design/reference/word-wins.html` (serve the repo root and open `/design/reference/word-wins.html`): its engine (the `FX` particle kinds and their drawn `SHAPES`, the `SFX` sounds made in code, and `play()`) is the spec. The game must play each win exactly as the reference does.
- acceptance:
  - A word whose theme has a wins file and whose word has an entry plays that win on a correct check, instead of B-227's shared move: the subject's track (all keyframes, easing per keyframe, `extra` props such as `filter` and `opacity`), its `parts` (a word with parts shows `<word>-body.webp` plus each part at its pivot, all inside the moving subject, except a `fixed` part, which stays put beside it; a part's third value is its opacity, stepped), the `frame` swaps (rest/win drawing, stepped), the `shake` (the TV picture jolts), the `fx` (drawn in code like the reference: puff, dust, feathers, sparks, stars, drops, clang, swoosh, bubble, rings, ping, ink, moon, tangle) and the `sfx` (audio.js, made in code, effects: they may overlap anything, the mute stops them). The chime and the warm flash and sparks of B-227 fire at the word's `peak`, not at a fixed time.
  - `clip: true` (crab, mouse) keeps the subject inside the screen; every other win may leave it, drawn above the TV frame as B-227 set up.
  - While the life layers are not showing (not decoded or not locked yet), or for a word with no entry (duck, any other theme), B-227's win plays as today. Under reduced motion: the flash and a pulse only, no move, no particles; the sounds still play.
  - The parts' drawings load with the word's life layers (B-221) and only the current and next word's are fetched.
  - The robot's voice still waits for the win to end (B-227); the win stays 1 s (`ms`).
  - The particle kinds, the sound recipes and the data reader are pure where they can be (no DOM: e.g. the keyframe lists built from a win, the sound schedule, which drawings a word needs) and tested through `node` with the real `animals.json`: every word's tracks start at 0 and end at 1, every part named has its file, every fx kind and sfx name used exists.
  - Docs: CLAUDE.md's picture.js and audio.js bullets (the wins file, parts, the effect sounds); DESIGN.md "Motion" (per-word wins) and "Sound" (their effects).
  - Screenshots: mid-win frames for `giraffe` (neck tangled), `dolphin` (in the air, splash still in place), `crab` (half off the right edge, clipped) and `bat` (wings open); a side-by-side with the reference player at the same moment for one of them. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/110

### B-229 Fast start: the game opens and plays without waiting for its sounds
- why: on the preview the game opens very slowly and looks stuck (human, 2026-10-28). Measured on main: opening the start screen downloads about 9.4 MB in 170 requests before anything is tapped: 5.6 MB of the robot's line clips (66 files, every clip of every pool), 0.9 MB of prototype sound pools, 2.3 MB of UI images (frame.png alone 450 KB). On a phone over the Linode that crowds out what the kid needs first, and a word's own win (B-228) falls back to the shared move when its drawings are not ready at the check.
- content (added by Claude in chat): WebP copies of every UI image beside the PNG/JPG, same names (`static/images/ui/<name>.webp`), 2.3 MB -> 0.4 MB, same pixels sizes.
- acceptance:
  - The UI uses the `.webp` images (CSS, template, scripts); the old PNG/JPG files stay in the repo, unused.
  - Nothing of the robot's voice or the game sounds is fetched before the start screen is shown and idle (after `load`, in `requestIdleCallback` or a short timeout). Then, per pool his moments use, only one clip is fetched and decoded at first; a pool gets more clips over time: after one of its clips plays, one more not yet fetched (so variety builds up while playing). The prototype sound pools the same (one clip each up front). A moment whose pool has no decoded clip yet behaves as today when a clip is not ready (skipped, never waited for). The word's own clips (its clip, gags, Hebrew guess, letter names) keep loading as the word starts.
  - Priority: on a new word its picture, its life layers and its win drawings (B-228) are requested before any voice clip of that moment; the next word's picture, layers and win drawings are prefetched before more pool clips.
  - A word's own win plays when its life layers show, as today; if the check comes before its part drawings have decoded, it plays without the parts that are missing (the body or the subject still moves) rather than falling back to the shared move. Duck and words with no entry keep the shared win.
  - Measured in the PR with Chromium's network throttling (DevTools protocol `Network.emulateNetworkConditions`: 1.5 Mbps down, 300 ms latency), cold cache, phone size: bytes before the start screen is idle (target under 1 MB), time until the start screen shows (target under 3 s), and time from tapping a stage until the first word's picture locks (target under 3 s). Report main's numbers next to the branch's.
  - Pure helpers (which clips to fetch first, which next after a play) tested through `node`.
  - Docs: CLAUDE.md's audio.js bullet (what is fetched when).
  - Screenshots: the start screen and the first word, both taken under the throttled network. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/113

### B-230 Round end: one voice at a time
- why: at the end of a round two voices play at once (human, 2026-10-28). The round end's `tada` (`static/sounds/celebration/tada.mp3`, 6 s) is a clip of the prototype character's voice, not a sound effect, and it plays as an effect under the robot's end line (B-224), so two characters talk over each other.
- acceptance:
  - The round end no longer plays `tada.mp3` (the file stays in the repo, unused). Instead a short fanfare made in code in audio.js, like the chime (B-227): three bright notes rising (about C5, E5, G5, triangle, about 0.12 s apart, the last held about 0.4 s), an effect the mute stops. It plays as the round-end screen shows; the robot's end line (and the key line after it, B-224/keys) starts when the fanfare ends, never under it.
  - Check every way into the round end for a voice still sounding: the last word's line (the word and its gag, B-223) and anything due with `start(when)` stop as the round end shows, as on any word change; at the round end only one clip of his voice plays at any moment, and nothing of the prototype voice (`static/sounds/correct`, `error`, `celebration`) plays over it.
  - Pure parts (the fanfare's notes and envelope, the end line's start after it) tested through `node`; a test with a stand-in context that at the round end at most one voice source is live at any time (including a round ended right after the last word's correct check).
  - Docs: CHARACTER.md (round end), DESIGN.md "Sound", CLAUDE.md's audio.js bullet (the tada is gone, the fanfare).
  - Screenshot: the round end just after it shows. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/119

### B-231 Bulbs for the whole round, and a spare bulb for a perfect round
- why: the game should be a little harder; the kid's idea: lives for the whole round instead of per word (human and kid, 2026-10-28). Decided by the human: from stage 1; when the bulbs run out the round ends (option A); a perfect round earns a spare bulb for the next round.
- acceptance:
  - A round starts with 3 bulbs plus the player's spare bulbs; the TV's bulbs (today 3 per word) show the round's bulbs, up to 5. They no longer refill on a new word.
  - Each wrong check turns one bulb off, on any word. Per word the rest stays: the free letter after the word's second miss (B-206), the reveal after the word's third miss, the lever rule.
  - When the last bulb goes off: the word on screen is revealed as on a third miss (it counts as missed and comes back later, missed.js) and the round ends after it: the dome goes to the round end, which shows the stars for the words solved out of the round's size (score.js unchanged), records progress, missed words, gears and keys as a finished round does. Words of the round not reached are not played and not counted as missed.
  - Spare bulbs: a perfect round (every word of the round correct on the first check, with no boost: all `clean`) earns one spare bulb, kept per player (a new save module, `bulbs.js`, localStorage `flip.bulbs.v1` through players.js `keyOf`, every read and write in try/catch), at most 2. The next round starts with them and uses them up (spares used are gone; a perfect round can earn one again). The round end shows the new bulb popping in (celebrate.js, like the key), and the TV shows 4 or 5 bulbs when a round starts with spares.
  - The first word's tutorial (coach.js) costs no bulb.
  - The struggle help (B-220) and boosts are unchanged.
  - Pure parts (bulbs at round start, after a check, round over, spare earned) tested through `node`.
  - Docs: CLAUDE.md "Product rules" (Mistakes: 3 bulbs per round, not per word), its main.js/score/save-module bullets; PROGRESSION.md "Guardrails"; CHARACTER.md if a moment changes.
  - Screenshots: a round with 2 bulbs left on its third word; the round end after the bulbs ran out on word 3; a round end with the spare bulb popping in; the next round starting with 4 bulbs. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/119

## M7 — Bosses
Decided by the human on 2026-11-07: every stage ends with a boss that plays differently from the rounds. After several mocks (sentences with a gap, a raccoon who lies, a card duel) the human chose a memory game against the clock: match each picture with its word before a thief robot reaches the vent with the stolen part. The approved mock is `design/reference/boss-thief.html` (serve the repo root and open `/design/reference/boss-thief.html`; pick 1, 3 or 5). Its rules and feel are the spec; its thief drawing, its shelf and its ending are placeholders this item replaces. The machine that the part goes into comes in a later item (the stolen part is a plain brass part for now).

### B-232 The thief bot: a boss at the end of every stage
- why: kids play a few rounds and stop out of boredom; the boss is something new to reach and win at the end of each stage (human, 2026-11-02 to 11-07). The boss trains reading the stage's words (the rounds train spelling them), and its fake cards train telling a right spelling from an almost-right one.
- acceptance:
  - **When.** A stage's boss opens once the stage is cleared (PROGRESSION.md "Clearing a stage"). The next stage opens only when the stage's boss is beaten (the boss guards it); keys (keys.js) are still earned on clearing, unchanged. Saved per player in progress.js (`flip.progress.v1`, per theme: `bosses`, the stages whose boss is beaten, and `bossLosses` per stage), every read and write in try/catch. A player whose saves already have cleared stages from before this item is treated as having beaten their bosses (nobody loses an open stage).
  - **Ways in.** On the stage map a cleared stage whose boss is not beaten shows the thief's face on its station, pulsing; a tap starts the boss. A beaten boss shows the part on the station instead. The round end of a round that just cleared a stage shows a thief button (drawn in code, pulsing) that starts the boss straight away; the kid can also leave and come back. No words on screen (numbers allowed).
  - **The deck.** The stage's words: a picture card and a word card each, the theme's missed words of this stage first (missed.js), then the rest at random; plus fake word cards: a real word of the deck with a near spelling (two neighbouring letters swapped, or a look-alike letter: c/k, s/z, b/d, i/e, o/u and the like; never the same as a real word). Fakes look exactly like word cards. Per stage (one table, starting values the human will tune, recorded in DECISIONS):

    | Stage | Pairs | Fakes | Seconds to the vent | The robot reads a word card |
    | --- | --- | --- | --- | --- |
    | 1 | 5 | 0 | 75 | when flipped |
    | 2 | 5 | 0 | 70 | when flipped |
    | 3 | 6 | 2 | 85 | only on a match |
    | 4 | 6 | 2 | 80 | only on a match |
    | 5 | 6 | 3 | 75 | only on a match |
    | long | 6 | 3 | 95 | only on a match |

    A stage with fewer words than its pairs uses all it has. Cards are dealt face down in rows of 5. The robot's reading uses the word's own clip (its `audio`); a fake is never read.
  - **Play.** The kid flips two cards. A picture with its own word card is a pair: the robot says the word, a zap flies from the console's dome to the thief, he is knocked back along his path (two pairs in a row: a bigger zap, knocked back further), the pair leaves the table. Any other two cards: they turn back and the thief hops onto the table and swaps two face-down cards in plain sight, then climbs back. A fake with its own word's picture: the fake's wrong letters turn red, a bubble over it shows the right spelling with the fixed letters marked, the robot says the right word, the thief laughs and jumps a step ahead; both cards turn back and the fake stays on the table (it can be swapped like any card).
  - **The clock is the thief.** He walks his path toward the vent at the stage's speed; his position is game state, computed from time (a pure function of the boss's start, pauses, knock-backs and pushes, not a per-frame setState). Make it plain that this is a race against time: the path is a lit track with lamps from his start to the vent; the lamps behind him turn red as he passes, a knock-back turns them back off with a flash; the vent has a big alarm lamp that starts flashing past three quarters, and his ticking speeds up there. At the start he points along the track to the vent and laughs, and the track lights up once from him to the vent, so the kid sees the goal before the clock runs.
  - **The thief.** A wind-up tin robot that belongs in the lab (its colours, outlines and brass), drawn in code (inline SVG) like the key and the padlock, clearly bigger and more characterful than the mock's: one big lens eye that looks at the cards he picks, a grille mouth, an antenna lamp, a turning wind-up key, thin tiptoeing legs, a claw holding the stolen part. Poses: sneak (walking), laugh (eye squints, body shakes, key spins fast), hit (eye spins, a spring pops, a smoke puff), swap (claw grabs a card), escape (dives into the vent), burst (bolts, springs and his key fly apart). Readable at 360 px. (A clay version comes later as content.)
  - **The end: the fakes are shown and fixed.** When the last real pair is found, the fakes still on the table turn face up together, their wrong letters red. Then one by one each fixes itself: the wrong letters spin out and the right ones drop in (teal), the robot says the word, the card glows and fires a small zap at the thief (his forgeries backfire). Then the final big zap: he swells and bursts, the part drops into the console's middle window. With no fakes left, straight to the final zap.
  - **Win and lose.** Win: 1 to 3 stars by how far he was from the vent (under 45% of the path: 3, under 75%: 2, else 1), gears 1 per pair, +1 for a second pair in a row, +2 for the win (gears.js `add`), the boss marked beaten, and an end card (stars, the part, gears; play again or back to the stage map, icons only). Lose (he reaches the vent): he dives in with the part; gears earned stay, nothing else is lost; the end card offers a retry. After 2 losses on the same boss he walks 10% slower per further loss (at most 30% slower), reset when beaten.
  - **Entrance and sound.** The boss starts like the mock: lights flicker and dim red, an alarm turns, a drumroll, the robot ducks behind the console, the thief drops in, laughs, and deals the cards onto the table. All sounds made in code in audio.js (flip, drumroll, alarm, clank, cackle, tick, zap, hit, buzz, swap slide, boom, fanfare), effects the mute stops; the robot's voice in the boss is only the word clips (no new lines; boss lines come later as content). Reduced motion: no shake, no flying cards, the thief slides without bouncing, the clock still runs.
  - Pure parts with no DOM, tested through `node`: the deck (pairs, missed first, fakes never equal to a real word and never read), the fake maker and the letter diff, the stage table, the clock (position from time, knock-back, push, the slower walk after losses), pair checks (pair, fake caught, miss), stars and gears, the gate (which stages are open given `cleared` and `bosses`, old saves).
  - Docs: PROGRESSION.md (a "Bosses" section: the gate, the deck, the table, win and lose); CLAUDE.md (the new modules in the architecture list, `bosses`/`bossLosses` in progress.js's bullet, the boss screen, "Product rules"); DESIGN.md (the boss screen, the thief); CHARACTER.md (the robot during a boss: ducks at the entrance, cheers on pairs, says only the words).
  - Screenshots at 360x740: the entrance (thief pointing along the lit track), mid-boss with the thief half way (red lamps behind him), the swap on the table, a fake caught (red letters and the bubble), the ending's fakes being fixed, the win card, the lose card, the stage map with a boss station and a beaten one, the round end with the thief button. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/122

### B-234 Boss: tap a flipped word card again to call it a fake
- why: playing the boss, the human found that a kid who flips a word card first and sees it is misspelled ("brid") has to waste his second flip on it. A second tap on that first card says "this one is spelled wrong" (human, 2026-11-27, his design: no new button, so nothing on screen gives a fake away).
- acceptance:
  - **When it applies.** Only on the first of the two cards (one card up), only a word card (a real word card or a fake: they look the same), only on a stage whose boss deals fakes (`BOSS` `fakes` > 0: stages 3, 4, 5, long). The second card of a pair plays as today. A second tap on a picture card, on stages 1–2, or while a beat plays does nothing.
  - **Accidental double taps.** A second tap that comes less than `RETAP_MS` (500 ms, a starting value the human tunes, logged in DECISIONS) after the card's flip is ignored, so a fast double-tap never costs a turn.
  - **It really is a fake: caught.** The fake's wrong letters turn red, then it fixes itself (the ending's fix: wrong letters spin out, the right ones drop in teal), the robot says the right word (the word's own clip; the fake itself is never read), the card glows and fires a small zap that knocks the thief back (`KNOCK.by`, the small one), +1 gear (`BOSS_GEARS.catch`, a starting value). Then the card leaves the table (into `gone`) and the kid flips again. The thief stops during the beat, as for a pair. A caught fake is not shown again at the end (only the fakes still on the table are). It does not change the pair streak (`row`).
  - **It was spelled right: the second flip is given up.** It plays exactly like a miss (`bossMiss`): he laughs, the card turns back, he swaps two face-down cards. This keeps a free peek from paying off.
  - **Pure parts in boss.js, tested through `node`:** `canDecline(boss, id, now)` (the rules above: one card up, a word or fake card, the stage has fakes, not within `RETAP_MS` of its flip, not busy) and `declineOf(card)` (`'caught'` for a fake, `'forfeit'` for a real word card); the caught beat's numbers in `BEAT` (reuse the ending's `fix` timings where they fit). The flip's time is kept in `state.boss` (state.js names the field), never on the DOM.
  - **Wiring.** main.js `onBossCard`: a tap on the card already up goes through `canDecline`/`declineOf` to a new `bossCatch` beat or to `bossMiss`; bossview.js and bossfx.js play the caught beat (reuse the ending's fix motion and the small zap); audio.js plays its sounds (the fix's and the zap's, made in code; the mute stops them); character.js: the robot cheers as for a pair (`bossPair`), no new lines.
  - Untouched: the deck, the table's numbers, a fake flipped second with its own picture (the bubble and the push, as today), win and lose, stars, the gate.
  - Docs: PROGRESSION.md "Bosses" "Play" gets the second-tap rule; CLAUDE.md's boss bullet names `canDecline`, `declineOf`, `RETAP_MS`, `bossCatch`.
  - Screenshots at 360x740: a fake turned up first, the caught beat (red letters, then fixed and the zap), the table after it left; a real word card tapped twice (the miss and the swap). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/128

## M8 — More than one game
Decided by the human on 2026-11-26/27: even with the bosses the game feels repetitive, so a round can play one of several games, all inside Flip, on the same words, bulbs, gears, missed words, stage progress, bosses and machine parts. One game for the whole round; a round's game is random among the games the player has unlocked. Spelling games count toward clearing a stage; recognition games earn gears but don't. Bosses stay as they are, and each stage's boss still wins its machine part, whichever games the stage's rounds played.

The games and when each opens (one new game per stage; pedagogical order agreed 2026-11-27: recognize before producing, accuracy before speed, with a picture before the word alone; the first new game comes early, when kids start to stop):

| Opens with stage | Game | Skill | Counts toward clearing | Words it plays |
| --- | --- | --- | --- | --- |
| 1 | classic (today's) | spelling | yes | the round's |
| 2 | runner, gates mode: a picture shows, run through the gate with its word | recognition | no | the round's |
| 3 (2 until the runner is built, M8a) | screw puzzle: letters are bolts on overlapping plates, unscrew them in an order that spells the word | spelling | yes | the round's |
| 4 | sorting bins: word cards only (no picture), each into its theme's bin (bins are theme pictures, no English) | reading for meaning | no | solved words, across themes |
| 5 | runner, letters mode: collect the word's letters in order, dodge the wrong ones | spelling from memory, at speed | yes | the round's, solved words first |
| long | merge sorting: same-theme word cards merge into crates, crates into the full bin | reading for meaning | no | solved words, across themes |

A game whose words are the solved words only plays when the player has enough of them (otherwise that round is classic). When one stage brings both a machine part (its boss beaten) and a new game, the part comes first, then the "new game" moment. Build order is not unlock order: the screw puzzle is built first (it reuses the most), and each game joins the table when it is built.

### B-233 The game slot: a round plays a game
- why: every new game must plug in without touching the round end, progress, gears, missed words, keys, bulbs or bosses (human, 2026-11-27). Nothing changes for the kid in this item.
- acceptance:
  - **Games table.** New pure module `games.js` (no DOM, no module state): one table `GAMES` of `{ id, unlockStage, spelling, words }` (`words`: `'round'`, the round's words as today, or `'solved'`, the player's solved words across themes, with a `minWords`); only `classic` (`unlockStage` 1, `spelling: true`, `words: 'round'`) for now, later items add rows per M8's table. `unlocked(progress)`: a game is unlocked once the player has its `unlockStage` open in any theme (progress.js `stations`' `open`; across all themes, so a game's unlock happens once, not per theme). `pickGame(unlocked, last, rand = Math.random)` (human, 2026-11-27: recognition rounds must not slow the way to the next machine part): a recognition game (`spelling: false`) with chance `RECOGNITION_SHARE` (0.25), a random one of the unlocked ones, but never right after a recognition round (`last` was one: this round is a spelling game); otherwise a spelling game: `classic`, or with chance `OTHER_SHARE` (0.5) a random other unlocked spelling game, never the same non-classic game as `last` (with only one other, that round is classic). Both shares are starting values the human tunes, logged in DECISIONS. With only classic unlocked, always classic. A `'solved'` game is left out of the pick while the player has fewer than its `minWords` solved words.
  - **The round names its game.** `startRound` (also a replay from the stage map) sets `state.round.game` from `pickGame`. The last game played is saved per player (progress.js, or a small save module of its own through players.js `keyOf`, every read and write in try/catch) so the no-repeat rule holds across rounds and reloads.
  - **One shared result.** Every game ends a word through one function that writes the word's result into `round.results`, with the same fields classic writes today, and ends the round through the existing round-over path (bulbs.js `roundOver`, `onNext`'s round-end branch). The round end, missed.js, progress.js, keys.js, bulbs.js, gears.js and stickers.js read only `round.results` and `lives`, as now. A result from a game with `spelling: false` is stored with `counts: false`: progress.js `afterRound` does not add it to `solved` (so it cannot clear a stage) and it earns no sticker; its gears are earned as usual, and a miss is still recorded in missed.js (it comes back later in a spelling game).
  - **Classic behind the slot.** The play screen's game logic (onCheck, onNext, the lever, boosts, the robot's moments) is reached through `round.game`; with `classic` everything plays exactly as before.
  - Untouched: bosses, the stage map, keys, the machine part a boss wins, the tutorial word (always classic).
  - Tests through `node`: `pickGame` (only classic → classic; both shares over seeded runs; never two recognition rounds in a row; no repeat of `last`), `unlocked` by stage across themes, a `'solved'` game left out below its `minWords`, `afterRound` skipping `counts: false` results.
  - Docs: PROGRESSION.md gets a "Games" section (the table, the pick, what counts); CLAUDE.md gets `games.js` in the architecture list and the round's `game` in the product rules.
  - Screenshots at 360x740: `play-empty.png`, `play-long.png` and `round-end.png`, the same as before this item. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/125

## M8a — Screw puzzle (ROADMAP.md)
Planned by Claude on the human's hand-over of 2026-12-12 (ROADMAP.md): the first new game, opened early so kids who start to drift after stage 1 meet something new. Spelling game (counts toward clearing). Opens at stage 2 for now (`unlockStage: 2`); when the runner (gates mode, M8b) is built it takes stage 2 and the screw puzzle moves to 3, as M8's table says.

**The game.** The play scene stays: the TV with the word's picture and its tune-in, the plate, the rail with the word's slots, the console with the robot, the speaker and the dome. The bench's letter blocks are replaced by a **panel of overlapping metal plates** fastened with bolts, drawn in code (inline SVG, like the thief): brass and dark steel in the palette's tints, a soft drop shadow per plate so the stacking reads. Two kinds of bolt: **letter bolts** (a round cream bolt head with the letter in Andika Bold, lowercase, as the blocks) and **plain bolts** (a hex head, no letter). A bolt under a plate above it is **covered**: drawn under that plate, partly hidden, and not tappable. A plate **falls** (tilts and drops out of the panel, with a clang) once all its bolts are out, uncovering what was under it.
- A tap on an uncovered **plain bolt** unscrews it (it spins out with a ratchet sound) into a small cup on the console, at the lever's place (B-236). Free, never a miss.
- A tap on an uncovered **letter bolt** that is the **next letter** of the word (any bolt with that letter, when the word has it twice) unscrews it and it flies into the next empty slot on the rail, landing as a placed block.
- A tap on an uncovered letter bolt that is **not** the next letter is a **wrong check**: the bolt jiggles in place (stays in), the next slot flashes red, and it is treated exactly as a classic wrong check (bulbs.js `afterCheck` and `missKind`: a bulb off; the word's second miss brings the robot's letter: the right next bolt glows and unscrews itself into the slot, his mitten tapping it; its third miss, or no bulb left, reveals the word: the remaining letters fly into their slots).
- The word is done when its last slot fills: the TV's win and the robot's correct moment play as in classic, and the dome turns into "next" as in classic. There is no check press and no lever in this game (the lever is hidden; the dome is unlit until the word is done).
- The stage's rules carry over: `givenFirst` (stage 1 gives the first letter, stage.js `stageRules`) puts the first letter in its slot from the start (no bolt for it); `extras` become extra **letter bolts** with wrong letters (a tap on one is a wrong check, since it is never the next letter); boosts are off in this game for now (the boost button is disabled while a screw round plays).

### B-235 Screw puzzle: the rules and the panel maker (pure)
- why: the game's logic, tested on its own before any screen (ROADMAP M8a).
- acceptance:
  - New pure module `screw.js` (no DOM, no storage, no module state). `makePanel(entry, stage, rand)`: from a word and its stage's rules (`stageRules`), a panel `{ plates: [{ id, x, y, w, h, layer, bolts: [boltId] }], bolts: { [id]: { id, letter|null, x, y, plate } }, cup: [] }` in a fixed panel box (units, not px), with `layer` the stacking order (higher on top). It must always be **solvable in the word's order**, and **interesting**: at least one of the word's letters (from the 2nd on, words of 3+ letters) starts covered, and freeing it needs at least one plain bolt or an earlier letter out first. Each plate holds 1–4 bolts; 3–6 plates by word length (starting values, a table `PANEL` logged in DECISIONS). Same `rand` → same panel.
  - `covered(panel, boltId)`: a bolt is covered when a plate with a higher `layer` than its own plate overlaps its position (bolt radius counted). `free(panel)`: the bolts still in and not covered.
  - Transitions, each returning a new panel/word (never mutating): `tapBolt(current, boltId)` → `{ kind: 'plain' | 'letter' | 'wrong' | 'covered' | 'none', current }`: plain goes to the cup; letter (the next slot's letter, either of a doubled letter) leaves the panel and becomes a placed, locked block in the next slot; wrong changes nothing on the panel; covered and none change nothing. After a bolt leaves, every plate with no bolts left falls (`fallen`, in the order they fell). `hintBolt(current)`: the bolt the robot unscrews on the second miss (the next letter's, uncovering it first by taking out whatever covers it, plain bolts into the cup and plates falling, in a fixed order). `revealAll(current)`: every slot filled, the panel cleared.
  - `current` keeps the shape classic's words have where the shared code reads it (word, slots, placed, status, misses, `filledOnce`, the B-231 fields), plus `panel`, so main.js `settle`, bulbs.js, missed.js and character.js's shared moments read it unchanged.
  - Tests through `node`: every word of `static/data/*.json`, on every stage, over 50 seeds: solvable in order (a solver taps only free bolts: plain first when the next letter is covered), at least one covered letter when 3+ letters, no bolt or plate outside the box, same seed same panel; `tapBolt` per kind; doubled letters; `givenFirst`; `extras` as wrong bolts; plates falling and uncovering; `hintBolt` from a covered next letter; `revealAll`.
  - Docs: PROGRESSION.md "Games" gets the screw puzzle's rules (as above); CLAUDE.md gets `screw.js` in the architecture list.
  - No screen change: screenshots not needed beyond the checklist's `play-empty.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/130

### B-236 Screw puzzle on the play screen
- why: the kid plays it (ROADMAP M8a).
- acceptance:
  - `games.js` `GAMES` gets `{ id: 'screw', unlockStage: 2, spelling: true, words: 'round' }` (stage 2 until the runner's gates mode is built, then 3; DECISIONS). main.js `PLAYS.screw`: `word` from screw.js `screwWord` (its `makePanel`, seeded per word), its taps (`bolt`, `speak`, `dome` as next only); a wrong bolt goes through the same path as classic's wrong check (bulbs, misses, hint at the second miss through `hintBolt`, reveal through `revealAll`), a filled word through classic's correct path (`settle`, the TV's win, gears, sticker when clean).
  - New `screwview.js` (a subscriber, DOM cache only): draws the panel in the bench's place (same box, under the rail, above the console; nothing overlaps the robot's area beyond what the bench does), plates and bolts as inline SVG per the milestone's look; covered bolts dimmed under their plate, no tap. Tap targets ≥48px (a bolt's tap area may be larger than its head). New ids: `screw-panel`, `screw-cup` (DECISIONS).
  - New `screwfx.js` (one-shot motion on transitions, Web Animations, render cache only): a bolt unscrews (2 turns + lift, ~350 ms), a letter bolt flies to its slot and lands with the classic block's landing; a plain bolt drops into the cup; a plate tilts and falls out of view (~450 ms); a wrong bolt jiggles and the slot flashes red; the robot's hint bolt glows, then unscrews. Reduced motion: fades only.
  - audio.js: sounds made in code (ratchet while a bolt turns, a clink as it lands, a clang as a plate falls, a soft thunk for a wrong bolt; effects the mute stops, quiet next to his voice).
  - character.js: `GAME_MOMENTS.screw` reuses classic's moments where they mean the same (new picture, wrong, hint, third miss, correct, streak, kid idle, round end); a plate falling may draw his "excited" look at random (rare). No new lines.
  - The game's pick follows B-233 (only from stage 2 on, half of the spelling rounds); the tutorial word stays classic.
  - Tests through `node`: `GAMES` has screw at stage 2; `unlocked` with stage 2 open; `PLAYS.screw` wiring (a wrong bolt costs a bulb and counts a miss; second miss → hint; third → reveal; a filled word settles correct and clean when no miss).
  - Screenshots at 360x740: `screw-start.png` (panel with covered bolts), `screw-plate-falling.png`, `screw-half.png` (half the slots filled), `screw-wrong.png`, `screw-hint.png`, `screw-correct.png`, a long word (`screw-long.png`, 8+ letters). Checklist passes; `play-empty.png` (classic) unchanged.
- status: done: https://github.com/kadmon76/flip/pull/133

### B-237 A new game opens: the moment and the first-time demo
- why: the kids can't read instructions, and a new game should feel like a gift, not a surprise (ROADMAP M8a; M8 "the part comes first, then the new game moment").
- acceptance:
  - When a game unlocks (games.js `unlocked` grows after a boss win or a round end), the next screen the kid sees shows a short **"new game" moment** before anything else: a sealed crate drops onto the stage map (or the round end), the robot pops up excited, the crate opens with a little burst and the new game's icon (drawn in code: for screw, a bolt and a plate) rises and settles on a small shelf of game icons under the theme picture on the stage map (one icon per unlocked game; classic's is the letter block). About 2 s, a tap skips it. Where a boss win also brings its part, the part comes first (as today), then this moment. Kept per player: a game's moment plays once (a small save module, through players.js `keyOf`, try/catch; or a field in lastgame.js's store — log the choice).
  - The **first round** of a new game for a player plays a **ghost-mitten demo** on its first word, like coach.js: for screw, the mitten taps a plain bolt (it spins out), then the first letter bolt (it flies to the slot), then lets the kid go on. No bulb is lost on that first word's first wrong tap. Kept per player (once).
  - Sounds made in code for the crate (thud, creak, burst); the robot's existing excited moment, no new lines.
  - Tests through `node` for the pure parts (which games just unlocked from before/after progress; once per player).
  - Screenshots at 360x740: `newgame-crate.png`, `newgame-shelf.png`, `screw-demo.png`.
- status: done: https://github.com/kadmon76/flip/pull/134

## M8b — Runner, gates mode (ROADMAP.md)
Planned by Claude on 2026-12-13 (ROADMAP.md). M9, the music machine, comes first in the roadmap's order but waits for its carousel mock and sounds (issue #131). The runner is the recognition game of stage 2 (M8's table): a picture shows on the TV, and the kid steers the robot through the gate that carries its word. It is a recognition game (`spelling: false`): its words earn gears, bulbs and stars as in any round, but they do not count toward clearing a stage and earn no sticker (B-233). It must play without sound, because kids often play muted in public: every cue is the picture, a word, a light or motion. With it built, the runner takes stage 2 and the screw puzzle moves to stage 3, as M8's table says. A player who already has the screw puzzle keeps it.

**The game.** The play scene stays: the TV with the word's picture and its tune-in, the plate with the bulbs and the counter, the rail, and the console with the speaker and the dome. The bench becomes a **test track**: three lanes across it, from under the rail to the console, split by two thin brass guide rails with rivets. The lane floors are the bench a shade darker, with cream dashes that scroll right to left while he runs. All of it is drawn in code (inline SVG and CSS, lit from the upper left, like the thief). **The robot is the runner**: in a runner round he leaves his place behind the console and hovers on the track in its left third, his whole puppet showing (the pod body with its brass base ring, the head, the floating mittens: the same parts, poses and moments). He faces the kid, leans a little into the run, and faint cream puffs trail from his base ring. A lane change is his own vertical slide (CHARACTER.md "Presence": 180 ms, ease-out). The rail keeps its place but shows no slots while a row runs, because the count would give the word's length away; when the word is answered its slots open and the word's letters land in them, so the kid sees the word spelled.
- **A row of gates** rolls in from the right edge toward him, one gate per lane. A gate is a brass frame the lane's height, with amber-and-charcoal hazard stripes on its edges, holding a cream enamel sign (brass rim, two rivets) with one word on it in Andika Bold, lowercase, ink, as large as fits (24px down to 18px). One sign carries the picture's word. The other two carry other words of the same theme: real words, never misspelt (telling a right spelling from an almost-right one is the boss's job from stage 3).
- **Steering:** a tap on a lane (its gate included) slides him to it, and a swipe up or down moves him one lane; on a desktop the arrow keys do too. The lane he is in when the row reaches him decides.
- **Right gate:** its sign flips up out of his way and flashes teal, he zips through, and the word's letters fly from the sign into the rail's slots. The word is correct: the TV's win, the robot's Correct moment and the gears follow as in classic. Then the track runs on, empty and slower, and the dome is "next" (so his word and line after the TV's win are never cut).
- **Wrong gate:** he bumps the sign (a clang), it flashes red and he wobbles with dot eyes. This is a wrong check exactly as in classic (bulbs.js `afterCheck` and `missKind`): one bulb off and one of the word's own misses. Then the sign flips up, the row slides past him, and a new row of the same three words comes with the lanes shuffled. On the word's second miss the right sign glows amber on every row from then on (he remembers it), and he points at it. On its third miss, or when the round's last bulb goes off, he slides himself into the right lane (the row still at him; the kid's taps are ignored) and passes it: the letters fly into the slots and the word is revealed (missed).
- **Nobody steering:** a row that reaches him at a wrong gate with no tap on the track since it appeared counts as no answer. He bumps softly, no bulb goes off and no miss counts, and the next row waits, still, at the right edge until the kid taps a lane, so a kid who looks away does not lose the round to the clock. At the right gate with no tap, the word is correct (the kid may have read it and stayed).
- Like the screw puzzle, the runner has no lever (it is hidden), no check press (the dome stays unlit until the word is answered) and no boosts (the boost button is disabled). The speaker plays the word on every stage, as ever. The tutorial word stays classic.

### B-238 Runner: the rows, the gates and the clock (pure)
- why: the game's logic, tested on its own before any screen (ROADMAP M8b), as the screw puzzle's was (B-235).
- acceptance:
  - New pure module `runner.js` (no DOM, no storage, no module state). `RUN`, one table of starting values logged in DECISIONS: `lanes` 3; `approachMs` 5000 (a row's trip from the track's right edge to him) plus `perLetterMs` 250 for each letter of the row's longest word over 4, so a `cat` row takes 5 s and a `helicopter` row 6.5 s (`rowMs(row)`); `leadMs` 600 (from the picture's lock to the word's first row); `gapMs` 900 (from a row passing him to the next one rolling in); `slideMs` 180; `runnerX` 0.22 (his centre, as a share of the track's width).
  - `gateWords(entry, data, stage, rand)`: the row's three words, one per lane: the entry's word and two others from the theme's data, never the word itself and never two with the same spelling. One shares the word's first letter when the theme has such a word; the other is the nearest in length (the same length, then ±1, then any). Both come first from the words of the round's stage and earlier stages (or words with no stage), a later stage's words only when those run out; ties at random. The lanes are random; `right` is the lane of the word.
  - `runnerWord(entry, data, stage, newId, rand, lane = 1)`: the word as `state.current`, with every field of round.js `makeWord`'s the shared code reads (word, image, audio, break, slots, placed, status, `misses`, `filledOnce`, boosts, the B-231 fields; null, false or 0 where this game has none, as screw.js `screwWord`), plus `lane` (his lane, 0 top to 2 bottom; he keeps it from word to word, main.js passes it in), `row` (`{ words, right, seq, startAt, heldMs, waiting }`), `hint` (true from the word's second miss) and `steered` (a tap on the track since the row appeared). The slots stay empty until the word is answered; then its letters fill them, locked.
  - The clock, from time and never from a per-frame setState (as boss.js `thiefAt`): `rowAt(row, now)` (0 at the right edge, 1 at him), `passAt(row)` (when it reaches him), `holdRow(row, now)` and `resumeRow(row, now)` (a hidden page holds the row, as the boss's `onBossAway`); a `waiting` row stays at 0 until a tap starts it.
  - Transitions, each returning a new word and never changing the one given: `steer(current, lane, now)` (a lane in range; it also starts a waiting row, `startAt` now, and sets `steered`; nothing once the word is answered); `pass(current)` → `{ kind: 'right' | 'wrong' | 'idle' | 'none', current }` (`right`, his lane is `right`: the slots filled with the word's letters, locked, the status left to main.js, as screw.js leaves 'correct' to `settle`; `wrong`, another lane and `steered`: status 'wrong'; `idle`, another lane and not `steered`: nothing counted; `none`: the word answered, or no row); `nextRow(current, now, rand, { wait })` (the same three words, the lanes shuffled again, a new `seq`, status 'playing', `steered` false; `wait` makes it a waiting row, after an idle pass); `hintGate(current)` (`hint` set); `revealRun(current)` (his lane the row's right one, the slots filled, status 'revealed'; `steer` does nothing after).
  - Tests through `node` (`RunnerTests`): every word of `static/data/*.json`, on every stage, over 50 seeds (three different real words of the theme with the word among them, one sharing its first letter whenever the theme has one, the stage-or-earlier rule, the same seed the same row); `rowMs`; `rowAt` and `passAt` with a hold and a resume, and a waiting row; `steer` (range, a waiting row started, nothing after the answer); `pass` per kind; `nextRow` (the same words shuffled, a waiting row); `hintGate`; `revealRun`; the word's shape against `makeWord`'s; no transition changes the word it is given; purity; nothing imports it yet.
  - Docs: PROGRESSION.md "Games" gets "**The runner, gates mode**" (the rules as in M8b above, with `RUN`); CLAUDE.md gets `runner.js` in the architecture list.
  - No screen change: screenshots not needed beyond the checklist's `play-empty.png`, unchanged.
- status: done: https://github.com/kadmon76/flip/pull/135

### B-239 Runner on the play screen
- why: the kid plays it, and with it the runner takes stage 2 and the screw puzzle moves to stage 3 (ROADMAP M8b, M8's table).
- acceptance:
  - **The table.** games.js `GAMES` gets `{ id: 'runner', unlockStage: 2, spelling: false, words: 'round' }`, and screw's `unlockStage` becomes 3 (DECISIONS). A game a player was already given stays theirs: `unlocked` also counts the games whose "new game" moment the player has had (B-237's per-player record, newgame.js `moments`, passed in as a parameter after `games`: newgame.js imports games.js, so games.js must not import newgame.js, and newgame.js `newGames` is updated to pass it), so a player on stage 2 who has the screw puzzle keeps it and its shelf icon, and the runner's own moment (B-237's crate) plays the first time it unlocks. The runner's icon for the shelf and the crate, drawn in code: a small gate (a brass frame, hazard stripes, a cream sign with three ink dashes for a word; no letters).
  - **The slot.** main.js `PLAYS.runner`: `word` from runner.js `runnerWord` (seeded per word, his lane carried over from the last word); its taps `lane`, `speak` and `dome` (as next only). The row's timers come from runner.js's clock (the first row `leadMs` after the picture's lock, `tuned`; the pass at `passAt`; the next row `gapMs` after a pass), each dropping out when its word or row is gone (as the boss's `bossLater`), all held while the page is hidden. A right pass settles the word correct through `settle` (clean when the word has no miss; `counts: false` from games.js `resultOf`, so its gears but no sticker, and not solved); a wrong pass goes through the same path as classic's wrong check (bulbs, misses, the hint on the second through `hintGate`, the reveal on the third or on the last bulb through `revealRun`, in the same setState as classic's); an idle pass changes nothing and the next row waits (runner.js `nextRow` with `wait`), unless the kid tapped a lane in the `gapMs` after it (`current.steered` is true when the next row is due): then it rolls at once (`wait: !current.steered`), so a tap made while the missed row slides past is not lost.
  - **The screen.** New `runnerview.js` (a subscriber, DOM cache only; the row's place every frame from `gsap.ticker` and `rowAt`, as bossview.js's clock): the track in the bench's place, between the rail and the console's top, its three lanes splitting that height (about 66–70px each at 360x740, never under 56px), with the guide rails and the scrolling dashes; the gates per M8b's look; the rail with no slots until the word is answered; the robot lifted onto the track, his whole puppet, about 75px tall, his centre at `runnerX` of the track's width and on his lane's middle, sliding between lanes in `slideMs`, in no lane over the rail or a console control's tap area. His two layers move together, through a CSS hook keyed on the round's game on the play screen only (screens.js's `<body data-game>`, which B-236 added: written on every render, never read by a script). The lever hidden and the boost button disabled, as in a screw round. A lane is its own tap target, its full width and height; the robot and the gates take no taps of their own. New ids: `runner-track`, `runner-gates` (DECISIONS; CLAUDE.md's list of ids). Plain motion only in this item: the rows roll, he slides, a right sign flips up and turns teal, a wrong one flashes red, the hint sign glows amber; B-240 adds the feel.
  - **The robot.** character.js `GAME_MOMENTS.runner` plays classic's moments where they mean the same (round start, a new picture, a wrong check, his hint on the second miss, the reveal, correct, 3 in a row, the dome nudge), the hint's point aimed at the glowing gate. On the track his sink and the peek's duck are left out (no console edge to hide behind), and he has no kid-idle, all-slots-filled or press moments (the rows keep the pace). No new lines.
  - The pick follows B-233 (a recognition round 1 in 4, never two in a row; from stage 2 on); the tutorial word stays classic.
  - Tests through `node`: `GAMES` (the runner at 2, screw at 3); `unlocked` keeping a game the player was given; `PLAYS.runner` and `GAME_MOMENTS.runner` wired; with a fake clock: the first row `leadMs` after the lock; a right pass settles correct with `counts: false` and the word's gears, no sticker; a wrong pass costs a bulb and a miss and brings a new row of the same words; second miss → the hint; third → the reveal; the last bulb → the reveal and the round's end; an idle pass costs nothing and the next row waits for a tap, or rolls at once after a tap in the gap; a hidden page holds the row.
  - Docs: PROGRESSION.md "Games" (the runner built, the screw puzzle at stage 3, a game a player was given stays theirs); DESIGN.md an exception line for the track, the gates and the runner's icon drawn in code, and in "Words on screen" the gates' other words (the theme's own words, as the boss's cards); CHARACTER.md "Presence on the play screen": in a runner round he runs on the track (his moments as above); CLAUDE.md the runnerview.js bullet, the game hook in screens.js's bullet, the new ids.
  - Screenshots at 360x740: `runner-start.png` (the first row rolling in, him in the middle lane), `runner-steer.png` (after a tap on the top lane), `runner-right.png` (the word answered: its letters in the slots, the dome next), `runner-wrong.png` (a wrong sign red, a bulb off), `runner-hint.png` (the right sign glowing amber), `runner-reveal.png`, `runner-long.png` (a long-stage row, 7–10 letter words on the signs). Checklist passes; `play-empty.png` (classic) and `screw-start.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/136

### B-240 Runner: the feel
- why: the runner must feel like running, and every outcome must read at a glance with the sound off too (ROADMAP M8b: "must play without sound").
- acceptance:
  - New `runnerfx.js` (one-shot motion on transitions, Web Animations, render cache only): as a runner round starts he rises from behind the console onto the track (300 ms, ease-out); a lane change leans him 8° toward it and back within `slideMs`, his eyes and a small head turn leading; the cream puffs from his base ring and the dashes faster while a row runs, slower once the word is answered; a right pass: the sign flips up (rotateX, 200 ms) with a teal flash and a ring of 8 cream and teal sparks, he zips through (a quick 12px push forward and back), and the word's letters fly from the sign into the slots one after another (the reveal's fly-in, 120 ms stagger) as the slots open, then the slots pulse; a wrong pass: he bumps the sign and bounces back 14px (180 ms), the sign shakes ±4px and flashes `--error`, then flips up and the row slides on; an idle pass: a soft bump, no red; the hint: the right sign's amber glow pulses (the dome's 1.2 s); the reveal: after the bump he slides himself into the right lane, a 300 ms pause, then he passes as on a right pass, in amber rather than teal. Reduced motion: no lean, no bounce, no sparks; flips and flies become fades; the rows still roll (they are the clock), and he changes lanes without sliding.
  - audio.js: sounds made in code, effects the mute stops, quiet next to his voice (B-232's recipes where they fit): a short whoosh on a lane change, a bright click as a right sign flips up, a hollow clang and a low buzz on a wrong bump, a dull thud on an idle bump, a rising whirr as the reveal steers him. The win's chime comes with the TV's win, as ever.
  - character.js: two runner moments, poses only, no lines (`GAME_MOMENTS.runner`): `runnerBump` (a wrong or idle bump: dot eyes, worried, a wobble; on a wrong one his Wrong check look after it) and `runnerLane` (eyes and head toward the new lane). His Correct moment unchanged (he watches the TV's win, then pumps).
  - Without sound, every outcome still shows: a right pass by the teal flip and the letters landing, a wrong one by the red sign, the bump and the bulb, the hint by the amber glow, the reveal by his own steering. Nothing in runner.js, runnerview.js or runnerfx.js reads the mute.
  - Tests through `node`: the motion's numbers in one table (`RUNFX`); runnerfx.js plays each one-shot once per transition, not on a re-render (a stand-in DOM); the sounds' schedule per kind of pass; the runner moments.
  - Docs: DESIGN.md gets a "Runner" section (the track's look and motion, the passes, reduced motion, the sounds); CHARACTER.md the runner moments; CLAUDE.md the feedback.js bullet gains runnerfx.js as one more place one-shot motion starts, and runnerfx.js gets a bullet.
  - Screenshots at 360x740 (frames during the motion): `runner-lean.png` (mid-slide), `runner-pass.png` (the sign flipping up, the letters flying to the rail), `runner-bump.png` (the red sign, his dot eyes), `runner-muted.png` (a right pass with the mute on), `runner-reduced.png` (reduced motion). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/137

### B-241 The runner's first time
- why: the kids can't read instructions, so the first runner round must show what to do without words, as the screw puzzle's does (B-237).
- acceptance:
  - **The demo.** A player's first runner round plays a ghost-mitten demo on its first word (coach.js's mitten, as B-237's screw demo; once per player, through B-237's per-player record): the first row rolls in and stops at the right edge (a waiting row), and the mitten taps the right gate's lane, on a loop, until the kid taps a lane; then the row runs. The robot points at the right gate meanwhile (his tutorial point). No bulb goes off on that word's first wrong pass (as on the tutorial word, bulbs.js `afterCheck`). Under reduced motion the mitten stays still on the lane, fading in and out.
  - **The new-game moment.** The runner's is B-237's crate with the runner's icon (B-239); this item only checks that it plays once, after a boss's part when both come together.
  - Pure parts and tests through `node`: the demo's step (`runnerCoach(state)`: 'tap' while the demo word's first row waits, else null; the lane it points at); coach.js `renderCoach` and main.js `onDemoTap` pick the demo's step and its tap by `state.round.game` (B-237 wired them to the screw puzzle's `screwCoach` and `tap('bolt', ...)` only); once per player; the free first miss.
  - Docs: DESIGN.md "Tutorial" gets the runner's demo line; CHARACTER.md the demo's point.
  - Screenshots at 360x740: `runner-crate.png` (the crate opening with the gate icon), `runner-shelf.png` (the shelf with classic, screw and runner), `runner-demo.png` (the row waiting, the mitten on the right lane). Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/138

## M10 — Polish pass (ROADMAP.md)
Planned by Claude on 2026-12-15 (ROADMAP.md). M9, the music machine, comes first in the roadmap's order but still waits for its carousel mock and sounds (issue #131); M8a and M8b are built. This milestone is the roadmap's third goal, "feel": the polish a real game has. Screens change like a machine's, clearing a stage feels like a win, the menus have music, the sounds belong to the lab, and the robot is with the kid on every screen of a round, not only on the play screen. No rule of play, no save and no number of the game changes. Everything is drawn or made in code: the music and the sounds with Web Audio in audio.js, the robot from his puppet parts as on the start screen and in the crate. No new file, no new dependency, no content.

**The calls.**
- **Screen changes** fade through the lab's dark: the new screen shows at once under a `--bench-deep` veil that fades away in 200 ms, over the screens and under the header and the frame (the machine's body, which stay). It is not a true cross-fade of two screens: each screen's look is keyed on `body[data-screen]` and the backdrops differ, so the old screen cannot stay on screen looking like itself while the new one comes.
- **The robot on the menu screens** (the theme screen, the stage map, the round end): his whole puppet, about 84px tall, hovering and alive (floating, breathing, blinking), talking with his voice as on the play screen. He stands beside the sticker book button, beside the station the kid plays next (pointing at it), and left of the stars. Not on the sticker book or the boss screen; the start screen keeps its still, waving robot.
- **A stage cleared**: after the stars, the stage's bulb flares big with sparks and a rising sound. He cheers and says a `stage` line (his voice has 3, unused so far) in place of his end line. Then what comes next is announced: the thief pops up behind the score panel, holding the part, and laughs. When beating him will open a stage that brings a new game, a small sealed crate sits on the next stage's bulb.
- **Music**: "the lab radio", a lounge loop made in code: 92 bpm in F, vibraphone chords, a walking plucked bass, soft brushes and, on its second half, a theremin's tune; 8 bars, about 21 s, looping on the bar. It plays at its level on the menu screens, at a third of it under play, and is off on the boss screen (the thief's ticking clock is the music there). It ducks under the robot's voice and the word. It has its own toggle, a cream note glyph left of the mute switch on the menu screens; the mute still silences everything. The prototype's music files in `static/sounds/background/` stay unused: its two 4-minute tracks (3.8 and 5.7 MB) would break B-229's start budget, and its 9 s loop repeats too soon.
- **Sounds**: the block's swipe becomes the clack of a clay block landing in its brass slot; a bulb going off gets a short electric fizzle; a boost the kid can't afford gets a dud latch click; each cog landing in the gear counter gets a brass clink. The prototype character's voice clips (`static/sounds/correct/`, `error/`) are no longer played in place of the robot's own lines, which now cover every moment that used them. The files stay in the repo, unused, like `tada.mp3`.

### B-242 Screens fade through the dark instead of switching
- why: screens switch at once today (`display`), which feels like a web page, not a machine (ROADMAP M10; "Later / not now": "Screen change crossfade 200ms ... has no backlog item").
- acceptance:
  - **The fade.** On every change of `state.screen`, and as the page first shows the start screen, a veil of `--bench-deep` jumps to opaque and fades away in `FADE.ms` (200 ms, ease-out). The veil sits over the screens and under the header, the boost layer, a new game's crate (`#newgame`) and the frame. The new screen is shown at once under it (`display`, as today), so every render still measures a shown screen. The header and the frame stay; they are the machine's body. There is no fade between the play screen and the boss (they share a container, and the boss's entrance has its own lights), and none on a re-render of the same screen.
  - **No input blocked.** The veil takes no taps, and the new screen takes taps at once (DESIGN "Never block input for more than 300ms").
  - **Reduced motion.** The same fade plays (it is an opacity fade, DESIGN "Feedback").
  - **Nothing missed under it.** One-shots that start with the new screen (the round end's stars, a new game's crate, the TV's tune-in, the boss's entrance) start as today, with no delay added. Their first 200 ms are dimmed under the veil, never hidden.
  - **The pure part**, in screens.js with no DOM: `FADE` (`{ ms, ease }`, starting values in DECISIONS) and `fades(prev, now)`: true for a screen change that fades, false for the same screen and between 'play' and 'boss'. screens.js keeps the screen it last showed as a render cache; the veil is a DOM cache. New id `screen-veil` (DECISIONS).
  - **Tests through `node`**: `fades` for every pair of screens; `FADE`; `renderScreens` with a stand-in DOM fades once per change and never on a re-render.
  - **Docs**: DESIGN.md "Motion" (the screen fade); CLAUDE.md, the screens.js bullet (the veil, its render cache) and the ids list.
  - **Screenshots** at 360x740:
    - `fade-mid.png`: 80 ms after a tap on a stage station, the play screen half up under the veil.
    - `fade-end.png`: the same screen, settled.
    - `fade-round-end.png`: 80 ms into the round end, the first star popping under the veil.
    - The page's scrollWidth/scrollHeight, read on every animation frame during a fade, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/140

### B-243 The robot on the theme screen, the stage map and the round end
- why: the robot is the reason the kid keeps playing (CLAUDE.md "What this is"), but he is drawn only on the play screen, so his greeting, his round-end lines and his key line come from nowhere (ROADMAP M10; "Later / not now": the visual mascot, and the round end's moment not shown since B-115).
- acceptance:
  - **Him, whole.** On the theme screen, the stage map and the round end he is drawn from his puppet parts: body, head, the visor's eyes and scope mouth as on the play screen, eyebrows, mittens. He is built as the start screen and the crate build him, not from the old still poses. He is whole and hovering, about 84px from his cap to his base ring at 360 wide, with DESIGN's contact shadow, and he takes no taps. One puppet in a host the screens share, or one per screen: the implementer's choice, in DECISIONS.
  - **Where he stands.**
    - Theme screen: bottom left, beside the sticker book button, looking up at the cards.
    - Stage map: beside the station the kid plays next (progress.js `stations`' `start`), in the empty half of its row, turned toward it and pointing at it (his tutorial point). When that station's boss waits, he points at the thief's face on it. When the start station changes, he is beside the new one on the next render.
    - Round end: left of the stars, his base about level with the stage bulbs. The stars and the spare bulb move right to make room, and may shrink to 48px.
    - He is never over a tap target, a card, a station, a star, a bulb, a word row, the key or the boss button. At 360x740 and at 360x640 nothing is clipped and the page scrolls no more than today.
    - He is hidden while a new game's crate plays (`state.crate`): the crate's robot is him.
  - **Alive.** As on the play screen (CHARACTER.md "Poses"), from character.js's numbers (`AMBIENT`, `TIMING`): he floats, breathes, his hands drift, he blinks (sometimes twice) and his eyes wander. Web Animations only, on elements GSAP never touches (CLAUDE.md).
  - **Talking.** While his voice plays (his greeting, his round-end line, his key line, his theme-open line), his scope mouth draws it and his eyes pulse (character.js `scopeLine`, `talkLights`); main.js hands the voice's wave to him as it does to the play screen's puppet.
  - **Reduced motion.** No float, bob or drift: blinks and pose swaps only.
  - **His moments there.** character.js decides them; the new module only places and plays them, as crate.js plays `CRATE_POSE`.
    - `greet` (his wave), as the theme screen comes from the start screen.
    - `themeOpen` (the gasp), when a key opens a theme.
    - `roundEndGood` (claps) or `roundEnd` (rest), as the round end shows; then `keyEarned` (a point at the key, as it pops in).
    - A new moment, `stagesShown`, as the stage map shows: happy eyes, a small pop, pointing at the start station; no line.
    - Each step is one still pose (its eyes, brows and hands, as `stillLook` reads them), swapped in with his pop (CHARACTER.md "Presence": about 20px, 180 ms, ease-out).
    - His lines are unchanged: no new line, and no line comes more often (B-226's tiers).
  - **The pure part.** His places as numbers per screen (`MENU_SPOTS` or the like) and the pose per moment, with no DOM, tested through `node`.
  - **The subscriber**, tested with a stand-in DOM: one puppet per screen render; a moment played once per transition, never on a re-render; hidden during a crate.
  - **Docs**:
    - CHARACTER.md: "Presence" (on the menu screens); in the moment map, "not drawn there yet" goes from the Greet, Key earned, Theme opened and Round end rows, and a Stage map row is added.
    - DESIGN.md "Other screens (interim)": where he stands.
    - CLAUDE.md: a bullet for the new module; character.js's bullet gains the menu moments.
  - **Screenshots** at 360x740:
    - `menu-theme.png`.
    - `menu-stages.png`: beside station 2, pointing at it.
    - `menu-stages-boss.png`: beside a station whose boss waits.
    - `menu-round-end.png`: 3 stars, clapping.
    - `menu-round-end-key.png`: pointing at the key.
    - `menu-talking.png`: his scope mouth lit during his greeting.
    - At 360x640: `menu-stages-640.png` and `menu-round-end-640.png`.
    - Checklist passes; `play-empty.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/141

### B-244 A stage cleared: the bulb, his cheer, what comes next
- why: clearing a stage is the kid's biggest win in a round, and today it is a small bulb pop among the round end's pops (ROADMAP M10: "a real stage-cleared moment (the robot on the round end, the stage bulb, the part or the new game announced)").
- needs: B-243 (the robot on the round end).
- acceptance:
  - **The bulb.** On the round end of a round that cleared its stage (`round.justCleared`), after the stars and the spare bulb, the cleared stage's bulb flares in place of today's `bulbPop`. It swells to 2.2x as its light comes on; an amber glow ring spreads from it over 360 ms and 10 amber and cream sparks burst from it; then it settles into its place in the row. About 700 ms in all (starting values, DECISIONS). The key's pop (`keyPop`) comes after it, as today.
  - **Reduced motion.** The bulb's light comes on with a fade; no swell, ring or sparks.
  - **His cheer.** A new moment, `stageCleared` (character.js), replaces his round-end moment on such a round, whatever the stars. As the bulb flares he pumps both fists with a double pop and cap sparks (the `streak` look), happy eyes, then claps.
    - His line: a clip of pool `stage` (3 clips, unused so far; tier always), in place of his end line, after the fanfare as ever.
    - When the round brought a key, his key line comes after it.
  - **What comes next: the thief.** After the key's pop, the thief (thief.js `thiefSvg`, laughing, holding the part) pops up from behind the score panel's top edge at its right, cackles (audio.js's boss `cackle`, made in code) and ducks back, about 900 ms. He never covers the key or a button. The boss button (`#boss-btn`) pulses, as today.
  - **What comes next: a new game.** When beating the thief will open a stage that brings a new game, a small sealed crate (drawn in code like crate.js's crate, about 26px, still) sits on the next stage's dark bulb on the round end. The same crate sits on the stage map's next station (not open) for as long as that stays true.
    - Which game: the games that games.js `unlocked` would add once the stage's boss is beaten (progress.js `afterBoss`), minus the new-game moments the player has had (newgame.js).
    - The theme's last stage has no next bulb, so no crate.
  - **Sound.** As the bulb flares, a rising "power-up" made in code (audio.js: a triangle sweep up an octave over 300 ms into a bright ding), an effect the mute stops, through `SFX_GAIN`; and the cackle as the thief laughs.
  - **Pure parts, tested through `node`**:
    - The moment's order and times: one table, `STAGE_CLEAR` (after the stars and the spare: the flare, the key, the thief).
    - The next game, `nextGame(progress, themes, theme, stage, record)` or the like: none on a replay of a cleared stage, none on the last stage, none when the player already has the game.
    - `stageCleared` chosen over `roundEndGood`/`roundEnd` when `justCleared`, and its line pool.
    - The sound's schedule.
  - **Docs**: DESIGN.md "Other screens (interim)" (the stage-cleared moment); CHARACTER.md (a Stage cleared row; `stage` leaves the "Pools not wired yet" list); CLAUDE.md, the celebrate.js and audio.js bullets.
  - **Screenshots** at 360x740, taken during the motion (DECISIONS gives the times):
    - `stage-flare.png`: the bulb at its biggest, the sparks out.
    - `stage-cheer.png`: his two fists up.
    - `stage-thief.png`: the thief up behind the panel, with the part.
    - `stage-crate.png`: the sealed crate on the next bulb (a player on animals stage 1 with only classic).
    - `stage-map-crate.png`: the stage map's next station with the crate.
    - `stage-reduced.png`.
    - The page's scroll size, read on every frame during the moment, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/143

### B-245 Music on the menus, made in code, with its own toggle
- why: the menus are silent between the robot's lines, and a real game has music (ROADMAP M10: "A background music loop for the menus, its own toggle, quiet under play"; "Later / not now": a background music loop with its own toggle).
- acceptance:
  - **The loop.** audio.js makes it in code (Web Audio; no file, no dependency): "the lab radio", a lounge loop of 8 bars at 92 bpm in F major, about 20.9 s.
    - Chords, one per bar: | Fmaj7 | Dm7 | Gm7 | C7 | Fmaj7 | Dm7 | Gm7 C7 | F6 |.
    - Vibraphone chords on beat 1 and the "and" of 2: a sine and its quiet 4th partial, 5 ms attack, 1.6 s decay, a 4.5 Hz tremolo.
    - A walking plucked bass on every beat: triangle, low-passed at 700 Hz, 0.35 s decay.
    - Brushes on beats 2 and 4: band-passed noise, a soft 120 ms swell.
    - On bars 5–8, a theremin's tune: a sine with a 5.5 Hz vibrato, an 80 ms attack, gliding 60 ms between its notes.
    - The score is one table, `MUSIC_SCORE`.
    - The scheduler queues notes about 0.1 s ahead (Web Audio `start(when)`), so the loop never drifts or gaps, and it loops on the bar.
    - Every source goes through one music gain and is kept in `live`, so the mute stops it.
  - **Where and how loud** (`MUSIC`, starting values in DECISIONS):
    - On the start, theme, stage map, round end and sticker book screens it plays at `menu` (0.12; his voice plays at 1 and the effects through `SFX_GAIN` 0.55).
    - On the play screen it plays at `play`, a third of `menu`.
    - On the boss screen it is off (the thief's ticking clock is the music there).
    - Between screens it fades over 600 ms.
    - Under his voice and the word (the speaker's and his) it ducks to 0.35 of its level: 120 ms down, 600 ms back.
  - **When.** It starts with the first gesture, fading in over 1.5 s, never before; it holds while the page is hidden. Nothing is fetched for it, so B-229's start budget is unchanged.
  - **Its toggle.** A new button, `#music-btn`, in the header left of the mute toggle, on every screen but the play screen and the boss screen (where the back arrow is).
    - Its glyph: two beamed eighth notes in cream, drawn in code like the mute's speaker glyph, about 22px, with a contact shadow, in a 48x48 tap area. Off: dimmed, with a small cream cross at its lower right.
    - `aria-pressed` and an `aria-label` only; no text on screen.
    - On by default. Remembered on the device in localStorage `flip.music`; audio.js is the only reader and writer, every read and write in try/catch, as for `flip.muted`.
    - The mute stays the master: muted, there is no music whatever the toggle says, and unmuting brings it back if the toggle is on.
    - On the theme screen the gear counter stays centred between the logo and the toggles.
  - **Pure parts, tested through `node`** with a stand-in context:
    - `MUSIC` and `MUSIC_SCORE`.
    - The notes in a time window (`musicEvents(from, to)`): every bar's notes once, also across the loop's end; each note's frequency.
    - The level per screen, toggle and mute (`musicLevel`), and the duck.
    - The fade-in, only after the first gesture.
  - The prototype's `static/sounds/background/` files stay unused (DECISIONS).
  - **Docs**: DESIGN.md "Sound" (the music, its levels, its toggle) and "Layout", "Header" (the toggle); CLAUDE.md, the audio.js bullet (the music, `flip.music`) and the ids list (`music-btn`).
  - **Screenshots** at 360x740:
    - `music-theme.png`: the theme screen's header, the toggle on.
    - `music-off.png`: the toggle off.
    - `music-stages.png`.
    - In the PR body: the music's level read from a stand-in or an analyser on the theme screen, on the play screen and while the word plays.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/144

### B-246 Sounds that belong to the lab
- why: the block's swipe and the prototype character's voice clips are placeholders from before the lab (ROADMAP M10: "Game sounds that fit the lab in place of the prototype ones"; "Later / not now": replace the placeholder game sounds, and a clink as each cog lands).
- acceptance:
  - **The block.** A block into a slot (the swipe today, `swipe/`) plays a clack made in code: a clay block dropping into a brass slot. It is a short low-passed noise knock (about 25 ms) over a 170→110 Hz sine thump (60 ms), with a quiet brass tick (a 2.4 kHz sine, 40 ms). Its pitch varies ±4% at random, so a run of blocks never sounds the same. It plays at the swipe's moments: not for a block back to the bench, nor for the lever.
  - **A bulb going off.** As a bulb flickers and goes dark (in every game, at feedback.js's flicker; nothing when no bulb goes off), a short electric fizzle plays in time with its three flickers: a low buzz, band-passed and stuttering, about 300 ms. The runner's wrong bump drops its buzz (B-240), since the fizzle is now the bulb's sound; its clang stays.
  - **A boost the kid can't afford.** A dud latch click (two low clicks, 60 ms apart), with the gear counter's flicker.
  - **A cog landing.** Each cog that flies into the gear counter (B-218) lands with a small brass clink (two sine pings, about 1.9 and 2.9 kHz, 80 ms) as its digit flips.
  - **The prototype voice is gone.** `static/sounds/correct/`, `error/` and `swipe/` are no longer fetched or played: audio.js `FILES` and its first fetches drop them, and the files stay in the repo, unused, like `tada.mp3`. Where his voice has no ready clip for a moment, nothing of his voice plays, as with a dropped line (B-226). 'hmm no' (`locked`) goes the same way; his `no-gears` line stays.
  - **All of them** are effects made in code, through one gain (`LAB_GAIN`, a starting value in DECISIONS, under `SFX_GAIN`), and kept in `live` so the mute stops them. They play under reduced motion too, and quietly next to his voice.
  - **Pure parts, tested through `node`** with a stand-in context:
    - Each recipe's schedule, and the moments that play each.
    - Nothing of `correct/`, `error/` or `swipe/` is fetched or played, checked with a stand-in fetch over a whole round, a wrong check, a reveal and a boost the kid can't afford.
    - The bytes fetched before the start screen is idle are no more than today.
  - **Docs**: DESIGN.md "Sound" (the new effects; the prototype clips gone); CHARACTER.md, the moment map's Sound column (swipe → clack; the error, correct and hmm no clips gone); CLAUDE.md, "Project-specific rules" (the sound files line) and the audio.js bullet.
  - **Screenshots**: sound only, so none new beyond the checklist's `play-empty.png`, unchanged. The PR body lists each new sound with its moment and its schedule on a stand-in context. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/145

## M11 — Playtest fixes (2026-12-16)
Decided by the human on 2026-12-16, after he and his kid played the preview. Three changes: the boss gets tuned and its clock made simpler; the screw puzzle gets a new concept (it replaces M8a's rules); and the part a boss wins now goes into its machine. Values marked "starting value" go in DECISIONS; the human tunes them after playtests.

### B-247 Boss: fewer swaps, less time, a clock a kid reads at a glance
- why: the boss works, but in play the thief's swaps were a bit too much, the time too long, and the human (not only the kid) couldn't tell how much time was left from the lit track and its lamps (human, 2026-12-16).
- acceptance:
  - **Fewer swaps.** The thief swaps on every second miss, not on every miss (`SWAP_EVERY: 2`, a starting value). A swap still moves 2 face-down cards. A miss without a swap: he only laughs.
  - **Less time.** Every stage's "seconds to the vent" in the boss table drops by about 20% (starting values): 1: 60, 2: 56, 3: 68, 4: 64, 5: 60, long: 76. B-232's slower walk after losses stays.
  - **A simpler clock.** The track with lamps, the turning lamps and the vent's alarm lamp are removed. In their place, one thick fuse bar runs across the top of the table, full width, like a burning fuse:
    - It drains smoothly from full to empty as time passes (the thief's position, as today, is the bar's value: still a pure function of time, knock-backs and pushes).
    - Its colour shifts green → amber → red by what's left (thresholds 50% and 25%, starting values).
    - The thief rides at the bar's burning end, so he is still the clock: a knock-back refills the bar a little with a flash, a push drains it a step.
    - In the last 5 s the bar shakes slightly and ticks (audio.js, made in code; his ticking already exists).
    - No numbers, no words. At the start he points along the bar and laughs, and the bar fills once from empty to full, so the kid sees what it is before it runs.
  - **Reduced motion.** No shake; the colour and the ticking stay.
  - Tests through `node`: `SWAP_EVERY` (a swap on misses 2, 4, …), the new table, the bar's value from the clock, its colour thresholds.
  - Docs: PROGRESSION.md "Bosses" (the swap rule, the table); DESIGN.md (the boss screen's clock).
  - Screenshots at 360x740: the start (bar filling), mid-boss (amber), the last 5 s (red), a knock-back's flash, a miss with no swap. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/146

### B-248 Screw puzzle, new concept: one board, the round's words, a tray
- why: the per-word panel plays like the classic game with a different look. The human wants a real puzzle where the kid's choices matter, not one that guides his hand (human, 2026-12-16). This replaces M8a's rules (B-235, B-236); the new-game moment and demo (B-237) stay, with the demo redone for the new rules.
- acceptance:
  - **One board for the round.** A screw round plays one board that holds the letters of all the round's words. The game serves the words one at a time, in an order it picks (the kid doesn't pick). The TV shows the current word's picture with its tune-in, the rail shows its empty slots, and the speaker says it as in classic. There are no levels inside the round.
  - **The board.** Layered plates (3–5 layers, a starting value) held by bolts, as M8a draws them: letter bolts and plain bolts. A bolt under a higher plate is covered and can't be tapped. A plate falls once its bolts are all out.
  - **In order.** A tap on a free letter bolt:
    - If it is the **next** letter of the current word, it flies into the next slot.
    - Anything else goes into the **tray**: a letter later in this word, a letter of a later word, or a spare. It takes the first free tray slot.
    - A plain bolt goes to the cup, free, as in M8a.
  - **The tray snaps.** After every move, and when a new word starts, if the tray holds the current word's next letter, that letter flies from the tray into its slot and its tray slot is freed. Repeat until nothing more snaps (chains happen).
  - **The tray is the bulbs.** The tray has as many slots as the round's bulbs (B-231: 3, or 4 with the spare). The tray slots are drawn as the round's bulbs, on the plate where the bulbs sit: a letter in a slot turns that bulb off, and a slot freed turns it back on. In this game a wrong tap costs no bulb any other way.
  - **Fail.** A letter needs a tray slot and the tray is full (and nothing can snap): the round is over, through the existing round-over path (as when the bulbs run out). The words not finished are missed (missed.js).
  - **No help.** No hints, no robot letter on a second miss, no reveal, and nothing highlights the right bolt. Boosts stay off in this game. The robot reacts (a letter to the tray: his "hmm" look at random; a snap from the tray: a small cheer; a plate falling: rarely his excited look) but never points at a bolt.
  - **A word's result.** A word is done when its slots are full: the TV's win and the robot's correct moment, as in classic, then the next word. It is clean (a sticker) if no letter went into the tray while it was the current word. A word finished counts toward clearing the stage (spelling game, as today).
  - **More than one way to win.** `makeBoard(words, stage, rand)` in screw.js builds a board, then a solver (DFS over taps, the state memoised as the bolts out, the word and slot, and the tray) checks that it can be won with the round's tray size. Keep only boards with **2 or more ways to win**, where a "way" is a different order in which the plates fall in a winning run (count up to 10). Cap the tries (starting value 200); if none passes, drop a layer and try again. Log the number of ways in debug output so the human can tune the difficulty.
  - **The letters on the board.** Every letter all the round's words need, plus 0–2 spare copies of common letters (`spareLetters`, a starting value). For now no letter that is in none of the words: with a tray the size of the bulbs, that would be too hard.
  - **Letters must be easy to see.**
    - Bolt heads are light cream with the letter big and dark (Andika Bold, lowercase or uppercase by the setting).
    - Plates are see-through tinted acrylic: a covered bolt's letter can be read through its plate, dimmed, and can't be tapped.
    - No plate edge may cross a letter. Overlaps are kept as small as the puzzle allows.
    - Tap targets ≥48px. At most about 12 free bolts at a time (starting value), so the board isn't a crowd. If a round's 5 words don't fit on the bench at that size, the round uses 4 words (DECISIONS).
  - **Motion and sound.** As M8a: a bolt unscrews, a letter flies to its slot or to the tray, a plain bolt drops into the cup, a plate falls with a clang. New: a letter landing in the tray clinks into its slot as the bulb goes off; a snap from the tray lifts the letter out with a bright click as its bulb comes back on. The tray's last free slot pulses gently when 1 is left. Reduced motion: fades only.
  - **The first time (B-237's demo, redone).** On the first word of a player's first screw round, the ghost mitten taps a plain bolt, then the word's first letter bolt (it flies to the slot), then a later letter of the word (it goes into the tray), then the next letter (it goes in, and the tray's letter snaps). The tray costs nothing during the demo.
  - Remove the old per-word panel, its wrong check, `hintBolt` and `revealAll`.
  - Tests through `node`:
    - `makeBoard`: every theme's words, on every stage, over 50 seeds. Always winnable with the tray size. At least 2 ways. No bolt or plate outside the box. A letter is never under a plate edge. The same seed makes the same board.
    - The tap rules: next letter, the tray, chain snaps, a snap when a new word starts, the tray size from the bulbs (3 and 4), fail when full, a clean word, missed words on a fail.
  - Docs: PROGRESSION.md "Games" (the new rules, in place of M8a's); CLAUDE.md (screw.js's, screwview.js's, screwfx.js's and coach.js's bullets, and "Product rules": the screw puzzle's tray is its bulbs, no hint or reveal); DESIGN.md (the board and the tray).
  - Screenshots at 360x740: `screw-start.png` (the board, see-through plates), `screw-tray.png` (2 letters in the tray, 2 bulbs off), `screw-snap.png` (a letter snapping from the tray), `screw-plate-falling.png`, `screw-last-slot.png` (one tray slot left, pulsing), `screw-fail.png`, `screw-demo.png`. Checklist passes; `play-empty.png` (classic) unchanged.
- status: done: https://github.com/kadmon76/flip/pull/148

### B-249 The part goes into its machine
- why: on the boss's win card, the part is a small brass shape nobody recognises, and nothing ties it to a machine (human, 2026-12-16: "show the machine and the part fill the machine"). The machine stays still until all its parts are in.
- acceptance:
  - **The parts.** Each stage's part is a clear, recognisable object with its own big silhouette, drawn in code (inline SVG, lit from the upper left, the lab's brass and cream): stage 1 motor, 2 drum, 3 bellows, 4 organ pipes, 5 horn, long: a big bulb (the Parade Organ's six, for every theme until each theme's machine is designed; DECISIONS). Each is readable at 64px.
  - **The machine.** For each theme, a machine drawn in code with six sockets, one per stage. It's a simple, still placeholder until M9's machines; in DECISIONS. A socket with its part shows the part in place. An empty socket shows the part's outline, dashed and dim, so the kid sees what's missing.
  - **The moment.** On a boss win, the win card's part is replaced. After the thief bursts and the part drops (B-232's ending):
    - The machine slides up into view with its sockets.
    - The new part flies from the drop into its own socket, turns to fit, and clicks in with a clunk and a puff of dust. The socket's outline lights once.
    - The stars and the gears stay on the card, under the machine.
    - About 1.5 s; a tap skips to the end. Where a new game also opens, this comes first, then B-237's moment.
  - **Still until it's whole.** The machine doesn't move or make sound while it has empty sockets. With its last part in, it powers on: its lights come on and its parts move once (about 2 s, made in code). The playable music machine is M9's.
  - **Where else.** The stage map shows the theme's machine small under the theme picture, with its parts so far. B-244's thief pops up holding this stage's part (the new drawing).
  - Tests through `node`: the part of each stage, which sockets are filled from progress.js `bosses`, and "whole" only with all six.
  - Docs: DESIGN.md (the parts, the machine, the moment); PROGRESSION.md "Bosses" (the part goes into its machine).
  - Screenshots at 360x740: `machine-1.png` (the first part clicking in), `machine-3.png` (three in, three outlines), `machine-whole.png` (powered on), `stage-map-machine.png`, `machine-reduced.png`. Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/149

## M11 — Coming back tomorrow (ROADMAP.md)
Planned by Claude on 2026-12-19 (ROADMAP.md). This is ROADMAP's M11. The block above headed "M11 — Playtest fixes (2026-12-16)" is the human's batch of fixes, named before this one was written. M9, the music machine, still comes first in the roadmap's order, but it still waits for its carousel mock and sounds (issue #131). M8a, M8b and M10 are built. This milestone is the roadmap's fourth goal: give the kid reasons to come back tomorrow. It has three parts, all approved by the human on 2026-11-02 (ROADMAP.md): a box that opens once a day to a small gift, lab decorations bought with gears, and a gentle streak of days played in a row. Everything is drawn and made in code, as the crate, the key and the thief are. No content, no asset, no new dependency. No rule of play changes, and nothing is ever taken from a player: a missed day only resets the streak's count. Values marked "starting value" go in DECISIONS; the human tunes them after playtests.

**The calls.**
- **A day** is the device's local calendar day (no server, no login). A day counts as **played** when the player finishes a round (its round end, also a round its bulbs ended early) or a boss (won or lost). The **streak** is the number of days played in a row. A missed day sets it back to 0, and the next day played makes it 1; nothing else is lost. A clock set back changes nothing.
- **The day's box** sits at the right end of the theme screen's top row: a small wooden box with brass corners and a lamp on its latch.
  - The day's first finished round makes it ready: its lamp lit, a glow round it, rocking now and then. A tap opens it. It is ready after a round, not on arrival, so the streak counts play and the gift is earned by playing (PROGRESSION.md: gears are earned only by playing).
  - A ready box waits, also past midnight. There is at most one.
  - Opening it shows the streak once a day: a brass strip of 7 day lamps, lit up to today's place in the streak's week. Then the lid bursts open and the gift flies to where it goes.
- **The gifts**: gears (4 on the first day of a streak, one more each day in a row, up to 8), a spare bulb (only while the player holds fewer than 2), or a decoration they don't own (the cheapest price left). Every 7th day in a row the box is trimmed in amber and holds a decoration of the dearest price left. ROADMAP's list also names a sticker; it is left out, because a word's sticker means it was spelled clean (PROGRESSION.md "Sticker on a clean spelling", B-218), and a box can't give that.
- **Decorations** stand in the play screen's lab in four spots: on the TV cabinet's top on either side of the antenna, and on the bench on either side of the TV's base. They never cover the TV screen, the plate, the rail or a control, and they hide on the boss screen.
  - There are 12, three per spot, at 12, 20 or 30 gears.
  - When the TV's win ends on a correct word, each one shown plays a small reaction of its own (the duck hops, the lava lamp bubbles), so the lab cheers with the kid.
- **The lab screen** is the shop: the sharp lab with the decorations in their spots, and on the bench under it the 12 for sale, in a column under each spot, each on a brass price plate.
  - A first tap shows a decoration in its spot as a preview. A second tap, half a second or more later, buys it.
  - A tap on an owned one puts it up or takes it down.
  - It is reached from a new button beside the sticker book button.
  - Gears now have two jobs, boosts and decorations. The human's 2026-10-24 rule that "gears stay for boosts only" was about themes: a theme is still never bought with gears.
- **His part**: on the theme screen he points at a ready box and gasps as it opens. On a gears gift he says a clip of his `gear` pool (2 clips, unused so far).
  - His other lines are unchanged. No clip fits a decoration or the streak, so these say nothing; new lines are content work for Claude in chat.
  - He is not on the lab screen: it has no console for him to stand behind, and its bench is the shelf.

### B-250 Days, the streak and the day's box: the rules (pure)
- why: the box and the streak need one tested source of truth for what a day is, when the box is ready and what it gives, before anything is drawn (ROADMAP M11). The streak starts counting with this item, so it already holds real days when the box ships. Nothing changes on screen for the kid.
- acceptance:
  - New module `daily.js`, the only place localStorage `flip.daily.v1` is read or written, kept per player through players.js `keyOf`, every read and write in try/catch. The record is `{ played, streak, opened, openedOn, boxes }`:
    - `played`: the last day played, `'YYYY-MM-DD'` local, or null.
    - `streak`: days played in a row up to `played`.
    - `opened`: the day played whose box was opened last, or null.
    - `openedOn`: the day that box was opened, or null.
    - `boxes`: boxes opened so far (B-255's first-box coach reads it).
  - Pure (no DOM, no storage):
    - `dayOf(date)`: the local calendar day.
    - `dayBefore(day)`: right across month ends, year ends and a daylight-saving change.
    - `clean(parsed)`: anything broken reads as the empty record.
    - `afterPlay(record, today)`: the same day as `played` changes nothing; the day after it adds one to `streak`; a later day, or none before, sets `streak` to 1; a day before `played` (the clock set back) changes nothing.
    - `streakOf(record, today)`: `streak` while `played` is today or yesterday (or later than today: the clock set back changes nothing), else 0.
    - `boxState(record, today)`:
      - `'ready'` while `played` is later than `opened` (a box waits, also past midnight; at most one);
      - else `'opened'` when `openedOn` is today;
      - else `'waiting'`.
      - So yesterday's box opened today shows open, and today's first round still brings today's.
  - `BOX`, one table of starting values: `gears` 4, `perDay` 1, `maxGears` 8, `week` 7, `weights` `{ gears: 0.6, bulb: 0.2, decor: 0.2 }`.
  - `giftFor(record, { spares, notOwned }, rand)` returns `{ kind: 'gears', n } | { kind: 'bulb' } | { kind: 'decor', id }`. `notOwned` is `[{ id, price }]` and is passed in, so daily.js imports nothing of the decorations. With `n` the streak as of `played`:
    - On a day that is a multiple of `week`: a decoration, a random one of the dearest price not owned; with none left, `2 × maxGears` gears.
    - Otherwise by `weights`:
      - gears: `min(maxGears, gears + perDay × (n − 1))`, so 4 to 8;
      - a spare bulb, only while `spares` is under bulbs.js `SPARE_MAX`;
      - a decoration, a random one of the cheapest price not owned, only while one is left.
    - A kind left out gives its weight to gears.
    - `rand` is seeded from the player's id and the day (mulberry32, as screw.js `seeded`), so the same box gives the same gift.
  - Store: `load()`; `played(today)` (`afterPlay` and write); `open(today)` (on a ready box only: `opened` becomes `played`, `openedOn` today, `boxes` one more; anything else writes nothing). Each returns the record.
  - main.js:
    - keeps `load()` in `state.daily` (at start-up and in `startAs`);
    - calls `played(dayOf(new Date()))` once in `onNext`'s round-end branch, after bulbs.js `record`, and once when a boss ends, beside its `recordBoss` (won or lost); a round or boss left with the back arrow records nothing;
    - puts the result in `state.daily`.
  - Tests through `node`:
    - `dayOf` near midnight;
    - `dayBefore` at month and year ends and on a daylight-saving day;
    - `afterPlay`: a first play, the same day, the next day, a gap of days, the clock set back;
    - `streakOf`;
    - `boxState`: ready after a play, still ready past midnight, opened, waiting the next day, yesterday's box opened today then today's round, never two at once;
    - `giftFor`:
      - a 7th and a 14th day;
      - the weights over 10,000 seeded runs, within ±0.03;
      - no bulb at `SPARE_MAX`;
      - no decoration when all are owned;
      - the gears 4 to 8 by the streak;
      - the cheapest or dearest price left;
      - the same seed gives the same gift;
    - `clean`;
    - `load`, `played` and `open` with a stand-in storage that throws;
    - two players kept apart;
    - main.js records a finished round and a boss's end once each, and nothing for one left.
  - Docs:
    - PROGRESSION.md: a new section "Coming back" (the day, the streak, the box and when it is ready, its gifts, `BOX`).
    - CLAUDE.md: a `daily.js` bullet, and daily.js joins players.js's list of save modules that import `keyOf`.
  - No screen change. Screenshots are not needed beyond the checklist's `play-empty.png` and B-243's `menu-theme.png`, both unchanged.
- status: done: https://github.com/kadmon76/flip/pull/150

### B-251 Lab decorations: the catalogue, the drawings and the store
- why: gears have one job today (boosts, at most one per word), so the counter only grows. Decorations give them a second job and give the kid a lab of their own (ROADMAP M11: "Lab decorations bought with gears", approved 2026-11-02). This item makes the decorations' rules, their store and their drawings, tested before any screen shows them.
- acceptance:
  - New module `lab.js`, the only place localStorage `flip.lab.v1` is read or written, kept per player through players.js `keyOf`, every read and write in try/catch. The record is `{ owned: [id], placed: { <spot>: id } }`.
  - `SPOTS`: four spots, placed like the TV's coordinates, in % of `bg-lab.webp` (DESIGN.md "Layout"). Starting values, which the implementer measures on the play screen at 360x740 and logs:
    - `benchL`: on the bench left of the TV's base, under the desk lamp: x 5–19%, standing on y 41.5%, up to 52px tall at 360 wide.
    - `tvL`: on the TV cabinet's top, left of the antenna: x 31–43%, standing on y 15%, up to 40px tall.
    - `tvR`: the same, right of the antenna: x 57–69%.
    - `benchR`: on the bench right of the TV's base: x 81–95%, standing on y 41.5%, up to 52px tall.
  - `DECOR`, the catalogue `{ id, spot, price, react }`: 12 decorations, three per spot, priced 12, 20 or 30 gears (starting values):
    - `benchL`: a stack of books (12), a potted fern (20), a toy rocket on its stand (30).
    - `tvL`: a rubber duck (12), a cactus in a clay pot (20), a bobblehead of the robot (30).
    - `tvR`: a goldfish bowl (12), a snow globe (20), a lava lamp (30).
    - `benchR`: a gumball machine (12), a valve radio (20), a brass trophy cup (30).
  - Pure (no DOM, no storage):
    - `clean`;
    - `canBuy(record, id, gears)`: not owned and its price is at most `gears`;
    - `afterBuy(record, id)`: owned and shown in its spot; the one there before stays owned;
    - `afterPlace(record, id)`: an owned one into its spot;
    - `afterTakeDown(record, spot)`;
    - `afterGive(record, id)`: owned for free, and shown only when its spot is empty;
    - `notOwned(record)`: `[{ id, price }]`, for daily.js `giftFor`;
    - `shown(record)`.
    - Store: `load()` and `save(record)`. lab.js never takes gears: the screen that buys spends them through gears.js `spend` (B-253).
  - New `decor.js`, like gameicons.js (no state, no module globals):
    - `decorSvg(id)` draws each decoration in code: inline SVG with palette classes (`.decor .dc-*` in game.css), lit from the upper left, with DESIGN's contact shadow down-right, in the lab's homemade 1960s look, with no text and no letter. Each reads at 40px.
    - `REACT` is each one's reaction to a correct word: Web Animations keyframes on its inner layer, 600 ms at most (starting values). The duck hops and squashes. The fern and the cactus sway. The bobblehead's head wobbles on its spring. The top book flips up and drops back. The rocket hops with a puff. The goldfish flips. The snow globe's flakes swirl. The lava lamp's blobs rise as it glows. The gumball machine shakes. The radio's grille pulses. A shine sweeps the trophy.
  - Tests through `node`:
    - `DECOR`: 12 ids, three per spot, prices from {12, 20, 30}, every `spot` in `SPOTS` and every `react` in `REACT`;
    - each transition, including buying one owned or one too dear, a place that swaps, `afterGive` into an empty spot and a full one, `notOwned`;
    - `clean`;
    - `load` and `save` with a stand-in storage that throws;
    - two players kept apart;
    - `decorSvg` for every id: one `<svg>` with a viewBox, no `<text>`, colours only through classes; every `.dc-*` rule in game.css uses palette colours (GameCssPaletteTests).
  - Docs: DESIGN.md gets an Exception line (the decorations, drawn in code until a design pass); CLAUDE.md gets `lab.js` and `decor.js` bullets.
  - Screenshots: `decor-sheet.png`, a contact sheet of the 12 at their spot sizes and at 2x on the bench's colour, from a throwaway page outside the repo (not committed). No game screen changes: the checklist's `play-empty.png` is unchanged.
- status: done: https://github.com/kadmon76/flip/pull/151

### B-252 Decorations in the lab on the play screen
- why: a decoration is worth having only where the kid spends their time, on the play screen around the TV. It should also cheer with them when they get a word right (ROADMAP M11).
- needs: B-251.
- acceptance:
  - **Where.** New `decorview.js`. `renderDecor(host, record)` draws the decorations shown (lab.js `placed`) in their spots inside a host. A subscriber renders `#play-decor` (new id) from `state.lab`; main.js keeps lab.js `load()` there at start-up and in `startAs`.
    - `#play-decor` sits inside `#screen-play`: over its background, and under the TV's picture, the plate, the rail, the bench, the console, the robot and the TV's win when its subject leaves the screen (B-227).
    - It takes no taps. Its only cache is a DOM cache, rebuilt when `placed` changes.
  - **Which screens.** The play screen shows them in every game (classic, the screw puzzle, the runner). game.css hides them on the boss screen (`body[data-screen="boss"]`).
  - **Never in the way.** At 360x740, at 360x640 and on the desktop (the column at 480), no decoration overlaps:
    - the TV's screen, the plate, the rail, a bench block's rest place or a console control;
    - a header control's 48x48 tap area or the back arrow's;
    - the frame's safe area's edges.
  - **The cheer.** When the TV's win ends on a correct word (picture.js `WIN_MS` after the check, as the cogs set off; B-227), each decoration shown plays its `REACT` once.
    - celebrate.js plays it, on the same transition as its cogs, never on a re-render.
    - A new word cancels it.
    - Reduced motion: no reaction.
  - Pure: `spotBox(spot, sceneWidth)`, a spot's box in px (from `SPOTS`, the scene's width and the background's height, `--bg-h`).
  - Tests through `node`:
    - `spotBox` at 360 and 480 wide against the TV's screen, the plate's and the rail's boxes and the header's tap areas: no overlap;
    - the subscriber with a stand-in DOM: one decoration per placed spot, none for an empty spot, rebuilt on a change, nothing rebuilt on a re-render;
    - the cheer plays once per correct word and not on a re-render.
  - Docs:
    - DESIGN.md: "Layout" (the four spots); "Feedback", Correct (the decorations react as the win ends).
    - CLAUDE.md: a `decorview.js` bullet; the celebrate.js bullet (the decorations' cheer); `play-decor` in the ids list.
  - Screenshots at 360x740 (lab.js's store seeded through localStorage by a throwaway driver):
    - `decor-play.png`: all four spots filled, a classic word;
    - `decor-cheer.png`: about 200 ms after the win ends on a correct word, every decoration mid-reaction;
    - `decor-runner.png` and `decor-screw.png`;
    - `decor-boss.png`: none shown;
    - `decor-640.png` at 360x640;
    - `decor-desktop.png` (`--viewport 1024x740`);
    - the page's scrollWidth/scrollHeight during the cheer, read on every frame, stated.
    - Checklist passes; `play-empty.png` (no decoration) unchanged.
- status: done: https://github.com/kadmon76/flip/pull/152

### B-253 The lab: buy decorations with gears
- why: the kid needs a place to choose and buy decorations without reading, and to see one in the lab before paying for it (ROADMAP M11).
- needs: B-252.
- acceptance:
  - **The way in.** A new button `#lab-btn` on the theme screen, right of the sticker book button. It is a cream icon button with an ink paintbrush icon (DESIGN "Other screens (interim)").
    - The sticker book button and the robot beside it keep their places.
    - A tap goes to `state.screen` `'lab'`.
  - **The screen** `#screen-lab`. screens.js maps it, and it fades through the veil as any screen change (B-242).
    - The sharp lab, drawn as the play screen draws it (bg-lab.webp), with the TV off (the background's own dark screen) and the decorations shown in their spots (`#lab-decor`, decorview.js `renderDecor`).
    - The header as on the theme screen: the logo, the gear counter (`#theme-gears`, now also shown on the lab screen), the music toggle and the mute.
    - A back button `#lab-back-btn`, top left under the header: the sticker book's arrow on a cream panel. It goes back to the theme screen.
    - The music plays at its menu level: audio.js `MUSIC_SCREENS` gets `lab: 'menu'`.
  - **The bench is the shop** (`#lab-bench`). It sits in the rail's, bench's and console's place on the play screen.
    - The 12 decorations stand in 4 columns, one per spot, in the spots' order left to right, so each column stands under its spot; the cheapest is at the top.
    - A decoration not owned stands on a small brass plate showing its price: a cog (cogs.js `cog()`) and split-flaps (flaps.js). The plate is lit amber when the kid can afford it; when they can't, the plate is dark and the decoration dimmed to 0.6.
    - An owned one stands on a plain plate. The one shown in its spot stands faded (0.35) on the bench, since it is up in the lab.
    - Each is a tap target of 48px or more. The 4 columns of about 76px and 3 rows fit at 360x640 with no page scroll.
  - **Taps.** The rule is pure: `benchTap(record, gears, preview, id, now)` returns `{ kind: 'preview' | 'buy' | 'broke' | 'place' | 'down' | 'none' }`. `state.labPreview` is null or `{ id, at }`; main.js has `onLab`, `onLabBack` and `onLabTap`.
    - **A first tap on one not owned:** it lifts (1.08, with the pick-up's shadow), its plate pulses, and it shows in its spot as a preview at 0.6, bobbing 3px every 1.2 s. The decoration there before hides meanwhile.
    - **A second tap on it, 500 ms or more after the first** (`RETAP_MS`, so a fast double tap never buys), when the kid can afford it:
      - gears.js `spend` takes its price, lab.js saves `afterBuy`;
      - cogs fly from the header's counter to its plate, one per 4 gears of its price and at most 8, and the count flips down;
      - the plate drops away, and the decoration flies up into its spot (300 ms, `back.out(1.4)`), lands with B-246's clack and plays its reaction once;
      - the one there before flies back down to its bench place.
    - **The same second tap when the kid can't afford it:** the dud latch and the counter's flicker (B-219, B-246); the preview ends.
    - **Other taps:**
      - a tap on another decoration previews that one; a tap anywhere else ends the preview;
      - an owned decoration not shown flies up to its spot, and the one there before comes down;
      - the one shown (faded on the bench, or up in its spot) comes back down, and its spot is left empty.
  - **Sounds**, made in code (audio.js, through `LAB_GAIN`, kept in `live` so the mute stops them):
    - on a buy, a 1960s cash register's bell: two bright sine pings, about 2.1 and 3.2 kHz, over a short noise click, about 250 ms;
    - B-246's clack as a decoration lands in its spot;
    - a soft whoosh as one comes down.
  - **The module.** New `labview.js` renders the bench and plays its one-shot motion: the lift, the preview's bob, the cogs, the flights. It keeps a render cache only and never mutates state. CLAUDE.md's feedback.js bullet lists it as one more place where one-shot motion starts.
  - The robot is not on the lab screen (DECISIONS).
  - Tests through `node`:
    - `benchTap` for each kind: the retap gate (under and over 500 ms); a decoration the kid can and can't afford; one owned and shown, and one owned and not shown;
    - a buy takes exactly its price and never goes below 0;
    - the subscriber with a stand-in DOM: one stand per `DECOR` entry, the plates' looks by gears and by the record, nothing rebuilt on a re-render;
    - screens.js maps `'lab'` and `fades` into and out of it;
    - `MUSIC_SCREENS.lab`.
  - Docs:
    - DESIGN.md: "Other screens (interim)" (the lab screen and its taps), the Exception line (the bench's plates), "Header" (the gear counter also on the lab screen).
    - PROGRESSION.md: "Principles" and "Guardrails, Two rewards, two jobs" (gears are spent on boosts and lab decorations); "Build decisions", Theme keys ("Gears stay for boosts only" becomes "a theme is not bought with gears").
    - CLAUDE.md:
      - a `labview.js` bullet;
      - the ids `screen-lab`, `lab-btn`, `lab-back-btn`, `lab-bench`, `lab-decor`;
      - "Product rules", Rewards (gears spent only on boosts and lab decorations);
      - the keys.js bullet's "Gears stay for boosts only" (as in PROGRESSION.md).
  - Screenshots at 360x740:
    - `lab-theme-btn.png`: the theme screen with the lab button.
    - `lab-shop.png`: the lab with 25 gears: some plates lit, some dark, one decoration owned and shown.
    - `lab-preview.png`: a preview in its spot.
    - `lab-buy.png`: mid-flight to its spot, the counter flipping down.
    - `lab-bought.png`.
    - `lab-broke.png`: the counter's flicker.
    - `lab-shop-640.png` at 360x640.
    - The page's scroll size during a buy, read on every frame, stated.
    - Checklist passes; B-243's `menu-theme.png` unchanged apart from the new button.
- status: done: https://github.com/kadmon76/flip/pull/153

### B-254 The day's box on the theme screen
- why: a gift that waits for the kid each day they play is a reason to come back tomorrow, and seeing the streak's lamps light up once a day makes days in a row feel like something (ROADMAP M11: "The daily surprise box", "A gentle streak").
- needs: B-250, B-253.
- acceptance:
  - **The box** `#day-box` (new id) sits at the right end of the theme screen's top row (`.theme-top`), after the key holder; the player's name is cut with an ellipsis to make room. It is 56px, drawn in code: crate.js's wood, brass corners and rivets, and a brass latch with a round lamp. It is a button with an `aria-label` only. Its look follows daily.js `boxState`:
    - `waiting`: the lamp dark, the box still. A tap rattles it (±4° twice, 300 ms) with two dull wooden knocks, and nothing else.
    - `ready`: the lamp lit amber, an amber glow round the box, and every 3 s a rock like a padlock's (keys). On a day that is a multiple of `BOX.week` it is trimmed in amber bands with a small star on its lid.
    - `opened`: the lid open, the box empty and dimmed to 0.6. It takes no tap.
  - **The opening** plays in `#day-gift` (new id): a fixed host in the scene's column, `overflow: hidden`, under the frame, as `#newgame` is. It takes about 2.6 s (`DAY_BOX`, starting values in DECISIONS):
    - A light scrim. The box flies from its spot to the middle and grows to 120px (400 ms).
    - Under it, a brass strip of 7 day lamps lights them one by one up to today's place in the streak's week, `(n − 1) mod 7 + 1`, 70 ms apart, each with a ping. The 7th lamp is bigger and carries a star. Today's lamp flares (1.6x and a ring).
    - The box shakes, and its lid bursts off with a glow and sparks.
    - The gift rises out of the box, hangs a moment and flies to where it goes:
      - gears: cogs, one per gear, to the header's gear counter, its count flipping up with B-246's clinks;
      - a spare bulb: the TV bulb's look, lit, into the player's picture button, with a short power-up;
      - a decoration: its drawing (decor.js) to the lab button, which pops.
    - The scrim fades, and the box is back in its spot, open.
    - A tap skips to the end. Reduced motion: fades only.
  - **The gift is saved at the tap that opens the box**, so a reload mid-moment loses nothing. main.js `onDayBox`, on a ready box only:
    - picks the gift with daily.js `giftFor`, with the player's spares (bulbs.js `load`), lab.js `notOwned` and `boxRand(state.player, state.daily.played)` as its `rand`;
    - applies it through one of gears.js `add`, bulbs.js `addSpare` (new: one more spare, at most `SPARE_MAX`; bulbs.js stays the only writer of its key) or lab.js `afterGive` and `save`;
    - then calls daily.js `open`.
    - `state.dayGift` (`{ gift, run }`) plays the moment. It is cleared when the moment ends, on a tap, or when the screen is left.
  - **The robot.** character.js decides his moments and menurobot.js plays them:
    - `boxReady`, as the theme screen shows a ready box (after `greet` when both come): happy eyes, eyebrows up, a pop, and his tutorial point up at the box.
    - `boxOpen`, as it opens: themeOpen's gasp and pop, then happy eyes.
    - On a gears gift he says a clip of pool `gear` (2 clips, unused until now; tier always). No other line, and no new line. The `gear` line in BACKLOG "Later / not now" goes, as `stage`'s did with B-244.
  - **Sounds**, made in code (audio.js `DAY_SFX`, through `SFX_GAIN`, kept in `live` as `'day'` so the mute stops them; a skip stops them):
    - the waiting box's knocks;
    - a sine ping per lamp, a step higher each time, and a bright two-note chord for the 7th;
    - crate.js's burst for the lid;
    - for a bulb gift, B-244's power-up, shortened;
    - for a decoration gift, a sparkle: a quick rising triangle arpeggio.
  - **Pure parts, tested through `node`:**
    - `DAY_BOX`: the moment's order and times;
    - the lamps lit by the streak;
    - where each gift flies;
    - the sounds' schedule;
    - `addSpare`, which never goes over `SPARE_MAX`;
    - `onDayBox` applies exactly one gift, and only to a ready box;
    - the subscriber with a stand-in DOM plays once per run and never on a re-render;
    - `boxReady` and `boxOpen` are chosen as above, and `gear` is now in `linePools`.
  - Docs:
    - DESIGN.md: "Other screens (interim)" (the box, its looks, the opening), an Exception line (the box and the lamps' strip, drawn in code), "Sound" (the box's sounds).
    - CHARACTER.md: the moment map gets Box ready and Box opened; `gear` leaves "Pools not wired yet".
    - PROGRESSION.md: "Coming back" (where the box is and what opening it shows).
    - CLAUDE.md: a `daybox.js` bullet; the ids `day-box`, `day-gift`; bulbs.js `addSpare`; audio.js `DAY_SFX`.
  - Screenshots at 360x740:
    - `box-waiting.png`;
    - `box-ready.png`: the robot pointing at it;
    - `box-lamps.png`: mid-moment, a third day in a row, its lamp flaring;
    - `box-gears.png`: cogs flying to the counter;
    - `box-bulb.png`;
    - `box-decor.png`;
    - `box-week.png`: a 7th day, the trimmed box and the 7th lamp;
    - `box-opened.png`;
    - `box-reduced.png`;
    - `box-ready-640.png` at 360x640;
    - the page's scroll size during the moment, read on every frame, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/155

### B-255 The first time: the box, the lab button and the bench show themselves
- why: the kids can't read, so the first box, the first decoration they can afford and the lab's two taps to buy must show themselves without words, as a new game's demo does (B-237, B-241; ROADMAP M11).
- needs: B-253, B-254.
- acceptance:
  - **Something new to buy.** The lab button glows (a can-open card's amber pulse, 1.2 s) while a decoration the player doesn't own costs no more than their gears, and more than the gears they had at their last lab visit.
    - lab.js `seenGears` is saved as the lab screen shows. The rule is pure: `newToBuy(record, gears)`.
    - So the glow means "something new", not "always".
  - **His point at the lab button.** The first time it glows for a player, on the theme screen he points at it: `labNudge`, happy eyes, a pop, his point toward the button held 2.4 s, no line. Once per player (lab.js `nudged`).
  - **The first box.** The first time a player's box is ready (daily.js `boxes` is 0), coach.js's ghost mitten taps it on a loop (`COACH.box`, starting values) until the kid taps it. Its taps only show. Reduced motion: the mitten stays still on the box, fading in and out.
  - **The first lab visit with something to buy.** The mitten taps the cheapest affordable decoration twice, the preview and then the buy, on a loop, until the kid taps any decoration. Its taps only show: the gears and the choice are the kid's. Once per player (lab.js `coached`).
  - Pure parts tested through `node`:
    - `newToBuy`: nothing owned; gears at `seenGears`; gears above it; all owned;
    - the once-per-player flags, kept apart per player;
    - the coach steps `boxCoach(state)` and `labCoach(state)`.
  - Docs: DESIGN.md "Tutorial" (the box's and the bench's mitten); CHARACTER.md (a Lab nudge row); CLAUDE.md, the coach.js and lab.js bullets.
  - Screenshots at 360x740:
    - `lab-glow.png`: the lab button glowing, the robot pointing at it;
    - `box-coach.png`;
    - `lab-coach.png`: the mitten on its second tap.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/156

## M8c — Sorting bins (ROADMAP.md)
Planned by Claude on 2026-12-22 (ROADMAP.md). M9, the music machine, comes first in the roadmap's order, but it still waits for its carousel mock and sounds (issue #131). M8a, M8b, M10 and M11 are in the backlog (M11's B-254 and B-255 are still open). So this is the first milestone of ROADMAP's "Later": M8c, the sorting bins, the game M8's table opens with stage 4. It serves the roadmap's first goal, variety. M8's table calls its skill "reading for meaning": a word card comes with no picture, and the kid reads it and puts it in its theme's bin. Its words are the player's solved words across themes, so the kid reads only words they have already spelled. Like the runner, it is a recognition game (`spelling: false`): its words earn gears, bulbs and stars as in any round, but they do not count toward clearing a stage and earn no sticker (B-233). Everything is drawn and made in code, as the runner's track and the crate are. No content, no asset, no new dependency. Values marked "starting value" go in DECISIONS; the human tunes them after playtests.

**The game.** The play scene stays: the TV, the plate with the bulbs and the counter, the rail, and the console with the robot behind it, the speaker and the dome.
- **The TV is off** while a card waits. It shows the background's own dark screen, as on the lab screen (B-253), because the picture would give the answer away. The word's picture and its layers still load as the word starts, so they are ready.
- **The card** slides onto the rail. It is a cream enamel sign in the runner's sign look (a brass border, two rivets), with the word in Andika Bold, lowercase, ink, as large as fits (26px down to 20px). There are no slots.
- **The bins** stand in one row on the bench, in the bench's place. Each is an open wooden crate (the crate's wood, brass corners) with a cream label plate on its front. The plate holds a theme's picture, the one on its theme card: cat for animals, bus for transportation, jam for food, bed for home. A small lamp sits on each bin's top right corner. There are 2 to 4 bins, in the theme screen's order, so each bin keeps its place from round to round.
- **Sorting:** the kid drags the card into a bin, or taps a bin and the card flies there. A card let go outside a bin slides back onto the rail, and that counts as nothing.
- **Right bin:**
  - The card drops into the bin and stands in it, its word showing above the bin's lip, and the bin's lamp lights teal.
  - Then the TV tunes in to the word's picture (tv.js's tune-in and hiss). At the picture's lock the word is correct: the TV's win, the robot's Correct moment (he says the word) and the gears follow, as in classic.
  - The dome turns into "next".
  - The cards sorted so far stay in their bins for the rest of the round, so the bins fill up as the round goes on.
- **Wrong bin:** the card springs back out onto the rail and the bin's lamp flashes red. It is a wrong check exactly as in classic (bulbs.js `afterCheck` and `missKind`): one bulb off and one of the word's own misses.
  - On the word's second miss the right bin's label glows amber (his hint), and the robot points at it.
  - On its third miss, or when the round's last bulb goes off, the card flies into the right bin by itself, the TV tunes in, and the word is revealed (missed).
- The speaker plays the word on every stage, as ever (PROGRESSION.md "Principles", the human's).
- There is no lever (it is hidden), no check press (the dome stays unlit until the word is answered) and no boosts (the boost button is disabled).
- The robot's Picture shown moment and its Hebrew guess are left out, because the Hebrew guess would say what the card means.

**Its words and bins.**
- A theme gets a bin when the player has solved at least 3 of its words that its data still has (`perTheme`). The game plays only with at least 2 such themes (`minThemes`); until then games.js `playable` leaves it out.
- Its crate (B-237) comes once the game is both unlocked (stage 4 open in any theme) and playable, so it never promises a game that can't come yet.
- A sorting round needs a bin for the round's theme. When the round's theme has none, that round is classic, as a screw round falls back when its words don't fit (B-248).
- The round's 5 cards are solved words of the bin themes, taken one theme at a time in turn, starting with the round's theme: a random solved word from each, then shuffled. So every bin gets at least one card (2 bins: 3 and 2; 4 bins: 2, 1, 1 and 1).
- A word sorted wrong is a miss of its own theme: missed.js records each result under the theme its word comes from, so the word comes back in a spelling round of that theme. A word sorted right stays missed if it was (B-233).
- There is no struggle swap: the cards are words the kid has already spelled.

### B-256 Sorting bins: the bins, the cards and the sorting (pure)
- why: the game's logic, tested on its own before any screen (ROADMAP "Later": M8c; M8's table), as the runner's (B-238) and the screw puzzle's (B-235) were.
- acceptance:
  - New pure module `sort.js` (no DOM, no storage, no module state). `SORT` is one table of starting values, logged in DECISIONS: `size` 5 (the round's cards), `perTheme` 3, `minThemes` 2, `maxBins` 4.
  - `binThemes(progress, themes)`: the names of the themes (state.themes, `[{ name, words }]`, in its order) where the player has at least `perTheme` solved words (progress.js `solved`) that the theme's `words` still has; at most `maxBins`.
  - `sortRound(progress, themes, theme, rand)` returns `{ bins, words: [{ word, theme }] }`, or null when `binThemes` has fewer than `minThemes` or `theme` is not among them.
    - The bins are `binThemes`'.
    - The words: `SORT.size` of the bin themes' solved words, taken one theme at a time in turn (the round's theme first, then the others in a random order). Each turn takes a random one of the theme's words not yet taken; a theme with none left is skipped. Then the words are shuffled. No word comes twice.
  - `sortWord(entry, theme, bins, newId)`: the word as `state.current`. It has every field of round.js `makeWord`'s that shared code reads (word, image, audio, break, slots, placed, status, `misses`, `filledOnce`, boosts, the B-231 fields; null, false, 0 or empty where this game has none, as runner.js `runnerWord`). It adds:
    - `sort: true`;
    - `theme`: its bin;
    - `bins`: the round's bins;
    - `bin`: null while the card is on the rail, the bin it is in once answered;
    - `held`: true while the TV holds the picture back, until the word is answered;
    - `hint`: false;
    - `tried`: the bins it went into wrong, in order.
  - Transitions, each returning a new word and never changing the one given:
    - `drop(current, bin)` returns `{ kind: 'right' | 'wrong' | 'none', current }`. A drop is taken while the status is 'playing' or 'wrong' and `bin` is null.
      - `right` (its own theme): `bin` set, `held` false. The status is left to main.js, which settles the word at the picture's lock (as runner.js `pass` leaves 'correct' to main.js).
      - `wrong` (another of `bins`): status 'wrong', `tried` one longer, the card back on the rail.
      - `none`: the word is answered, or `bin` is not one of `bins`.
    - `hintBin(current)`: `hint` true.
    - `revealSort(current)`: `bin` its theme, `held` false, status 'revealed'.
  - games.js `playable(ids, progress, games, themes)`: besides `minWords`, a `'solved'` game with `minThemes` is left out while fewer than `minThemes` themes have `perTheme` solved words each (counting only words the theme still has, when `themes` is given). This is tested with a stand-in table; the sort row comes with B-257.
  - Tests through `node` (`SortTests`):
    - no word is in two themes' data (a sorting round merges them, B-257);
    - `binThemes`: fewer than `perTheme`, words no longer in the data, the themes' order, `maxBins`;
    - `sortRound` over 50 seeds on stand-in progress:
      - null below `minThemes`, and when the round's theme has no bin;
      - otherwise 5 different solved words (the least case, 2 bins of 3, has 6);
      - every bin gets at least one card, and the round's theme comes first in turn;
      - the same seed gives the same round;
    - `drop` per kind; a second drop after the answer is `none`;
    - `hintBin` and `revealSort`;
    - the word's shape against `makeWord`'s;
    - no transition changes the word it is given; purity; nothing imports `sort.js` yet;
    - `playable` with `minThemes`.
  - Docs: PROGRESSION.md "Games" gets "**The sorting bins**" (the rules as in M8c above, with `SORT`). CLAUDE.md gets a `sort.js` bullet, and the games.js bullet's `playable` gains `minThemes`.
  - No screen change: screenshots are not needed beyond the checklist's `play-empty.png`, unchanged.
- status: done: https://github.com/kadmon76/flip/pull/157

### B-257 Sorting bins on the play screen
- why: the kid plays it (ROADMAP "Later": M8c; M8's table, stage 4's game).
- needs: B-256.
- acceptance:
  - **The table.**
    - games.js `GAMES` gets `{ id: 'sort', unlockStage: 4, spelling: false, words: 'solved', minWords: 6, minThemes: 2, perTheme: 3 }` (the numbers are sort.js `SORT`'s), and `NO_BOOSTS` gets `'sort'`.
    - newgame.js `newGames` and `nextGame` count a game only once it is playable (games.js `playable`; for `nextGame`, with the progress after the boss). So the sort crate, and the sealed crate on the next station's bulb (B-244), wait until the kid can play it.
    - main.js `startRound` and newgame.js `newGames`/`nextGame` pass `state.themes` to games.js `playable`, and a test checks that `playable(['sort'], p, GAMES, themes)` agrees with sort.js `binThemes(p, themes).length >= SORT.minThemes` over stand-in progress (B-256 counts the bins in both modules).
    - The sort icon for the shelf and the crate, drawn in code (gameicons.js `ICONS.sort`): a small wooden bin with brass corners and a blank cream card dropping into it, three ink dashes on the card, no letters.
  - **The round.** main.js `startRound`, on `'sort'`:
    - calls sort.js `sortRound(state.progress, state.themes, name, Math.random)`; null plays classic (as the screw puzzle's `fitRound`);
    - fetches the bin themes' data files with the round's (the browser has them from `loadThemes`) and their wins files (`loadWins`);
    - for the round, `state.data` and `state.wins` hold every card's entry (merged: no word is in two themes, B-256's test);
    - progress.js `record` and keys.js read the round's theme's own data, never the merged one;
    - `round.bins` keeps the round's bins.
  - **The slot.** main.js `PLAYS.sort`:
    - `word` from sort.js `sortWord`; its taps are `bin` (a tap on a bin's column, or the card let go over one), `speak` and `dome` (as next only); `keepsWords` (no struggle swap).
    - A right drop: the TV tunes in, and at the picture's lock (`onTuned`) the word settles correct through `settle`. It is clean when the word has no miss. `counts: false` comes from games.js `resultOf`, so it earns its gears but no sticker and is not solved. The result carries its `theme`.
    - A wrong drop goes through the same path as classic's wrong check: bulbs, misses, the hint on the second through `hintBin`, the reveal on the third or on the last bulb through `revealSort`, in the same setState as classic's. At the reveal the TV tunes in and the word settles revealed at once, as classic's does.
    - missed.js records each result under its own `theme` (else the round's), in `onNext`'s round-end branch.
  - **The TV.**
    - While `current.held`, the TV is off: no picture and no life layers, the background's own dark screen as on the lab screen.
    - tv.js plays no tune-in on the new word; it plays it when `held` turns false (a transition on the same word).
    - The picture and its layers still load as the word starts.
    - The robot's Picture shown moment does not play on a sort word; the lock that follows an answer brings Correct.
    - audio.js `holdsPools` does not hold the pools for a word whose picture is held, and `wordFetches` skips its Hebrew guess.
  - **The screen.** New `sortview.js` (a subscriber, DOM cache only). New ids: `sort-bins` and `sort-card` (DECISIONS; CLAUDE.md's list of ids). game.css on `body[data-game="sort"]` hides the bench and the lever and shows the bins.
    - **The card** sits on the rail, centred: a cream enamel sign 46px tall, with a brass border and two rivets, and the word in Andika Bold, `--ink`, 26px down to 20px to fit (`cardFit`). card.js shows no slots on a sort word.
    - **The bins** stand in one row on the bench, centred, 8px apart, each about 72x64 at 360 (starting values). Each is:
      - an open wooden crate (crate.js's wood and brass), its dark inside showing;
      - with a cream label plate with a brass border on its front, holding its theme's picture (the theme card's `image`, 40px, rounded);
      - with a lamp on its top right corner: dark; teal on a right drop; red on a wrong one; amber with the hint, pulsing on the dome's 1.2 s.
    - Their bases are clear of the robot's head at rest (the blocks' rule, B-207). They are drawn over him, as the blocks are, so at the top of his pop a bin may pass over him as the second block row does. At 360x640 they may shrink to 64x56; the page pans there no more than classic's 9–10 letter words do (DESIGN checklist, B-248).
    - A sorted card stands in its bin, scaled to the bin's inner width (at most 1), its word above the lip. The earlier ones stand behind it, each a little higher and turned ±3°.
    - Each bin's tap and drop area is its column of the bench, from the rail's bottom to the console's top. The columns split the bench's width between the bins (76px each at least).
    - The card is a GSAP Draggable, as drag.js's blocks are (picked up at 1.08 with the shadow, 120 ms). Let go over a bin's column, it goes in there (main.js `tap('bin', ...)`); anywhere else it slides back to the rail (200 ms). The pure drop rule `binAt(x, columns)` is tested.
    - Plain motion only in this item: the card shows on the rail, a sorted card shows in its bin, a wrong one is back on the rail, and the lamps and the hint glow by class. B-258 adds the feel.
  - **The robot.** character.js `GAME_MOMENTS.sort` plays classic's moments where they mean the same: round start, a wrong check, his second-miss look, the reveal, correct, 3 in a row, kid idle and the dome nudge.
    - Left out: Picture shown (and its Hebrew guess), Block placed, All slots filled and the press nudge.
    - On the hint he points at the glowing bin (`binHint`: happy, eyebrows up, a small pop, his point aimed at the bin, as Gate hint).
    - No new lines.
  - The pick follows B-233: a recognition round 1 in 4, never two in a row, the runner or the bins at random among the recognition games; from stage 4 on, once playable. The tutorial word stays classic.
  - Tests through `node`:
    - `GAMES` (sort at 4, `'solved'`, its numbers) and `NO_BOOSTS`;
    - `newGames` and `nextGame` wait until it is playable;
    - `PLAYS.sort` and `GAME_MOMENTS.sort` are wired;
    - `startRound` on sort: the bins, the merged data, classic when the round's theme has no bin;
    - a right drop settles correct at the lock with `counts: false`, its `theme` and the word's gears, and no sticker;
    - a wrong drop costs a bulb and a miss; the second miss brings the hint; the third brings the reveal; the last bulb brings the reveal and the round's end;
    - missed.js records by theme; progress.js reads the round's own data;
    - `binAt`;
    - the subscriber with a stand-in DOM: one bin per round bin, in order; the card; a sorted card in its bin; nothing rebuilt on a re-render.
  - Docs:
    - PROGRESSION.md "Games": the sorting bins built, and the table's line.
    - DESIGN.md: an Exception line (the bins, the card and the sort icon, drawn in code); "Words on screen" (the cards sorted so far show their words in their bins); "Controls and states" (the dome on a sort word); "Layout" (the TV off while a card waits).
    - CHARACTER.md: "Presence on the play screen" (his moments in a sorting round) and a Bin hint row.
    - CLAUDE.md: a `sortview.js` bullet; the new ids; games.js's row; newgame.js's playable check; missed.js by theme; tv.js's held picture; screens.js's `data-game` hook.
  - Screenshots at 360x740:
    - `sort-start.png`: the card on the rail, 3 bins, the TV off;
    - `sort-drag.png`: mid-drag over a bin;
    - `sort-right.png`: the card in its bin, the picture on the TV, the dome next;
    - `sort-wrong.png`: the card back on the rail, a red lamp, a bulb off;
    - `sort-hint.png`: the right bin glowing, the robot pointing;
    - `sort-reveal.png`;
    - `sort-full.png`: the round's last card, the bins holding the four before it;
    - `sort-long.png`: a long word's card;
    - `sort-four.png`: 4 bins;
    - `sort-640.png` at 360x640, its pan (if any) next to classic's in DECISIONS.
    - Checklist passes; `play-empty.png` (classic), `runner-start.png` and `screw-start.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/158

### B-258 Sorting bins: the feel
- why: sorting a card should feel like dropping a thing into a real crate, and every outcome should read at a glance with the sound off too (ROADMAP M8c; the polish M10 gave the other games).
- needs: B-257.
- acceptance:
  - New `sortfx.js` (one-shot motion on transitions, Web Animations, render cache only). Starting values:
    - **A new card** slides in along the rail from its right end (300 ms, ease-out) and settles with a small bump.
    - **A right drop:** the card drops into the bin (200 ms, ease-in), the bin squashes (0.94 and back, 160 ms), its lamp lights teal (600 ms), six cream specks of dust puff from its lip, and the cards already in it jostle.
    - **A wrong drop:** the card dips into the bin and springs out on an arc back to its place on the rail (400 ms, `back.out(1.4)`); the bin rattles ±4° twice (300 ms) and its lamp flashes red twice.
    - **A tap on a bin:** the card flies there on an arc (300 ms), then drops in as above.
    - **The hint:** the right bin's label glows amber, pulsing on the dome's 1.2 s.
    - **The reveal:** the card lifts by itself, glows amber and flies on an arc into the right bin (400 ms), then drops in as on a right drop.
    - The TV's tune-in at the answer is tv.js's.
    - **Reduced motion:** fades only (the card fades out on the rail and in at its bin); the lamps' light and a steady hint glow stay.
    - What it adds goes when its motion ends or the word changes. While one is in the scene, game.css clips `#screen-play` (`overflow: clip`).
  - audio.js: sounds made in code (`SORT_SFX`, through one gain like the runner's, kept in `live` as `'sort'` so the mute stops them):
    - a soft paper slide as a card comes onto the rail;
    - a hollow wooden thunk as it drops into a bin, with the lamp's tick;
    - a spring's boing as it springs out of a wrong bin (the bulb it costs fizzles, B-246);
    - the runner's whirr as the reveal flies it.
    - The win's chime comes with the TV's win, as ever.
  - character.js: one sorting moment, poses only, no line (`GAME_MOMENTS.sort`): `cardIn`, as a new card lands on the rail: his eyes down at it, eyebrows up, a small head tilt as if reading, then rest at 1 s.
  - Without sound, every outcome still shows: the teal lamp and the TV coming on; the red lamp, the card springing back and the bulb; the amber glow; the card flying by itself.
  - Tests through `node`:
    - the motion's numbers in one table (`SORTFX`);
    - sortfx.js plays each one-shot once per transition and not on a re-render (a stand-in DOM);
    - the sounds' schedule per kind;
    - `cardIn`.
  - Docs:
    - DESIGN.md: a "Sorting bins" section (the look and motion, the drops, reduced motion, the sounds), and "Sound".
    - CHARACTER.md: a Card in row.
    - CLAUDE.md: the feedback.js bullet gains sortfx.js as one more place where one-shot motion starts; a sortfx.js bullet; audio.js `SORT_SFX`.
  - Screenshots at 360x740 (frames during the motion, their times in DECISIONS):
    - `sort-slide.png`: the card mid-slide;
    - `sort-drop.png`: the card going in, the dust, the lamp teal;
    - `sort-bounce.png`: the card mid-arc back, the bin rattling, the lamp red;
    - `sort-reveal-fly.png`;
    - `sort-reduced.png`;
    - the page's scroll size during a bounce and during the reveal, read on every frame, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/159

### B-259 The sorting bins' first time
- why: the kids can't read instructions, so the first sorting round must show what to do without words, as the screw puzzle's and the runner's do (B-237, B-241).
- needs: B-257.
- acceptance:
  - **The demo.** A player's first sorting round plays a ghost-mitten demo on its first word (coach.js's mitten; once per player: newgame.js `DEMOS` gets `'sort'`).
    - As the card lands, the mitten fades in on it, carries a ghost copy of it (the card at 0.6) down into the right bin and lets go; the copy fades into the bin. The mitten fades and comes back to the card, on a loop (`COACH.sort`, starting values).
    - It loops until the kid's first drop into a bin or first tap on a bin. While the kid holds the card, the mitten hides.
    - Its moves only show: one move would answer the word, so the kid makes it (DESIGN "Tutorial", B-241).
    - The robot points at the right bin meanwhile (`sortDemo`, his tutorial point, as Runner demo).
    - No bulb goes off on that word's first wrong drop (newgame.js `freeMiss`, bulbs.js `afterCheck`).
    - Reduced motion: the mitten shows still on the card, then still at the bin, fading in and out.
  - **The new-game moment.** The sort crate is B-237's, with the sort icon (B-257). This item checks that it plays once, after a boss's part when both come together, and only once the game is playable.
  - Pure parts, tested through `node`:
    - `sortCoach(state)`: `{ kind: 'carry', bin }` while the demo word's card waits on the rail with no drop and no bin tap yet, else null;
    - coach.js `DEMO_STEPS.sort`;
    - once per player;
    - the free first miss;
    - `sortDemo`.
  - Docs: DESIGN.md "Tutorial" (the sort demo's line); CHARACTER.md a Sort demo row; CLAUDE.md the coach.js and newgame.js bullets.
  - Screenshots at 360x740:
    - `sort-crate.png`: the crate opening with the bin icon;
    - `sort-shelf.png`: the shelf with classic, the runner, the screw puzzle and the bins;
    - `sort-demo.png`: the mitten carrying the ghost card toward the right bin, the robot pointing.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/161

## M8d — Runner, letters mode (ROADMAP.md)
Planned by Claude on 2026-12-24 (ROADMAP.md). M9, the music machine, comes first in the roadmap's order, but it still waits for its carousel mock and sounds (issue #131). M8a, M8b, M10, M11 and M8c are in the backlog (M8c's B-259 is still open). So this is the next milestone of ROADMAP's "Later": M8d, the runner's letters mode, the game M8's table opens with stage 5 ("collect the word's letters in order, dodge the wrong ones": spelling from memory, at speed). It serves the roadmap's first goal, variety, and it is the first new spelling game since the screw puzzle. It is a spelling game (`spelling: true`): its words count toward clearing a stage, and a clean word earns its sticker, as in classic. It reuses the runner's track, gates, clock and feel (B-238 to B-241); what changes is what the gates carry. Everything is drawn and made in code. No content, no asset, no new dependency. Values marked "starting value" go in DECISIONS; the human tunes them after playtests.

**The game.** The play scene stays as in a runner round: the TV with the word's picture and its tune-in, the plate with the bulbs and the counter, the rail, the console with the speaker and the dome, the track in the bench's place, and the robot running on it.
- **The slots show from the start,** empty, as in classic (the word's `break` for 9–10 letters). The word's length is no secret here: the kid spells it. The next empty slot wears a soft amber ring, pulsing on the dome's 1.2 s, so the kid always sees which letter comes next.
  - On stage 1 the first letter is given, locked, as in classic.
  - The stage's extra letters are not used: the gates' wrong letters take their place.
- **A row of gates** rolls in from the right edge, one gate per lane, as in gates mode. In place of a word sign, each gate holds one letter on a cream clay letter block (the bench's block, Andika Bold).
  - One lane holds the next slot's letter.
  - The other two hold wrong letters: one a beginner mixes it up with (round.js `CONFUSIONS`: b for d, e for i), and one a later letter of the word, so the kid must know the order.
- **Steering** is the runner's: a tap on a lane, a swipe up or down, or the arrow keys. The lane he is in when the row reaches him decides.
- **The right letter:** he runs through its gate and catches it.
  - The block flies into the next slot and stays there, locked.
  - The next letter's row rolls in as the caught one rolls off.
  - The rows come a little quicker with each letter caught on the word (`LETTERS`), so a long word gathers speed.
  - When the last slot fills, the word is correct: the TV's win, the robot's Correct moment, the gears and, when it is clean, its sticker. Then the dome is "next".
- **A wrong letter:** he bumps the block, it flashes red, and no letter goes in. It is a wrong check exactly as in classic (bulbs.js `afterCheck` and `missKind`): one bulb off and one of the word's own misses. Then the same three letters come again, the lanes shuffled.
  - On the word's second miss he remembers that letter: its block glows amber on every row until it is caught (then the next letters are the kid's again), and he points at it.
  - On the third miss, or when the round's last bulb goes off, he slides himself into the right lane and catches it, and the word's other missing letters fly into their slots: the word is revealed (missed).
- **Nobody steering:** a row that reaches him at a wrong letter with no tap since it appeared counts as no answer. He bumps softly, no bulb goes off and no miss counts, and the same letters come again, waiting at the right edge until the kid taps a lane. At the right letter with no tap, he catches it.
- There is no lever, no check press (the dome stays unlit until the word is spelled or revealed) and no boosts. The speaker plays the word on every stage, as ever. The tutorial word stays classic.

**Its words.** M8's table says "the round's, solved words first".
- A letters round takes the round's words exactly as classic does (round.js `pickRound`), so it moves the stage on like any spelling round.
- It plays the words the kid has already solved first, and the new ones after (round.js `solvedFirst`). So the kid learns the speed on words they have spelled before.
- The struggle swap (B-220) works as in classic.

### B-260 Runner letters mode: the letter rows and the catching (pure)
- why: the game's logic, tested on its own before any screen (ROADMAP "Later": M8d; M8's table), as the runner's gates mode (B-238) and the sorting bins (B-256) were.
- acceptance:
  - New pure module `letterrun.js` (no DOM, no storage, no module state). It imports runner.js's clock and steering (`rowAt`, `passAt`, `holdRow`, `resumeRow`, `startRow`, `steer`, `nextRow`, `RUN`) and does not change how gates mode plays.
  - `LETTERS` is one table of starting values, logged in DECISIONS:
    - `approachMs` 3600: a letter row's trip from the track's right edge to him, for the word's first letter to catch;
    - `stepMs` 150: that much quicker for each letter the kid has caught on the word;
    - `minMs` 2700: never quicker than that. `letterMs(caught)` is the larger of `minMs` and `approachMs` − `stepMs` × `caught`;
    - `catchGapMs` 500: from a caught letter to the next letter's row rolling in, the time the caught row takes to roll off (runnerview.js `TRACK.exitMs`), so one row is on the track at a time. After a wrong or idle pass the gap is `RUN.gapMs` (900), as in gates mode.
  - runner.js `rowMs(row)` returns the row's own `ms` when it carries a positive number (a letters row does), else the gates formula as today. runner.js `nextRow` keeps the row's `ms`. `RunnerTests` pass unchanged.
  - `letterRow(word, index, rand)` returns `{ words, right }`, one letter per lane (top first): the letter of slot `index`, and two other letters, never it and never the same one twice:
    - one of its `CONFUSIONS` partners, when it has one (at random when it has two: `c` has k and s);
    - a later letter of the word that is not it, the nearest after it first; else an earlier one (the order test);
    - a random letter for each place still empty.
    - The lanes are random; `right` is the lane of the slot's letter. The same `rand` gives the same row.
  - `lettersWord(entry, stage, newId, rand, lane = 1)`: the word as `state.current`.
    - It has every field of round.js `makeWord`'s that shared code reads (word, image, audio, break, tray, placed, status, `misses`, `filledOnce`, boosts, the B-231 fields; null, false or 0 where this game has none, as runner.js `runnerWord`).
    - On stage 1 (`givenFirst`) its first letter is a locked given block in its slot, as in screw.js `boardWord`. There are no extra letters on any stage.
    - It adds: `letters: true`; `lane`, `steered` and `tileIds`, as in runner.js `runnerWord`; `row`, the first empty slot's letter row (`letterRow`) with `ms` `letterMs(0)`, not started; `hint` false.
  - Transitions, each returning a new word and never changing the one given:
    - `catchPass(current)` returns `{ kind: 'right' | 'spelled' | 'wrong' | 'idle' | 'none', current }`, with its row `passed`:
      - `right`: his lane is the row's right one. Its letter goes into the first empty slot, as a locked block of the slot's tile id. `hint` becomes false, and the status stays 'playing';
      - `spelled`: as `right`, and that was the last empty slot. The status is left to main.js, which settles the word correct (as runner.js `pass` does);
      - `wrong`: another lane, and `steered`. The status becomes 'wrong', and nothing is placed;
      - `idle`: another lane, and not `steered`. Nothing is counted;
      - `none`: the word is answered, or its row has not started, waits or has passed.
    - `letterNext(current, now, rand, { wait })` returns the next row, with `seq` one more, status 'playing' and `steered` false.
      - After a right pass it is a new row for the next empty slot (`letterRow`, its `ms` from `letterMs` of the letters caught so far).
      - After a wrong or idle pass it is the same letters with the lanes shuffled (runner.js `nextRow`).
      - It starts rolling at `now`, or with `wait` it waits at the right edge for a tap. `hint` is kept.
    - `hintLetter(current)`: `hint` true. A catch clears it.
    - `revealLetters(current)`: his lane is the row's right one, every empty slot is filled with its letter, locked, and the status is 'revealed'.
  - round.js `solvedFirst(words, solved)` returns the round's words with those in `solved` first, each group in the order it had. It is pure and returns a new array.
  - Tests through `node` (`LetterRunTests`):
    - every word of `static/data/*.json`, on every stage, over 50 seeds:
      - the word, spelled through `catchPass` and `letterNext` row by row, ends `spelled` with every slot right;
      - every row holds three different letters, with the next slot's letter at `right`;
      - a confusion partner is on the row whenever the letter has one;
      - a later letter of the word is on the row whenever the word has one that differs;
      - the same seed gives the same row;
    - `letterMs`, and the clock with a row's own `ms` (`rowMs`, `rowAt`, `passAt`, a hold and a resume, a waiting row);
    - stage 1's given letter, and its first row for the second slot;
    - `catchPass` per kind; `letterNext` after each kind and with `wait`; `hintLetter`, cleared by a catch; `revealLetters`;
    - the word's shape against `makeWord`'s; no transition changes the word it is given;
    - `solvedFirst`;
    - purity; nothing imports `letterrun.js` yet.
  - Docs: PROGRESSION.md "Games" gets "**The runner, letters mode**" (the rules as in M8d above, with `LETTERS`). CLAUDE.md gets a `letterrun.js` bullet, and the runner.js bullet's `rowMs` (a row's own `ms`) and `nextRow` (it keeps it) and the round.js bullet's `solvedFirst`.
  - No screen change: screenshots are not needed beyond the checklist's `play-empty.png` and `runner-start.png`, unchanged.
- status: done: https://github.com/kadmon76/flip/pull/162

### B-261 Runner letters mode on the play screen
- why: the kid plays it (ROADMAP "Later": M8d; M8's table, stage 5's game).
- needs: B-260.
- acceptance:
  - **The table.**
    - games.js `GAMES` gets `{ id: 'letters', unlockStage: 5, spelling: true, words: 'round' }`, and `NO_BOOSTS` gets `'letters'`.
    - `pickGame` needs no change: the letters mode is one more spelling game besides classic (`OTHER_SHARE`, never the same one as the round before).
    - The letters icon for the shelf and the crate, drawn in code (gameicons.js `ICONS.letters`): the runner's gate with a blank cream letter block hanging in it in place of the sign, and two cream speed dashes trailing behind it; no letters.
  - **The round.** main.js `startRound`, on `'letters'`, orders the round's words with round.js `solvedFirst` (progress.js `solved` of the round's theme).
  - **The slot.** main.js `PLAYS.letters`:
    - `word` from letterrun.js `lettersWord` (seeded per word, his lane carried from the word before, as `runnerPlayWord`); its taps are `lane`, `swipe` (also the arrow keys), `speak` and `dome` (as next only).
    - The row's timers are the runner's (`armRun`, `onRunAway`; the first row `RUN.leadMs` after the picture's lock), keyed on the round's game. A pass goes through letterrun.js `catchPass`:
      - `right`: the letter goes in, and the next row comes `LETTERS.catchGapMs` later (`letterNext`);
      - `spelled`: the word settles correct through `settle`. It is clean when it has no miss (gears.js `isClean`). It is a spelling game's result, so it earns its sticker when clean and counts toward the stage;
      - `wrong`: classic's wrong check (bulbs.js `afterCheck`, `missKind`, the result through `settle`), with `hintLetter` on the second miss and `revealLetters` on the third or on the last bulb, in the same setState; then the same letters come `RUN.gapMs` later;
      - `idle`: nothing is counted, and the same letters wait at the edge (`wait`), unless the kid tapped a lane since, as in gates mode.
    - It has no `keepsWords`: the struggle swap works as in classic.
  - **The screen.**
    - The runner's track and the robot on it are as in gates mode. game.css's runner rules apply on both games (`body:is([data-game="runner"], [data-game="letters"])`), and runnerview.js and runnerfx.js draw on a letters round too.
    - On a letters word the gates carry one letter each: a cream clay letter block (the bench's block look, 44px, Andika Bold 30px, `--ink`, its contact shadow) hanging from the gate's brass bar in place of the sign. The gate is as narrow as the block allows.
    - The gates take their classes as the signs do (runnerview.js `signsOf`): the caught one `is-right` (its bar teal), a wrong one `is-wrong` (the block `--error` red), the hinted one `is-hint` (an amber glow), the revealed one `is-revealed`.
    - card.js shows a letters word's slots from the start (the runner's hidden slots are gates mode's: a word with `row` and no `letters`). Its caught letters are cream locked blocks, and stage 1's given letter is brass, as in classic.
    - The next empty slot gets `is-next`: an amber ring pulsing on the dome's 1.2 s (steady under reduced motion).
    - Plain motion only in this item: the rows roll, he slides, a caught letter is in its slot, a wrong block flashes red and the hint glows. B-262 adds the feel.
  - **The robot.** character.js `GAME_MOMENTS.letters` plays the runner's moments (`runnerMoments`) where they mean the same:
    - round start; the picture, with its Hebrew guess (it says what the word means, not how it is spelt); correct; 3 in a row; a wrong check; the reveal; the dome nudge; Runner bump; Runner lane; and Gate hint on the hinted letter's rows.
    - He gets one new moment, `letterCaught` (a letter caught, the word not spelled yet): rest pose, his eyes up at the slot it goes into, then ahead (as Bolt placed).
    - No new lines.
  - Tests through `node`:
    - `GAMES` (letters at 5, a spelling game) and `NO_BOOSTS`;
    - `startRound` on letters: `solvedFirst`;
    - `PLAYS.letters` and `GAME_MOMENTS.letters` are wired;
    - with a fake clock:
      - the first row comes `leadMs` after the lock;
      - a right pass places one letter, and the next row comes `catchGapMs` later at `letterMs`'s speed;
      - the last letter settles the word correct, clean, with its gears and its sticker, counted toward the stage;
      - a wrong pass costs a bulb and a miss and brings the same letters again;
      - the second miss brings the hint on that letter, gone once it is caught; the third brings the reveal; the last bulb brings the reveal and the round's end;
      - an idle pass costs nothing, and the next row waits for a tap;
      - a hidden page holds the row;
    - card.js shows the slots and `is-next` on a letters word, and none on a gates word until it is answered;
    - runnerview.js's letter gates, with a stand-in DOM.
  - Docs:
    - PROGRESSION.md "Games": the letters mode built, and the table's line.
    - DESIGN.md: the runner's Exception line gains the letters mode's gates (a letter block on each) and its icon; "Controls and states" (the dome on a letters word); "Feedback" (the next slot's ring).
    - CHARACTER.md: "Presence on the play screen" (his moments in a letters round) and a Letter caught row.
    - CLAUDE.md: the games.js row; `PLAYS.letters`; the runnerview.js and card.js bullets; screens.js's `data-game` hook; `letterCaught`.
  - Screenshots at 360x740:
    - `letters-start.png`: the first row rolling in, the empty slots, the first slot's ring;
    - `letters-steer.png`: after a tap on another lane;
    - `letters-caught.png`: two letters in, the third's row coming, the ring on the third slot;
    - `letters-wrong.png`: a red block, a bulb off;
    - `letters-hint.png`: the right block glowing amber, the robot pointing;
    - `letters-reveal.png`;
    - `letters-spelled.png`: every slot filled, the dome next;
    - `letters-stage1.png`: the given first letter in brass, the first row for the second slot;
    - `letters-long.png`: a 9–10 letter word in two rail rows, its lanes at least 56px tall (measured);
    - `letters-640.png` at 360x640, its pan (if any) next to classic's in DECISIONS.
    - Checklist passes; `play-empty.png` (classic), `runner-start.png` (gates mode), `screw-start.png` and `sort-start.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/163

### B-262 Runner letters mode: the feel
- why: catching letters at speed should feel like a run that gathers pace, and every outcome should read at a glance with the sound off too (ROADMAP "Later": M8d; M8b's "must play without sound").
- needs: B-261.
- acceptance:
  - runnerfx.js on a letters word (its `RUNFX`, starting values):
    - **A caught letter:** the gate's bar flashes teal and he zips through (12px forward and back, as on a right pass). The block leaves the gate and flies into its slot (motion.js `flyIn`, 300 ms), snapping in with `back.out(1.4)` (200 ms, a block into a slot). The slot opens as it sets off, and the gate flips up empty (200 ms). No sparks per letter.
    - **The word spelled:** as the last letter lands, the runner's ring of 8 cream and teal sparks bursts round the last slot; then the slots pulse (celebrate.js waits for the last letter's landing, as it waits for runnerfx.js `lettersLand`).
    - **The pace:** the dashes and the puffs run at the row's speed, so they quicken as the rows do. He leans into the run, turned toward the oncoming rows, more as they quicken (0° at `approachMs`, 6° at `minMs`; `leanOf(ms)`), on his inner layer, as his lane lean is.
    - **The next slot:** its ring moves on as each letter lands.
    - **A wrong letter:** the runner's wrong pass: he bumps and bounces back 14px, the block shakes ±4px and flashes red, the gate flips up, and the bulb fizzles.
    - **Nobody steered:** the runner's soft bump.
    - **The hint:** the right block's amber glow pulses on the dome's 1.2 s (`--run-hint`).
    - **The reveal:** the runner's bump and slide into the right lane, then a 300 ms pause. He catches the row's letter in amber, then the word's other empty slots fill one after another, each letter flying in from the gate's place (the reveal's fly-in, 120 ms stagger).
    - **Reduced motion:** as the runner's (no lean, zip, bounce, shake or sparks; the flight and the snap become fades; the ring and the hint glow are steady). The rows still roll.
    - What it adds is a `runner-temp` and goes when its motion ends or the word changes. While one is in the scene, game.css clips `#screen-play`.
  - audio.js (`RUNNER_SFX`, the runner's gain, kept in `live` as 'runner'):
    - the right sign's click, a major-scale step higher for each letter caught on the word, up to an octave, then held there (`catchSteps`);
    - the clack (B-246's) as each letter lands in its slot;
    - the runner's clang, thud, whoosh and whirr, as in gates mode.
    - The win's chime comes with the TV's win, as ever.
  - character.js: `letterCaught` gets its timing: his glance up at the slot as the block lands, then rest at 600 ms. Poses only, no lines.
  - Without sound, every outcome still shows: a caught letter by the teal bar and the block landing in its slot; a wrong one by the red block, the bump and the bulb; the hint by the amber glow; the reveal by his own steering and the letters flying in; the pace by the dashes and his lean. Nothing reads the mute.
  - Tests through `node`:
    - the motion's numbers in one table (`RUNFX`'s letters entries) and `leanOf`;
    - runnerfx.js plays each one-shot once per transition on a letters word, and not on a re-render (a stand-in DOM);
    - the sounds' schedule per kind of pass, and `catchSteps`;
    - `letterCaught`'s timing.
  - Docs: DESIGN.md "Runner" (the letters mode's lines: the catch, the pace, the reveal, the sounds) and "Sound"; CHARACTER.md the Letter caught row's timing; CLAUDE.md the runnerfx.js and audio.js bullets.
  - Screenshots at 360x740 (frames during the motion, their times in DECISIONS):
    - `letters-fly.png`: a letter mid-flight to its slot, the gate flipping up;
    - `letters-bump.png`: the red block, his bounce;
    - `letters-fast.png`: late in a long word, the rows at `minMs`, his lean;
    - `letters-spelled-sparks.png`;
    - `letters-reveal-fly.png`: the reveal's letters flying in;
    - `letters-muted.png`: a catch with the mute on;
    - `letters-reduced.png`;
    - the page's scroll size during a flight and during the reveal, read on every frame, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/166

### B-263 The letters mode's first time
- why: the kids can't read instructions, so the first letters round must show what to do without words, as the other games' do (B-237, B-241, B-259).
- needs: B-261, B-259 (it adds to the demos B-259 extends).
- acceptance:
  - **The demo.** A player's first letters round plays a ghost-mitten demo on its first word (coach.js's mitten; once per player: newgame.js `DEMOS` gets `'letters'`).
    - Each of the demo word's first `LETTERS.demoRows` letter rows (2, a starting value added to B-260's table) waits at the right edge (`wait`) until the kid taps a lane. While one waits, the mitten fades in with its fingertip on the right letter's block and taps it on a loop (`COACH.run`'s numbers), as on the runner's demo.
    - Its taps only show: the kid's own tap steers him and starts the row. From the third row on, the rows roll.
    - The robot points at the right letter's gate meanwhile (Runner demo, his tutorial point, aimed as Gate hint).
    - No bulb goes off on that word's first wrong pass (newgame.js `freeMiss`, bulbs.js `afterCheck`).
    - Reduced motion: the mitten stays still on the block, fading in and out.
  - **The new-game moment.** The letters crate is B-237's, with the letters icon (B-261). This item checks that it plays once, after the stage 4 boss's part when both come together, and that the sealed crate on station 5's bulb (B-244, newgame.js `nextGame`) holds it while stage 4's boss waits.
  - **The shelf** holds the five icons (classic, the runner, the screw puzzle, the bins, the letters mode) inside the safe area at 360 and 480 wide, with room for a sixth (merge sorting, later) at their 32px (measured; DECISIONS).
  - Pure parts, tested through `node`:
    - `lettersCoach(state)`: `{ kind: 'tap', lane }` while the demo word's row waits at the right edge on one of its first `demoRows` rows, else null;
    - coach.js `DEMO_STEPS.letters`;
    - the demo's waiting rows (main.js: `letterNext` with `wait` on the demo word's first `demoRows` rows);
    - once per player; the free first miss; the robot's demo point on a letters word.
  - Docs: DESIGN.md "Tutorial" (the letters demo's line); CHARACTER.md the Runner demo row (the letters mode too); CLAUDE.md the coach.js and newgame.js bullets.
  - Screenshots at 360x740:
    - `letters-crate.png`: the crate opening with the letters icon;
    - `letters-sealed.png`: the stage map with stage 4's boss waiting and the sealed crate on station 5's bulb;
    - `letters-shelf.png`: the shelf with the five icons;
    - `letters-demo.png`: the first row waiting, the mitten on the right block, the robot pointing;
    - `letters-demo-2.png`: the first letter in its slot, the second row waiting with the mitten on it.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/167

## M8e — Merge sorting (ROADMAP.md)
Planned by Claude on 2026-12-25 (ROADMAP.md). M9, the music machine, comes first in the roadmap's order, but it still waits for its carousel mock and sounds (issue #131). M8a, M8b, M10, M11, M8c and M8d are in the backlog (M8d's B-262 and B-263 are still open). The next milestone of ROADMAP's "Later" is the other three theme machines, but they are M9's engine with a new look and new sounds, so they wait with M9, and issue #164 asks for their mocks and sounds. So this is merge sorting, the game M8's table opens with the long stage: "same-theme word cards merge into crates, crates into the full bin", reading for meaning, on the player's solved words across themes. It is the last game of M8's table and serves the roadmap's first goal, variety. Like the sorting bins, it is a recognition game (`spelling: false`): its words earn gears, bulbs and stars as in any round, but they do not count toward clearing a stage and earn no sticker (B-233). Everything is drawn and made in code, and it reuses the sorting bins' card, crate and sounds. No content, no asset, no new dependency. Values marked "starting value" go in DECISIONS; the human tunes them after playtests.

**The game.** The play scene stays: the TV, the plate with the bulbs and the counter, the rail (empty: there are no slots), and the console with the robot behind it, the speaker and the dome.
- **The board** fills the bench's place. It has five places: two rows of two over the robot's head, and a fifth at the bottom right, beside his head. His corner at the bottom left stays empty, so at rest nothing covers him (as the screw board's corner, B-248).
- **The cards:** the round's five words, each on a card in the sorting card's look (a cream enamel sign 46px tall, a brass border, two rivets, the word in Andika Bold, `--ink`), dealt at random into the five places. Three come from the round's theme and two from another theme. There are no pictures: the TV is off until a word is answered, because a picture would give the theme away.
- **Merging:** the kid drags a card onto another card of the same theme, and they join.
  - Two cards make a crate: an open wooden crate (the sorting bin's wood and brass corners, no label), both cards standing in it, the newest in front and the other raised behind it, so both words show.
  - A crate is dragged like a card. A card dropped on a crate of its theme joins it, and so does a crate dropped on a card.
  - A pile that holds every card of its theme on the board (3 for the round's theme, 2 for the other) is **the full bin**: its label plate comes on with its theme's picture (the theme card's, as the sorting bins' labels), its lamp lights teal, and it takes no more drags.
  - A pile let go anywhere else slides back to its place, and that counts as nothing.
- **A right join answers** each card in it that had no answer yet: the dragged card, or the card a crate was dropped on, and on two loose cards both.
  - The TV tunes in to the answered word's picture (on two loose cards, the dragged one's). At the lock the word is correct: the TV's win, the robot's Correct moment (he says the word, and on two loose cards the other card's word after it) and the gears.
  - The board stays live: the kid can join again at once, and a new answer cuts what is playing, as a new word does.
- **A wrong join** (another theme): the dragged pile springs back to its place, and both piles flash red. It is a wrong check, as in classic (bulbs.js `afterCheck`): one bulb off, and one miss for the loose card in it (the dragged one when both are loose). Two crates, or a crate dropped on a full bin, cost the bulb only: their words are answered already.
  - On a card's second miss it glows amber with a pile of its theme (his hint), and the robot points at that pile.
  - On its third miss, or when the round's last bulb goes off, the card flies onto that pile by itself and its word is revealed (missed). When the last bulb goes off the board stops, and the cards not joined yet are words not reached (B-231): they get no result.
- **Hearing:** a tap on a card or a crate says its front card's word, the way the speaker plays the word. The speaker plays the word on the TV (it shows its cap before the first answer). This keeps PROGRESSION.md "Principles": the word is always hearable.
- There is no lever (it is hidden), no check press and no boosts (the boost button is disabled). The dome stays unlit while the board plays. It is "next" once both bins are full, or once the round's last bulb has gone off, and that press ends the round.
- The robot's Picture shown moment and its Hebrew guess are left out, as in the sorting bins: the TV comes on only with an answer, and that lock brings Correct.

**Its words.**
- A theme can play when it has a sorting bin (sort.js `binThemes`: at least 3 solved words that its data still has). The game plays only with at least 2 such themes, as the sorting bins do; until then games.js `playable` leaves it out.
- Its crate (B-237) comes once the game is both unlocked (the long stage open in any theme) and playable.
- A merge round needs the round's theme among those themes. When it is not, that round is classic, as a sorting round falls back.
- The round's five cards: 3 random solved words of the round's theme, and 2 of one other such theme, picked at random. No word comes twice.
- A word joined wrong is a miss of its own theme (missed.js by the result's `theme`, as the sorting bins'). A word joined right stays missed if it was (B-233).
- There is no struggle swap: the cards are words the kid has already spelled.

### B-264 Merge sorting: the board, the piles and the joins (pure)
- why: the game's logic, tested on its own before any screen (ROADMAP "Later": merge sorting; M8's table), as the sorting bins' (B-256) and the letters mode's (B-260) were.
- acceptance:
  - New pure module `merge.js` (no DOM, no storage, no module state). It imports sort.js `binThemes` and `SORT`. `MERGE` is one table of starting values, logged in DECISIONS: `cards` [3, 2] (the round's theme's cards, then the other theme's) and `size` 5 (their sum; the board's places).
  - `mergeRound(progress, themes, theme, rand)` returns `{ themes: [theme, other], words: [{ word, theme }] }`, or null when sort.js `binThemes` has fewer than 2 themes or `theme` is not among them.
    - `other` is a random one of the other bin themes.
    - The words are `cards[0]` random solved words of `theme` and `cards[1]` of `other`, only words the theme's `words` still has, then shuffled. No word comes twice. The same `rand` gives the same round.
  - `makeBoard(words)` returns the round's board, `state.round.board`: `{ piles, misses, hint, answered, over }`.
    - `piles`: one `{ id, theme, cards: [word], place, full }` per word, in place `i` for word `i` (the view maps the places, B-265). `full` is true for a pile that holds every card of its theme on the board.
    - `misses`: per word, its own wrong joins. `hint`: the word whose hint shows, or null. `answered`: the words answered so far, in order. `over`: true once the board takes no more joins.
  - Pure helpers: `pileAt(board, place)`, `fullOf(board, pile)`, `done(board)` (every pile full), `partnerOf(board, word)` (the pile of the word's theme it should join: the biggest one other than its own, ties the lower place) and `roundEnds(board, lives)` (done, or no bulb left).
  - Transitions, each returning a new board and never changing the one given:
    - `join(board, from, to)` returns `{ kind: 'right' | 'wrong' | 'none', board, answered, missed, full }`.
      - `none`: `from` is `to`, either place is empty, `from` holds a full bin, or the board is `over`. Nothing changes.
      - `right` (the same theme): the piles become one in place `to` (the target's cards, then the dragged pile's, so the dragged pile's newest card is in front), and place `from` empties. `answered` lists the cards of the two piles that were loose (the dragged one first), and they join `board.answered`. `full` is true when the pile is now its theme's full bin. A join of the hinted card clears `hint`.
      - `wrong` (another theme): no pile moves. `missed` is the dragged pile's card when it is loose, else the target's when it is loose, else null; its `misses` count one more.
    - `hintOn(board, word)`: `hint` is the word.
    - `revealOf(board, word)`: as a right join of the word's pile onto `partnerOf(board, word)`, returning `{ board, answered }`.
    - `stop(board)`: `over` true.
  - `mergeWord(entry, theme, newId, { pair, status })`: the word on the TV as `state.current`. It has every field of round.js `makeWord`'s that shared code reads (as sort.js `sortWord`: an empty `tray`, `placed` slots that never fill, `misses`, `filledOnce`, boosts, the B-231 fields). It adds `merge: true`, `theme`, `held` false, `pair` (the other word a two-card join answered, or null) and its `status`.
  - `mergeWait(newId)`: the waiting turn before the board's first answer: `merge: true`, `held` true, no word.
  - Tests through `node` (`MergeTests`):
    - `mergeRound` over 50 seeds on stand-in progress: null below 2 bin themes and when the round's theme has none; otherwise 5 different solved words, 3 of the round's theme and 2 of one other; the same seed gives the same round;
    - over 50 seeds, every order of right joins of each theme's piles ends `done`, with two full piles, every word answered exactly once;
    - `full` at 3 and at 2; a full bin dragged is `none`;
    - `join` per kind, and `wrong`'s `missed` in each case (two loose cards, a crate on a card, a card on a crate, two crates, a crate on a full bin);
    - `partnerOf`, `hintOn` cleared by the hinted card's join, `revealOf` (its `answered` with a loose partner);
    - `stop` and `roundEnds`;
    - the word's shape against `makeWord`'s and `sortWord`'s;
    - no transition changes the board it is given; purity; nothing imports `merge.js` yet;
    - games.js `playable` on a stand-in merge row (`minThemes` 2, `perTheme` 3) agrees with `binThemes(p, themes).length >= 2`.
  - Docs: PROGRESSION.md "Games" gets "**Merge sorting**" (the rules as in M8e above, with `MERGE`). CLAUDE.md gets a `merge.js` bullet.
  - No screen change: screenshots are not needed beyond the checklist's `play-empty.png`, unchanged.
- status: done: https://github.com/kadmon76/flip/pull/168

### B-265 Merge sorting on the play screen
- why: the kid plays it (ROADMAP "Later": merge sorting; M8's table, the long stage's game).
- needs: B-264.
- acceptance:
  - **The table.**
    - games.js `GAMES` gets `{ id: 'merge', unlockStage: 'long', spelling: false, words: 'solved', minWords: 5, minThemes: 2, perTheme: 3 }` (`minThemes` and `perTheme` are sort.js `SORT`'s, `minWords` `MERGE.size`), and `NO_BOOSTS` gets `'merge'`.
    - `pickGame` needs no change: merge sorting is one more recognition game (`RECOGNITION_SHARE`, one of them at random, never two recognition rounds in a row).
    - newgame.js `newGames` and `nextGame` already count a game only once it is playable (B-257); a test checks it for `'merge'`.
    - The merge icon for the shelf and the crate, drawn in code (gameicons.js `ICONS.merge`): two blank cream cards, each with three ink dashes, tilted toward each other over a small open wooden crate with brass corners; no letters.
  - **The round.** main.js `startRound`, on `'merge'`:
    - calls merge.js `mergeRound(state.progress, state.themes, name, Math.random)`; null plays classic;
    - fetches the other theme's data and wins files as a sorting round's are (main.js `sortFiles`), so `state.data` and `state.wins` hold every card's entry; a file that cannot be fetched plays classic;
    - progress.js `record` and keys.js read the round's theme's own data (`round.themeData`), as in a sorting round;
    - `round.board` is `makeBoard`'s, and `current` is `mergeWait`'s.
  - **The slot.** main.js `PLAYS.merge`:
    - Its taps: `join` (a pile let go over another pile's place), `card` (a tap on a card or a crate: its front card's word, played as the speaker plays the word, the speaker lit meanwhile), `speak` (the word on the TV), and `dome` (as next only).
    - It has `keepsWords` (no struggle swap) and `over` (merge.js `roundEnds`, in place of bulbs.js `roundOver`).
    - **A right join:** the board in state at once, the answered words' results through `settle` (each with its `theme`, in `round.results` in the order the words are answered; clean when the word had no miss; `counts: false` from games.js `resultOf`, so gears but no sticker), and `current` the TV's word (`mergeWord` of the first answered word, with `pair`). The TV tunes in, and its lock brings the Correct moment and the cogs. `round.index` counts the words answered, and the plate's counter shows it over 5.
    - **A wrong join:** the path of classic's wrong check (bulbs.js `afterCheck`, `missKind` on the missed card's `misses`), in the same setState: `hintOn` on its second miss, `revealOf` on its third or on the last bulb (the TV tunes in to the revealed word, its result revealed at once), and `stop` on the last bulb. A wrong join with no loose card costs the bulb only, and on the last bulb it stops the board with nothing to reveal.
    - The dome is `next` once the board is `done` or stopped; its press ends the round through `onNext`. The words not joined get no result (B-231), unlike the screw puzzle's.
    - missed.js records each result under its own `theme` (B-257's `byTheme`).
  - **The TV.** While `current.held`, the TV is off (the lab screen's dark screen), as in a sorting round. tv.js plays the tune-in on each new answered word. audio.js `holdsPools` does not hold the pools for a held word. `wordFetches` asks for each card's clip under its own theme as the board is dealt (no Hebrew guess).
  - **His voice.** On a two-card join's Correct he says the TV's word, then `pair`'s (both the words' own clips, as his voice) and no line after them. Otherwise Correct plays as ever.
  - **The screen.** New `mergeview.js` (a subscriber, DOM cache only). New id: `merge-board` (DECISIONS; CLAUDE.md's list of ids). game.css on `body[data-game="merge"]` hides the bench's blocks and the lever and shows the board. card.js shows no slots on a merge word.
    - **The places** (starting values, `MERGEVIEW`): the board fills the bench's box from the rail's bottom to the console's top, 8px in from its sides. Two columns split its width (about 156px each at 360). Rows 1 and 2 share the height above the robot's head (the left column's bottom at least 82px over the bench's bottom, the sorting bins' `clear`). The fifth place is the right column's bottom, down to the bench's bottom. A pile stands on its place's bottom line, centred.
    - **A card:** the sorting card's look (sortview.js), as wide as its place less 8px, its word at sortview.js `cardFit`'s size for that width (26px down to 20px).
    - **A crate:** an open wooden crate (sortview.js's bin drawing: its back, the cards standing in it, its front), as wide as the card, its front 24px tall. Its cards stand in it, the newest in front, each one before it raised 24px behind it, so every word shows. Its lamp sits on its top right corner: dark; teal after a right join; red after a wrong one until the next join; amber with the hint, pulsing on the dome's 1.2 s.
    - **The full bin:** the crate with its cream label plate on its front holding its theme's picture (the theme card's `image`, 34px, rounded, as a sorting bin's label), its lamp teal. Its cards stand deeper in it, only their tops showing.
    - **The hint:** the hinted card and its partner pile glow amber (`--glow-amber`), pulsing together on the dome's 1.2 s.
    - Each pile is a GSAP Draggable (not a full bin), as drag.js's blocks are: picked up at 1.08 with the shadow (120 ms), the robot's eyes on it (character.js `followBlock`). While it is held over another pile's place, that pile lifts 3px with a cream edge glow (a drop cue that judges nothing). Let go with its centre over another pile's place, it calls `taps.onJoin(from, to)` (main.js `tap('join', ...)`); anywhere else it slides back to its place (200 ms). A press with no move is a tap: `taps.onCard(place)`. The drop rule `placeAt(x, y, places)` is pure and tested.
    - A wrong join's piles stay in their places. A right join's pile shows in the target's place, and the dragged pile's place empties.
    - Plain motion only in this item: piles show in their places, the lamps, the label and the glows by class, the slide back and the pick-up. B-266 adds the feel.
    - At 360x640 the rows shrink to the cards' least (a crate's back card raised 18px), and the page pans there no more than classic's 9–10 letter words do (93px; DESIGN checklist, B-248).
  - **The robot.** character.js `GAME_MOMENTS.merge` plays classic's moments where they mean the same: round start, a wrong check, his second-miss peek, the reveal, correct, 3 in a row, kid idle and wake, and the dome nudge.
    - Left out: Picture shown (and its Hebrew guess), Block placed, All slots filled and the press nudge.
    - On the hint, after his peek, he points at the partner pile (`mergeHint`: happy, eyebrows up, a small pop, his eyes and a pointing mitten on it, as Bin hint; rest at 1.6 s). A table per place (`MERGE_AIM`, as `BIN_AIM`) aims his finger within 15° of the pile's centre at 360x740 and 360x640, and a test places the finger.
    - No new lines.
  - The pick follows B-233: a recognition round 1 in 4, never two in a row, the runner, the bins or merge sorting at random among the recognition games the player has; from the long stage on, once playable. The tutorial word stays classic.
  - Tests through `node`:
    - `GAMES` (merge at `'long'`, `'solved'`, its numbers) and `NO_BOOSTS`;
    - `newGames` and `nextGame` wait until it is playable;
    - `PLAYS.merge` and `GAME_MOMENTS.merge` are wired;
    - `startRound` on merge: the board, the merged data, classic when the round's theme has no bin;
    - a right join: the results with `counts: false`, their `theme` and their gears, no sticker, two results on two loose cards, `current` the dragged card's word with `pair`;
    - a wrong join costs a bulb and the loose card's miss; two crates cost the bulb only; the second miss brings the hint; the third brings the reveal; the last bulb brings the reveal, stops the board, and the dome's press ends the round with no results for the cards not joined;
    - the dome is `next` once both bins are full, and not before;
    - missed.js records by theme; progress.js reads the round's own data;
    - `placeAt`, and the places at 360 and 480 wide (inside the bench's box, the left column's bottom clear of his head);
    - `MERGE_AIM`'s finger within 15° at 360x740 and 360x640;
    - the subscriber with a stand-in DOM: one pile per board pile, in its place; a crate with both words; a full bin with its label; nothing rebuilt on a re-render.
  - Docs:
    - PROGRESSION.md "Games": merge sorting built, and the table's line.
    - DESIGN.md: an Exception line (the board, its crates and full bins, and the merge icon, drawn in code); "Words on screen" (the cards' and the crates' words: the player's solved words of two themes); "Controls and states" (the dome on a merge round); "Layout" (the TV off until a word is answered).
    - CHARACTER.md: "Presence on the play screen" (his moments in a merge round) and a Merge hint row.
    - CLAUDE.md: a `mergeview.js` bullet; the new id; games.js's row; `PLAYS.merge`; tv.js's held picture; screens.js's `data-game` hook; the robot rule's "never covers a bench block" holds for the board's piles.
  - Screenshots at 360x740:
    - `merge-start.png`: five cards on the board, the TV off, his corner empty;
    - `merge-drag.png`: a card mid-drag over a card of its theme, that card lifted with its edge glow;
    - `merge-pair.png`: two cards joined in a crate, both words showing, the lamp teal, the TV with the dragged word's picture;
    - `merge-full.png`: a full bin with its theme's picture on its label, its lamp teal;
    - `merge-wrong.png`: both piles back in their places, red, a bulb off;
    - `merge-hint.png`: the card and its partner glowing amber, the robot pointing (after his pose has settled, DESIGN "Screenshots");
    - `merge-reveal.png`;
    - `merge-done.png`: both bins full, the dome next;
    - `merge-long.png`: a 10-letter word's card, and a crate holding it;
    - `merge-640.png` at 360x640, its pan next to classic's in DECISIONS.
    - Checklist passes; `play-empty.png` (classic), `runner-start.png`, `screw-start.png`, `sort-start.png` and `letters-start.png` unchanged.
- status: done: https://github.com/kadmon76/flip/pull/169

### B-266 Merge sorting: the feel
- why: joining cards should feel like packing real crates, and every outcome should read at a glance with the sound off too (ROADMAP "Later": merge sorting; the polish M10 gave the other games).
- needs: B-265.
- acceptance:
  - New `mergefx.js` (one-shot motion on transitions, Web Animations, render cache only), after mergeview.js. Starting values, one table (`MERGEFX`):
    - **The deal:** as the round starts the five cards drop onto their places one after another (each from 24px above, 240 ms, ease-out, a 4px bump, 80 ms apart), each with a soft paper slide.
    - **A right join:** the dragged pile glides onto the target (120 ms, ease-out).
      - Two cards: the crate rises round them from its place's bottom line (200 ms, `back.out(1.4)`) as the cards settle into it, the newest in front.
      - A card into a crate: it drops in (200 ms, ease-in), and the crate squashes (0.94 tall and 1.03 wide about its bottom, and back, 160 ms).
      - Then its lamp lights teal with a flare (600 ms, as a sorting bin's), six cream specks of dust puff from its lip, and a hollow wooden thunk sounds with the lamp's tick.
    - **A full bin:** after the join, the crate swells to 1.08 and back (300 ms), its label plate flips down into place with its theme's picture (rotateX, 200 ms), and a ring of 8 cream and teal sparks bursts from it; a bright ding.
    - **A wrong join:** the dragged pile dips onto the target (120 ms, ease-in) and springs back on an arc to its place (400 ms, `back.out(1.4)`, its top 30px up). The target rattles ±4° twice (300 ms), and both flash red twice (400 ms: a crate's lamp, a card's border `--error`). A softer thunk, the tick and the sorting bins' boing sound. The bulb fizzles (B-246).
    - **The hint:** the amber glow's pulse period is set on the board (`--merge-hint`, the dome's 1.2 s).
    - **The reveal:** after the wrong join's spring back, the card lifts by itself (14px, 1.08, 200 ms, ease-out), glows amber, and flies on an arc onto its partner (400 ms, ease-in-out, its top 48px up), then joins as on a right join, its lamp amber; the runner's whirr as it flies.
    - **Reduced motion:** fades only. The deal fades the cards in (200 ms). A join fades the dragged pile out (200 ms) and the joined pile in at the target (200 ms) as the lamp lights; a full bin's label fades in. A wrong join dims both piles to 0.35 and back (400 ms) with the red flash. The reveal glows the card amber, then fades it out and the pile in. No arc, bump, squash, rattle, dust or sparks; the lamps' light and flashes stay and the hint's glow is steady. The same sounds.
    - What flies is a copy (`merge-temp`), and the real pile is held hidden until its copy lands. Each copy goes when its motion ends or the board changes. While one is in the scene, game.css clips `#screen-play` (`overflow: clip`).
  - audio.js: the sorting bins' sounds (`SORT_SFX`'s slide, thunk, tick, boing and whirr, through `SORT_GAIN`, kept in `live` as `'sort'` so the mute stops them), called through `sortSound` with mergefx.js's plan, and one new sound in `SORT_SFX`: `fill`, a full bin's bright ding (three quick sine pings rising, about G5, C6 and E6, 60 ms apart, about 300 ms; starting values). `stopSortSound` on a new round or when the round is left. The win's chime comes with the TV's win, as ever.
  - character.js: one merge moment, poses only, no line (`GAME_MOMENTS.merge`): `boardIn`, as the cards are dealt (after his round-start wave): eyebrows up, his eyes sweeping the board place by place as if reading (the top row left to right, then the second, then the bottom right card), his head tilted 6°, his hands at rest; then rest at 1.6 s.
  - Without sound, every outcome still shows: the crate rising and the teal lamp, and the TV coming on; the label and the sparks of a full bin; the red flash, the spring back and the bulb; the amber glow; the card flying by itself.
  - Tests through `node`:
    - the motion's numbers in one table (`MERGEFX`) and its plan per kind (`fxPlan(prev, now, { reduced })`: `{ steps, sounds, length }`);
    - mergefx.js plays each one-shot once per transition and not on a re-render (a stand-in DOM);
    - the sounds' schedule per kind, and `fill` on a stand-in context;
    - `boardIn`.
  - Docs:
    - DESIGN.md: a "Merge sorting" section (the look and motion, the joins, the full bin, reduced motion, the sounds), and "Sound".
    - CHARACTER.md: a Board in row.
    - CLAUDE.md: the feedback.js bullet gains mergefx.js as one more place where one-shot motion starts; a mergefx.js bullet; audio.js's `fill`.
  - Screenshots at 360x740 (frames during the motion, their times in DECISIONS):
    - `merge-deal.png`: the cards mid-deal;
    - `merge-join.png`: the crate rising round two cards, the dust, the lamp teal;
    - `merge-fill.png`: a full bin's label flipping in, the sparks;
    - `merge-bounce.png`: the pile mid-arc back, the target rattling, both red;
    - `merge-reveal-fly.png`;
    - `merge-reduced.png`;
    - the page's scroll size during a bounce, a full bin's sparks and the reveal, read on every frame, stated.
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/171

### B-267 Merge sorting's first time
- why: the kids can't read instructions, so the first merge round must show what to do without words, as the other games' do (B-237, B-241, B-259, B-263).
- needs: B-265, B-263 (it adds to the demos B-263 extends).
- acceptance:
  - **The demo.** A player's first merge round plays a ghost-mitten demo (coach.js's mitten; once per player: newgame.js `DEMOS` gets `'merge'`).
    - Once the cards are dealt, the mitten fades in with its fingertip on a card of the other theme (the theme with 2 cards, so the join it shows fills a bin), presses, and carries a ghost copy of it (the card at 0.6, lifted to the pick-up's 1.08) onto the other card of that theme. It lets go, the ghost fades onto that card, and both fade. Then it starts over, on a loop (`COACH.merge`, starting values).
    - It loops until the kid's first join, right or wrong. While the kid holds a pile, the mitten and the ghost hide.
    - Its moves only show: the move would answer the words, so the kid makes it (DESIGN "Tutorial", B-241).
    - The robot points at the target card meanwhile (`mergeDemo`: after Board in, his tutorial point, aimed as Merge hint, his finger wagging; rest at 2.4 s).
    - `state.demo` holds until the kid's first join. No bulb goes off on the round's first wrong join (newgame.js `freeMiss`, bulbs.js `afterCheck`).
    - Reduced motion: the mitten shows still on the card, then still on the target with the ghost standing on it, fading in and out.
  - **The new-game moment.** The merge crate is B-237's, with the merge icon (B-265). This item checks that it plays once, after the stage 5 boss's part when both come together, and only once the game is playable; and that the sealed crate on the long station's bulb (B-244, newgame.js `nextGame`) holds it while stage 5's boss waits.
  - **The shelf** holds the six icons (classic, the runner, the screw puzzle, the bins, the letters mode, merge sorting) inside the safe area at 360 and 480 wide, at their 32px (measured; DECISIONS).
  - Pure parts, tested through `node`:
    - `mergeCoach(state)`: `{ kind: 'carry', from, to }` (the places of the demo's pair) while the demo round's board has no join yet, else null;
    - coach.js `DEMO_STEPS.merge` and the mitten's keyframes from the two places' boxes (`carryFrames`, as the sorting demo's);
    - once per player; the free first miss; `mergeDemo`.
  - Docs: DESIGN.md "Tutorial" (the merge demo's line); CHARACTER.md a Merge demo row; CLAUDE.md the coach.js and newgame.js bullets.
  - Screenshots at 360x740:
    - `merge-crate.png`: the crate opening with the merge icon;
    - `merge-sealed.png`: the stage map with stage 5's boss waiting and the sealed crate on the long station's bulb;
    - `merge-shelf.png`: the shelf with the six icons;
    - `merge-demo.png`: the mitten carrying the ghost card onto its partner, the robot pointing (after his pose has settled).
    - Checklist passes.
- status: done: https://github.com/kadmon76/flip/pull/172

## Later / not now
- Boss: show the kid once that a second tap calls a fake (the robot's ghost mitten taps a word card twice the first time a boss deals fakes); B-234 ships without it.
- Robot says the chunks of a broken word ("heli… copter!") while the brass joint glows; needs the new voice clips (B-213 ships without it).
- Picture peek: once the data carries `face`, the face peeks every 3–7s (B-221, B-222 leave it out; a win's second frame is B-228's, from the wins file's `frame`, e.g. the bat).
- Slow say boost (PROGRESSION.md): the robot says the word in parts; needs the new voice clips.
- Buy a new theme with gears (PROGRESSION.md "Build decisions"): once Food and Home are in the data; which themes are open from the start and the price are open questions.
- Kept letters draggable on later stages (PROGRESSION.md "Lever rule"); M4 locks them on every stage.
- Stage screens dressed as lab rooms or machine upgrades, and a real stage-cleared animation: a Claude Design session (human).
- Design bump: the overall look feels mellow and restrained; make it bolder across all screens, worked out in Claude Design first (human, 2026-10-15).
- Login and saving the sticker book to the DB (django.contrib.auth is already installed).
- Visual mascot on the sticker book screen (the theme screen, the stage map and the round end have him since B-243); character text lines on screens.
- Content in DB and generation pipeline (words, images in one cartoon style, TTS audio).
- PWA: `manifest.json` references icons that do not exist; icons and offline.
- Hebrew UI labels (RTL).
- Adaptive word selection (unmastered words return more often).
- `tools/shot.mjs` sometimes exits 1 with ENOTEMPTY while removing its temp profile after `Browser.close` (Chromium still flushing); the PNG is still written. Wait for process exit before `rmSync` or retry the removal.
- Fold `feedback.js` (B-109, wiggle) and `celebrate.js` (B-110, pulse/confetti/star pop) into one transition-keyed module once both PRs land; the CLAUDE.md lines added from issues #19 and #21 each claim the correct-check effects until then.
- Sticker book reachable from the round-end screen (B-112 puts the only "Stickers" button on the theme screen).
- TV picture: content images carry their own light square backdrop, so the word picture shows as a light card on the teal tube instead of the subject on teal as in v5; needs transparent-background pictures from the content pipeline.
- Wrong-box tint (from closed PR #18, B-109): boxes holding a wrong letter keep an error-colour tint until the kid next moves a block; main has the wiggle and the bulb flicker but no tint.
- Robot peek randomness (issue #34 B): PR #33 (B-115) peeks only after the wrong check that leaves one bulb lit, since B-231 the word's own second wrong check; CHARACTER.md "Peek" now also asks for a rare random peek after the first wrong check.
- Fold card.js's `renderCounter` onto `flaps.js` `renderFlaps` (same split-flap markup; left out of B-116 as a refactor).
- `console.png` has stray dark opaque pixels at its top-left and top-right corners that show as dark notches at both ends of the console's brass rail; needs a cleaned asset from the human (assets are read-only in M1).
- Upgrade the Linode's Python (3.8 today) so the server can follow newer Django; until then keep backend code 3.8-compatible (CLAUDE.md).
- `spelling_game` models have no migrations (warning on every deploy); add them before login and server-side sticker saving.
- A dome-aimed point pose for the robot's dome nudge (B-212 reuses `point`, turned 32° down, while the dome is ~13° down from his hand at 360); tune it on `design/reference/robot-puppet.html` with the human.
- `tools/shot.mjs`: a `--reduced-motion` flag (`Emulation.setEmulatedMedia`) and a `--step-timeout <ms>` option, so reduced-motion shots and long real-flow runs don't need a throwaway copy (B-210, B-211, B-212 used one).
- His `murmur` lines (a block placed, neutral, never a hint): not wired by B-224; needs a rule for how often, so they don't come with every block.
- His `reveal-close` lines (third miss, after the letters fly in): not wired by B-224, which plays `reveal-open` at the miss; needs a second line timed to the reveal's end.
- His `sticker` lines (a new sticker): not wired by B-224; no moment for a new sticker yet (it shows only on the round end).
- His `boost-slow` line (the slow say boost, before the slow word): not wired by B-224; waits for the slow say boost (above).
- Renaming or removing a player on the start screen (players and names, chat 2026-10-24): today a player can only be added.
- Tune B-226's starting values: with `TALK_GAP` 8 s and the dome nudge's first at 4 s (B-212), the dome nudge's `press` line is never heard after an answer (the answer's own line is still playing or ended under 8 s before; DECISIONS 2026-10-27).
- The robot's correct-check pump still plays 1 s after the check when the kid presses next during the win, over the next word's tune-in (B-227); drop his waiting steps on a new word.
- The silent loop (audio.js `keepAlive`, B-227) keeps playing while the page is hidden; pause it on `visibilitychange` and play it again at the next gesture, so iOS does not keep the game as Now Playing in the background.
- `zoom` (B-222) hangs at the top of the page, behind the header, for its beat since B-227 stopped clipping the subject; decide whether it keeps the screen's clip or peaks lower (words outside Animals keep it after B-228).
- A word's own win (B-228) peaks with B-227's warm flash and dot sparks, not the reference's amber ring, screen tint and 8 drawn star-sparks the human approved on the Word Win Preview page; decide whether per-word wins should use the reference's peak.
- Themes with no wins file (Food, Home, Transportation) get a 404 for `static/data/wins/<theme>.json` at every round start (B-228); a `wins` pointer in themes.json or a wins index, the next time content is edited, would drop the request.
- A word's own win's sounds (B-228) play on after the next-word tap cuts its picture mid-win; stop the `sfx` sources on a new word if that sounds wrong.
- WebP copies of the robot's puppet parts (`static/images/ui/robot/*.png`, 0.26 MB on every start; content, made by the human): B-229 left them PNG.
- Serve the static JS and CSS compressed on the Linode (0.57 MB as files, 0.18 MB gzipped): the largest part left of B-229's 1 MB and 3 s start targets (DECISIONS 2026-10-28).
- The hidden screens' images (the play screen's console, dome, lever, speaker and robot hands; the theme cards' pictures, about 0.3 MB) load with the start screen; load them once it is idle, for B-229's start targets.
- On a slow network a first visit's greeting is silent: B-229 fetches nothing before the page is idle, and the first tap often comes earlier.
- The robot has no moment of his own for the round's last bulb (a nervous peek) or for a spare bulb earned (B-231: his peek stays on the word's second miss, the spare pops in on the round end); both need a line pool.
- A round left with the back button keeps the spare bulbs it turned off (B-231 records spares only at the round end, as B-201 records nothing for a round left); decide whether leaving should cost them.
- His round-end line and key line play on over the theme screen when the kid taps "themes" during them (audio.js renderSound stops his voice only on a word key change, and the round end and the theme screen both have none); stop his voice on leaving the round end if that sounds wrong (B-230).
- Screw puzzle: a word spelled fast right after his second-miss letter settles (the TV's win) before his letter lands; main.js `settleSpelled` should wait for every running screw motion, not only the last tap's (B-236 review). Also drop screwview.js's unread `cup.dataset.count`.
- newgame.js `markMoment`/`markDemo` start from `load()`, not the record in state: where localStorage writes fail, a later mark drops a moment marked earlier in the session and the crate plays again (B-237 review).
- B-239: a player who reached stage 2 under B-236 and saw no stage map or round end before B-239 has no screw moment recorded and would lose the screw puzzle at stage 3; count `flip.lastgame.v1 === 'screw'` as given (B-237 review).
- Boss screen: clip `#screen-play` (or the boss's fx box) while the entrance, a pair's zap and the burst play; the page's scroll size reaches 375x777 at 360x740 (B-241's measure).
- Screw puzzle on short phones: size the board's rows (and the round's words) from the bench's height at round start, so a one-row round does not pan at 360x640 (B-248 pans 89–100px there to keep 48px bolt sites).
- Sorting bins: a wrong tap's bulb fizzle and the robot's Wrong check look come at the tap, 420 ms before the card dips into the bin (B-258 kept B-257's timing); time them to the dip.
- Runner gates mode: the right sign's ring of sparks (runnerfx.js `sparks`, B-240) uses `fill: 'both'` with its 80 ms delay, so its sparks stand on the sign before they burst; switch it to `'forwards'` (the sparks are already `opacity: 0` in game.css; B-262 review).
- Menu robot stays hidden on the stage map after a boss win's crate ends (his `.mr` loses `is-away` but his parts keep computed `visibility: hidden`; seen in B-263's letters-shelf.png; a stage map entered from the theme screen is fine).
