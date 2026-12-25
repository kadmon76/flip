# Flip — roadmap

The plan the backlog is written from. Owned by Claude (chat), on the
human's decision of 2026-12-12: Claude plans and makes the design, content
and wording calls; the human plays the preview and says "keep" or "change
this". BACKLOG.md holds the next few items in full; this file holds where
they come from.

## The goal
A kid of 9–10 who can't read English yet should want to come back to Flip
the next day, the way they come back to a real game, and learn English on
the way. The kids who tried it played a few rounds and stopped: every
round felt the same. So, in this order:
1. **Variety:** more than one game (M8), the first new one early (stage 2),
   when kids start to drift.
2. **A reward worth chasing:** the parts a boss wins build a machine the
   kid can play with (the music machine).
3. **Feel:** the polish a real game has (screen transitions, a stage-cleared
   moment, background music, sounds that fit the lab).
4. **Reasons to come back tomorrow:** the daily surprise box, a streak.

## Milestones, in build order
Each milestone is a few backlog items. One is in the backlog in full at a
time; the planner writes the next one's items when the backlog runs low
(see "Planning" below).

### M8a — Screw puzzle (in the backlog: B-235 to B-237)
The first new game. Letters are bolts on overlapping brass plates; the kid
unscrews them in the order that spells the word; a plate falls when its
last bolt is out and shows the bolts under it. Opens at stage 2 for now
(the runner, which M8's table puts there, comes later; then it moves to
stage 3). Includes a "new game" moment and a ghost-mitten demo the first
time, since the kids can't read instructions.

### M9 — The Animals music machine
The reward. The part a boss wins today drops into the console's window and
is gone. Instead:
- A **machine screen** per theme, reached from the stage map: the machine
  with an empty socket per stage, filled by the parts the kid has won; a
  part won flies into its socket right after the boss.
- **Animals first: the carousel band** (human, 2026-11-27/28): a fair
  carousel of the theme's animals; each part is a band member that adds a
  music layer when tapped (motor, drum, bellows, organ pipes, horn, bulb);
  Incredibox-style: animal performers loop their own parts, the kid builds
  the mix, it always sounds good (one key, one tempo, loops of the same
  length, started on the bar). Simple record and play buttons. No word
  voicing on the machine: it is a reward, not a lesson. Real animal sounds
  from ElevenLabs; music loops from ElevenLabs (Eleven Music) or made in
  code with Tone.js (approved 2026-11-28).
- The machine plays with only the parts won so far (fewer layers), so it is
  a reward from the first boss on, not only at the end.
- Claude (chat) commits the approved carousel mock to `design/reference/`
  and makes the sounds before this milestone's items are written.

### M8b — Runner, gates mode (in the backlog: B-238 to B-241)
The recognition game of stage 2: the robot runs a lane; a picture shows;
run through the gate with its word. Must play without sound (games are
often played silently in public). Then screw moves to stage 3.

### M10 — Polish pass (in the backlog: B-242 to B-246)
- Screens cross-fade (DESIGN "Motion", 200 ms) instead of switching.
- A real stage-cleared moment (the robot on the round end, the stage
  bulb, the part or the new game announced), no longer only a bulb pop.
- A background music loop for the menus, its own toggle, quiet under play.
- Game sounds that fit the lab in place of the prototype ones (made in
  code or ElevenLabs sound effects).
- The robot on the theme, round-end and stage screens (he is only on the
  play screen today).

### M11 — Coming back tomorrow (in the backlog: B-250 to B-255)
- The daily surprise box (approved 2026-11-02): once a day, a box on the
  theme screen opens to a small gift (gears, a spare bulb, a sticker, a
  decoration for the lab).
- Lab decorations bought with gears (approved 2026-11-02).
- A gentle streak (days played in a row) that never punishes a missed day
  beyond resetting the count.

### Later, in this order unless play says otherwise
M8c sorting bins (in the backlog: B-256 to B-259), M8d runner letters mode (in the backlog: B-260 to B-263), the other three theme machines
(Food Snack Oven, Transport Launch Garage, Home House Builder: same engine,
new look and sounds), M8e merge sorting (in the backlog: B-264 to B-267), login and server-saved progress.

## Planning (for the nightly run)
- When BACKLOG.md has fewer than 3 open items (no `status:` line), the run
  first writes the next items from the first milestone above that is not
  in the backlog yet, then builds as usual. Write them in BACKLOG.md's
  style: a milestone heading with its why, then small items (one PR, one
  sitting each) with `why:` and `acceptance:`, the next free B- numbers.
- Make the calls yourself: how things look, sound and move, the numbers
  (logged as starting values in DECISIONS), wording of robot lines, what
  goes in an item. Follow DESIGN.md, CHARACTER.md, PROGRESSION.md and the
  references in `design/reference/`. Log each real choice in DECISIONS.
- Ask the human (a question issue + Telegram) only for: spending money or
  credits, anything that deletes or resets a player's saved progress,
  dropping a decision recorded as the human's in DECISIONS or
  PROGRESSION.md, and a milestone whose prerequisite above (a reference
  mock, sounds, art) is missing. Otherwise decide, build, and let the
  human react on the preview.
- A milestone that needs content or assets the run can't make (art,
  ElevenLabs sounds) waits; skip to the next one and say so in the ping.

## How work ships
- Agent PRs target the `preview` branch and are merged into it
  automatically once the reviewer passes; preview.flip.yaronl.com follows
  `preview`. The human plays it and answers in chat or on issues. Only the
  human merges `preview` into `main` (the live game).
- Changes the human asks for after playing go to the top of the backlog
  as items of their own.
