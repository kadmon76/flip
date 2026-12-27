// coach.js — the first word's tutorial (human, 2026-10-24): on a
// player's first word ever (`state.tutorial`, main.js), a ghost mitten
// shows what to do, with no words: it carries a letter from the bench to
// the first empty slot, over and over, until the kid places a letter;
// then, once every slot is full, it taps the check dome until the kid
// does. The robot says his tutorial lines at those moments (character.js
// tutorialDrag, tutorialPress, tutorialDone). After the word the tutorial
// never comes back for that player (players.js markTutored).
//
// A new game's first-time demo (BACKLOG B-237, B-241, B-259, B-263, B-267;
// newgame.js needsDemo): on a player's first round of a game with a demo
// (newgame.js DEMOS), its first word (merge sorting's: its board until the
// kid's first join) (`state.demo`, main.js), the same
// ghost mitten shows the game. Its step is the round's game's (demoCoach,
// by `state.round.game`). The screw puzzle's (screwCoach, B-248, which
// redoes B-237's): it taps a plain bolt, which spins out to the cup, then
// the bolt of the word's first letter, which flies to its slot, then a
// later letter of the word, which goes to the tray, then the next letter,
// which goes in and snaps the tray's letter in after it, and then lets the
// kid go on (no step fills the word's last slot, screw.js demoTaps; the
// demo round serves a 4+ letter word first, screw.js demoFirst); its taps are real taps of the round's game (renderCoach's
// `onTap`, main.js onDemoTap), and a tap of the kid's first ends a step or
// the demo. The runner's (runnerCoach, B-241): the word's first row waits at
// the track's right edge (main.js onTuned, runner.js startRow's `wait`)
// and the mitten taps the right gate's lane, over and over, until the kid
// taps a lane; then the row runs. Its taps only show the kid where to tap
// (they are no taps of the game), so the kid's own tap is the one that
// moves him and starts the row; the robot points at the right gate
// meanwhile (character.js runnerDemo). The sorting bins' (sortCoach,
// BACKLOG B-259): once the card has slid onto the rail, the mitten picks
// up a ghost of it (the card at 0.6) and carries it down into the right
// bin, lets go, and the ghost sinks into the bin and fades; the mitten
// fades and comes back to the card, over and over, until the kid's first
// drop into a bin or tap on one. Its moves only show (one move would
// answer the word): the kid's own drop is the one that sorts the card;
// while the kid holds the card the mitten and the ghost hide (game.css,
// on the card's `is-moving`); the robot points at the right bin
// meanwhile (character.js sortDemo). The runner's letters mode's
// (lettersCoach, BACKLOG B-263): as on the runner, but on each of the
// word's first LETTERS.demoRows rows (letterrun.js; main.js onTuned and
// lettersNext make them wait at the right edge), the mitten tapping the
// right letter's block, over and over, until the kid taps a lane; its taps
// only show (one would catch the letter for the kid), and the robot points
// at that gate meanwhile (character.js runnerDemo). From the next row on
// the rows roll. Merge sorting's (mergeCoach, BACKLOG B-267): its demo is
// the round's board, not one word: once the cards are dealt (mergefx.js's
// `merge-` animations on the board's piles), the mitten picks up a ghost
// of a card of the theme with two cards on the board (so the join it shows
// fills a bin) and carries it onto the other card of that theme, lets go,
// and the ghost settles onto that card and fades; the mitten fades and
// comes back, over and over, until the kid's first join, right or wrong.
// Its moves only show (the join would answer the words): the kid's own
// join is the one that makes it; while the kid holds a pile the mitten and
// the ghost hide (game.css, on the pile's `is-moving`); the robot points at
// the target card meanwhile (character.js mergeDemo).
//
// The first time on the menu screens (BACKLOG B-255): the first time a
// player's day's box is ready (daily.js `boxes` 0), on the theme screen,
// the mitten taps the box, over and over, until the kid opens it
// (boxCoach); the first time a player is on the lab screen with something
// they can buy, it taps the cheapest one there twice, the preview and the
// buy, over and over, until the kid taps a decoration (labCoach; main.js
// onLabTap then notes it, lab.js afterCoach). Their taps only show: the
// gears and the choice are the kid's.
//
// coachStep, dragTarget, screwCoach, runnerCoach, sortCoach, lettersCoach,
// mergeCoach, demoCoach, boxCoach, labCoach, menuCoach, carryFrames,
// reachOf and turnAt are pure (no DOM), so character.js reads the same step
// for the robot and a Django test runs them through node.
// renderCoach is a subscriber; it
// never mutates state. Its DOM cache is the mitten (one fixed image on
// <body>) and the ghost card of the sorting demo and of merge sorting's
// (one fixed sign on <body>, BACKLOG B-259, B-267), and its render cache
// the step and target it last showed (and where the screw demo's mitten
// last pressed, and where the menu mitten was placed and what the sorting
// demo's or merge sorting demo's mitten was placed on, so they follow a
// scroll: followCoach), so a re-render in the same step does not restart
// the motion; neither is read to decide game logic.

import { free, spelled } from './screw.js';
import { boxState, clean as cleanDay } from './daily.js';
import { firstToBuy, clean as cleanLab } from './lab.js';
import { LETTERS } from './letterrun.js';
import { partnerOf } from './merge.js';

// The ghost mitten: the robot's pointing mitten (a puppet part), its
// fingertip at the target. Its numbers: shown this wide (CSS px), the
// fingertip's place in the image (fractions), its turn per step, one
// loop's length.
// The demo's numbers (BACKLOG B-237, starting values, DECISIONS
// 2026-12-13): ms before the mitten shows once the picture has locked
// (`lead`, it fades in `from` px off the bolt), its move to a bolt, its
// press (scaled to `scale`, as screwfx.js's tap), its lift after a tap
// (`release`, `lift` px up and left) and its rest there while the bolt
// spins out, before the next bolt; its fade when the demo is over (`out`);
// its turn.
// The runner's demo (BACKLOG B-241, starting values, DECISIONS
// 2026-12-14): once its row has slid in, the mitten comes as the screw
// demo's does (`demo.lead`, `demo.from`, `demo.move`) to its fingertip
// `inset` px inside the left edge of the right gate's sign, at its middle
// (pointing at the word, the hand over the lane before it, the word left
// readable), turned `turn`; then it taps there on a loop of `loop` ms, as
// the tutorial's taps at the dome (pressed to `demo.scale`, lifted
// `demo.lift` px). Reduced motion: still there, fading in and out on the
// tutorial's `loop.drag`. The runner's letters mode's demo (BACKLOG B-263)
// takes the same numbers, its fingertip `inset` px inside the left edge of
// the right gate's letter block, at its middle (the letter left readable).
// The first time on the menu screens (BACKLOG B-255, starting values,
// DECISIONS 2026-12-22): `wait` ms after its screen shows (the screen's
// fade, screens.js FADE, so it comes once the screen is clear), the mitten
// comes as the runner demo's does (`demo.lead`, `demo.move`; from `from`
// px off its target) to its fingertip on its target, turned `turn`: the
// day's box's centre (`box`, the mitten below left of it, coming from
// below right), then taps it on a loop of `loop` ms as the tutorial's taps
// at the dome; the middle of the drawing of the cheapest decoration on the
// lab's bench (`lab`, the mitten reaching down onto it from above, so it
// stays inside the frame over the leftmost column and leaves its price
// plate in sight; its fingertip `down` of the way down the drawing's box,
// as the drawings stand on its bottom; coming from above right), then taps
// it twice on a loop
// of `loop` ms, each tap pressed
// (to `demo.scale`, as the dome's, over `demo.press` ms) at `taps` ms into
// the loop and lifted `demo.lift` px between them (the second 900 ms after
// the first, more than labview.js RETAP_MS, so it reads as two taps and
// not a double tap), then rests. Reduced motion: still on its target, fading in
// and out on the tutorial's `loop.drag`.
// The sorting bins' demo (BACKLOG B-259, starting values, DECISIONS
// 2026-12-24): once the card has slid onto the rail (sortfx.js's slide,
// its `sort-` animations on #sort-card), each loop of `loop` ms: the
// mitten fades in (`fade` ms) with its fingertip `inset` px inside the
// card's left end, at its middle (pointing at the word from before it, the
// word left readable), turned `turn` (or, where that would carry it past
// the safe area's left edge, as over a far left bin, the least turn up to
// `steep` that keeps it in: turnAt, from `shape`, the mitten's visible
// part around its fingertip in px at `width`, measured from
// hand-point.png's alpha), lifted (`demo.lift`); it presses
// (`demo.press`, to `demo.scale`) and a ghost of the card (`ghost`, the
// card at 0.6) lifts off it to `lift` (the pick-up's 1.08); both go down to
// the right bin's mouth (`carry` ms, ease-in-out: the ghost centred over
// the bin, shrinking on the way to the bin's inside as a sorted card is,
// `fall` px over its place in the bin, as sortfx.js's card flies); the
// mitten lets go (`demo.release`, lifted again) as the ghost drops in
// (`drop` ms, ease-in: its bottom `sink` px under the lip, the part under
// the lip clipped, fading out); the mitten fades (`demo.out`) and
// rests until the loop comes round, back at the card. Reduced motion
// (`loop.drag`): the mitten still on the card, fading in and out, then
// still at the bin with the ghost standing in it, fading in and out.
// Merge sorting's demo (BACKLOG B-267, starting values, DECISIONS
// 2026-12-27): once the cards are dealt (mergefx.js's `merge-` animations
// on the board's piles), each loop of `merge.loop` ms, as the sorting
// demo's: the mitten fades in (`fade`) with its fingertip `inset` px inside
// the left end of the card it moves, at its middle, turned `turn` (or, over
// a card near the safe area's left edge, the left column's, the least turn
// up to `steep` that keeps it in: turnAt with this table); it presses and a
// ghost of the card (`ghost`, the card at 0.6) lifts off it to `lift` (the
// pick-up's 1.08); both go to the other card of its theme (`carry` ms,
// ease-in-out: the ghost centred over it, `over` px higher, still lifted,
// the fingertip on the same spot of the ghost); the mitten lets go
// (`demo.release`) as the ghost settles onto that card (`drop` ms, ease-in:
// down `over` px to its place and back to its size, fading out); the mitten
// fades (`demo.out`) and rests until the loop comes round. Reduced motion
// (`loop.drag`): the mitten still on the card, fading in and out, then
// still on the target with the ghost standing on it (`over` px higher),
// fading in and out.
export const COACH = {
    src: '/static/images/ui/robot/hand-point.png',
    width: 72,
    tip: [0.95, 0.42],
    shape: [-67, -17, 3, 23],
    turn: { drag: -40, press: 30 },
    loop: { drag: 2200, press: 1400 },
    demo: { lead: 450, from: [34, 46], move: 520, press: 170, release: 160, rest: 520, out: 260, lift: 10, scale: 0.88, turn: 30 },
    run: { inset: 6, turn: 12, loop: 1400 },
    sort: { inset: 14, turn: 30, steep: 90, fade: 300, carry: 900, drop: 300, loop: 2600, ghost: 0.6, lift: 1.08, sink: 8, fall: 26 },
    merge: { inset: 14, turn: 30, steep: 90, fade: 300, carry: 900, drop: 300, loop: 2600, ghost: 0.6, lift: 1.08, over: 28 },
    box: { wait: 200, turn: -40, from: [34, 46], loop: 1400 },
    lab: { wait: 200, turn: 90, from: [24, -40], down: 0.6, loop: 2600, taps: [320, 1220] },
};

// The tutorial's step for `state`: 'drag' (the word is on the TV, the kid
// has placed no letter yet), 'press' (every slot is full, the word not
// checked yet) or null (no tutorial, not on the play screen, the picture
// not tuned in yet, a letter placed but slots still empty, a wrong check
// waiting for a move, the word answered).
export function coachStep(state) {
    const current = state && state.current;
    if (!state || !state.tutorial || state.screen !== 'play' || !current || !current.word || !state.tuned) return null;
    if (current.status !== 'playing') return null;
    const placed = current.placed || [];
    if (placed.length && placed.every(Boolean)) return 'press';
    if (!placed.some((p) => p && !p.locked)) return 'drag';
    return null;
}

// Where the drag shows a letter going: the first empty slot and a bench
// tile holding that slot's right letter (not placed, not gone; the
// first such tile in tray order), else any free tile. Null when there is
// no empty slot or no free tile.
export function dragTarget(current) {
    if (!current || !current.word) return null;
    const index = (current.placed || []).findIndex((p) => !p);
    if (index === -1) return null;
    const free = (current.tray || []).filter((t) => !t.used && !t.gone);
    const tile = free.find((t) => t.letter === current.word[index]) || free[0];
    return tile ? { index, tileId: tile.id } : null;
}

// The screw puzzle's demo step for `state` (BACKLOG B-248, which redoes
// B-237's): the bolt the mitten taps next, `{ kind, bolt }`, or null (no
// demo, not on the play screen, not a screw word, the picture not tuned
// in yet, a tap on its way (`pressed`), the word not in play (spelled,
// answered or stuck), or the demo over). On the demo word, in order, each
// a free bolt, the first in the board's order: while the cup and the tray
// are empty and none of the word's letters is in, a plain bolt ('plain',
// to the cup); then its first letter ('letter', to its slot); then, with
// one letter in, the tray empty and none sent there yet, the letter after
// the next ('tray': a later letter of the word, to the tray; only when it
// is not the same letter as the next); then, with that letter alone in the
// tray, the next letter ('snap': it goes in, and the tray's letter snaps
// in after it). No step fills the word's last slot (screw.js demoTaps,
// DECISIONS 2026-12-19): the first letter only with 2 or more slots
// empty, the snap only with 3 or more (it fills two), so on a word with 3
// letters to place the demo stops with its letter in the tray and the
// kid's tap brings it in. The tray costs the demo word nothing (main.js
// onBolt, newgame.js freeMiss). screw.js makeBoard made the demo's board
// with those bolts free.
export function screwCoach(state) {
    const current = state && state.current;
    const board = state && state.round ? state.round.board : null;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.screw || !board || !state.tuned || state.pressed) return null;
    if (current.status !== 'playing' || spelled(current)) return null;
    const open = free(board);
    const bolt = (letter) => open.find((id) => board.bolts[id].letter === letter) || null;
    const step = (kind, id) => (id ? { kind, bolt: id } : null);
    const given = new Set((current.tray || []).filter((t) => t.given).map((t) => t.id));
    const placed = current.placed.filter((p) => p && !given.has(p.tileId)).length;
    const held = board.tray.filter((id) => id !== null);
    const next = current.placed.findIndex((p) => !p);
    const empty = current.placed.filter((p) => !p).length;
    const later = current.word[next + 1];
    const traySteps = !!later && later !== current.word[next];
    if (placed === 0 && !held.length) {
        if (!board.cup.length) {
            const plain = step('plain', bolt(null));
            if (plain) return plain;
        }
        return empty >= 2 ? step('letter', bolt(current.word[next])) : null;
    }
    if (placed === 1 && !held.length && !(current.trays > 0) && traySteps) return step('tray', bolt(later));
    if (placed === 1 && held.length === 1 && traySteps && empty >= 3 && board.bolts[held[0]].letter === later) return step('snap', bolt(current.word[next]));
    return null;
}

// The runner's demo step for `state` (BACKLOG B-241): `{ kind: 'tap',
// lane }`, the lane of the right gate the mitten taps, while the demo
// word's first row waits at the track's right edge for the kid's first
// tap; else null (no demo, not on the play screen, not a runner word of
// gates mode (a letters word's is lettersCoach's, BACKLOG B-263), the
// picture not tuned in yet, the row rolling (the kid tapped a lane, so
// the demo is over), a later row, or the word answered).
export function runnerCoach(state) {
    const current = state && state.current;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.row || current.letters || !state.tuned) return null;
    if (current.status !== 'playing') return null;
    const { row } = current;
    if (row.seq !== 1 || !row.waiting || row.passed) return null;
    return { kind: 'tap', lane: row.right };
}

// The sorting bins' demo step for `state` (BACKLOG B-259): `{ kind:
// 'carry', bin }`, the right bin (the card's theme, sort.js: a bin is a
// theme's name) the mitten carries the card's ghost into, while the demo
// word's card waits on the rail with no drop and no bin tapped yet; else
// null (no demo, not on the play screen, not a sorting word, the card in a
// bin (a right drop, or the reveal), a wrong drop or tap made (`tried`:
// the demo is over at the kid's first), the word answered, or a right bin
// that is not one of the word's bins).
export function sortCoach(state) {
    const current = state && state.current;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.sort) return null;
    if (current.status !== 'playing' || (current.bin !== null && current.bin !== undefined)) return null;
    if (Array.isArray(current.tried) && current.tried.length) return null;
    if (!Array.isArray(current.bins) || !current.bins.includes(current.theme)) return null;
    return { kind: 'carry', bin: current.theme };
}

// The runner's letters mode's demo step for `state` (BACKLOG B-263):
// `{ kind: 'tap', lane }`, the lane of the right letter's gate the mitten
// taps, while the demo word's row waits at the track's right edge for the
// kid's tap on one of its first LETTERS.demoRows rows (`seq` 1 up to it:
// the first one waits from the picture's lock, main.js onTuned, each later
// one from its coming, main.js lettersNext); else null (no demo, not on the
// play screen, not a letters word, the picture not tuned in yet, the row
// rolling (the kid tapped a lane: that row's demo is over), passed, a later
// row, which rolls, or the word answered).
export function lettersCoach(state) {
    const current = state && state.current;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.letters || !current.row || !state.tuned) return null;
    if (current.status !== 'playing') return null;
    const { row } = current;
    if (!Number.isInteger(row.seq) || row.seq < 1 || row.seq > LETTERS.demoRows || !row.waiting || row.passed) return null;
    return { kind: 'tap', lane: row.right };
}

// Merge sorting's demo step for `state` (BACKLOG B-267): `{ kind: 'carry',
// from, to }`, the places of the demo's pair, while the demo round's board
// has no join yet (state.demo, which main.js onJoin clears at the kid's
// first join, right or wrong); else null (no demo, not on the play screen,
// not a merge round's turn, no board, a join made, the board over). The
// pair is the two cards of the theme with the fewest cards on the board, 2
// or more (merge.js MERGE.cards: the other theme's two, so the join it
// shows fills a bin): `from` the later place of the two, `to` the pile its
// card should join (merge.js partnerOf: the earlier).
export function mergeCoach(state) {
    const current = state && state.current;
    const board = state && state.round ? state.round.board : null;
    if (!state || !state.demo || state.screen !== 'play' || !current || !current.merge || !board || !Array.isArray(board.piles)) return null;
    if (board.joins > 0 || board.over === true || (Array.isArray(board.answered) && board.answered.length)) return null;
    const piles = [...board.piles].sort((a, b) => a.place - b.place);
    if (!piles.every((p) => Array.isArray(p.cards) && p.cards.length === 1)) return null;
    const count = new Map();
    piles.forEach((p) => count.set(p.theme, (count.get(p.theme) || 0) + 1));
    let theme = null;
    for (const [t, n] of count) if (n >= 2 && (theme === null || n < count.get(theme))) theme = t;
    if (theme === null) return null;
    const from = piles.filter((p) => p.theme === theme).pop();
    const to = partnerOf(board, from.cards[0]);
    return to ? { kind: 'carry', from: from.place, to: to.place } : null;
}

// Each game's demo step (newgame.js DEMOS has their ids): the runner's,
// the screw puzzle's, the sorting bins', the runner's letters mode's and
// merge sorting's.
export const DEMO_STEPS = { runner: runnerCoach, screw: screwCoach, sort: sortCoach, letters: lettersCoach, merge: mergeCoach };

// The demo's step for `state`, by the round's game (`state.round.game`,
// DEMO_STEPS; BACKLOG B-241): null for a game with no demo, or with no
// step now.
export function demoCoach(state) {
    const game = state && state.round ? state.round.game : null;
    if (typeof game !== 'string' || !Object.prototype.hasOwnProperty.call(DEMO_STEPS, game)) return null;
    return DEMO_STEPS[game](state);
}

// The first box's step for `state` (BACKLOG B-255): `{ kind: 'box' }`
// while the theme screen shows a player's day's box ready for the first
// time (daily.js boxState 'ready' with `boxes` 0: none opened yet) and its
// opening is not playing; else null (once the kid opens it, `boxes` is 1).
export function boxCoach(state) {
    if (!state || state.screen !== 'theme' || state.dayGift || !state.daily) return null;
    if (cleanDay(state.daily).boxes !== 0 || boxState(state.daily, null) !== 'ready') return null;
    return { kind: 'box' };
}

// The lab bench's step for `state` (BACKLOG B-255): `{ kind: 'buy', id }`,
// the cheapest decoration the player can buy (lab.js firstToBuy), while the
// lab screen shows and the player has not had it (lab.js `coached`, set by
// the kid's first tap on a decoration while it shows); else null (nothing
// they can buy, or had).
export function labCoach(state) {
    if (!state || state.screen !== 'lab' || !state.lab) return null;
    if (cleanLab(state.lab).coached) return null;
    const id = firstToBuy(state.lab, state.gears);
    return id ? { kind: 'buy', id } : null;
}

// The menu screens' step for `state` (they are on different screens, so
// at most one): the first box's, else the lab bench's.
export function menuCoach(state) {
    return boxCoach(state) || labCoach(state);
}

// DOM cache: the mitten image, and the ghost card of the sorting demo and
// of merge sorting's (BACKLOG B-259, B-267). Render cache: the step and
// target it shows, and the point the demo's mitten last pressed (null when
// it is not showing), and the point the menu mitten was placed on with its
// step (null while it is not placed; BACKLOG B-255, followCoach), and what
// the carrying loop was placed from (null while it is not placed;
// followCoach): `{ kind: 'sort', x, y }`, the card's place on the rail
// (B-259), or `{ kind: 'merge', x, y }`, the board's top left (B-267).
let hand = null;
let ghost = null;
let shown = null;
let pressedAt = null;
let menuAt = null;
let carryAt = null;

function reducedMotion() {
    try {
        return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
        return false;
    }
}

function centre(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function mitten() {
    if (hand) return hand;
    hand = document.createElement('img');
    hand.className = 'coach-hand';
    hand.src = COACH.src;
    hand.alt = '';
    hand.setAttribute('aria-hidden', 'true');
    hand.style.width = `${COACH.width}px`;
    document.body.appendChild(hand);
    return hand;
}

// Place the mitten so its fingertip is at `at`, turned `turn` degrees.
function frame(at, turn, extra = '') {
    const w = COACH.width;
    const h = w * (118 / 203);
    const x = at.x - w * COACH.tip[0];
    const y = at.y - h * COACH.tip[1];
    return `translate(${x}px, ${y}px) rotate(${turn}deg) ${extra}`;
}

function stop() {
    menuAt = null;
    carryAt = null;
    if (ghost) {
        ghost.getAnimations().forEach((a) => a.cancel());
        ghost.style.opacity = '0';
        ghost.style.translate = '';
    }
    if (!hand) return;
    hand.getAnimations().forEach((a) => a.cancel());
    hand.style.opacity = '0';
    hand.style.translate = '';
}

// The screw demo's mitten (BACKLOG B-237, B-248) on bolt `step.bolt`: it fades in
// near it (or, after a tap, lifts, rests while that bolt spins out and
// moves over), presses it and then calls `onTap(step)`, once, if the step
// is still the one shown; then it lifts. Reduced motion: it shows at the
// bolt, still, for the same time, then taps.
function demoStep(step, key, onTap) {
    const head = document.querySelector(`#screw-panel .screw-bolt[data-bolt="${step.bolt}"] .bolt-head`);
    if (!head) {
        pressedAt = null;
        return;
    }
    const d = COACH.demo;
    const el = mitten();
    el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    const at = centre(head);
    const up = `translate(-${d.lift}px, -${d.lift}px)`;
    const down = `scale(${d.scale})`;
    const from = pressedAt;
    let frames;
    let duration;
    if (reducedMotion()) {
        el.style.transform = frame(at, d.turn);
        el.style.opacity = '0.95';
        frames = [{ opacity: from ? 0.95 : 0 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0.95 }];
        duration = (from ? d.release + d.rest : d.lead) + d.move + d.press;
    } else if (from) {
        duration = d.release + d.rest + d.move + d.press;
        const o = (ms) => ms / duration;
        frames = [
            { transform: frame(from, d.turn, down), opacity: 0.95, offset: 0 },
            { transform: frame(from, d.turn, up), opacity: 0.95, offset: o(d.release), easing: 'ease-out' },
            { transform: frame(from, d.turn, up), opacity: 0.95, offset: o(d.release + d.rest), easing: 'ease-in-out' },
            { transform: frame(at, d.turn, up), opacity: 0.95, offset: o(d.release + d.rest + d.move), easing: 'ease-in' },
            { transform: frame(at, d.turn, down), opacity: 0.95, offset: 1 },
        ];
    } else {
        duration = d.lead + d.move + d.press;
        const o = (ms) => ms / duration;
        const off = { x: at.x + d.from[0], y: at.y + d.from[1] };
        frames = [
            { transform: frame(off, d.turn, up), opacity: 0, offset: 0 },
            { transform: frame(off, d.turn, up), opacity: 0.95, offset: o(d.lead), easing: 'ease-in-out' },
            { transform: frame(at, d.turn, up), opacity: 0.95, offset: o(d.lead + d.move), easing: 'ease-in' },
            { transform: frame(at, d.turn, down), opacity: 0.95, offset: 1 },
        ];
    }
    pressedAt = at;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0.95';
    const run = el.animate(frames, { duration, fill: 'forwards' });
    run.finished.then(() => {
        if (shown !== key) return;
        onTap(step);
    }, () => {});
}

// The runner demo's mitten (BACKLOG B-241) on lane `step.lane`: once the
// row has slid in to the track's right edge (runnerview.js's entry on
// `.runner-row-in`), it fades in near the right gate's sign (on a letters
// word, BACKLOG B-263, its letter block), moves onto it and taps it, over
// and over (COACH.run), until the step is gone (the kid tapped a lane:
// demoOut). Its taps call nothing: they only show the kid where to tap.
// Reduced motion: still on the sign or the block, fading in and out.
function laneTap(step, key) {
    pressedAt = null;
    const gate = document.querySelector(`#runner-gates .runner-gate[data-lane="${step.lane}"]`);
    const el = mitten();
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0';
    if (!gate) return;
    const inner = gate.closest('.runner-row-in');
    const slid = inner ? inner.getAnimations().map((a) => a.finished.catch(() => {})) : [];
    Promise.all(slid).then(() => {
        if (shown !== key) return;
        const sign = gate.querySelector('.runner-sign') || gate.querySelector('.gate-block') || gate;
        const r = sign.getBoundingClientRect();
        const at = { x: r.left + COACH.run.inset, y: r.top + r.height / 2 };
        const d = COACH.demo;
        const t = COACH.run.turn;
        el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
        if (reducedMotion()) {
            el.style.transform = frame(at, t);
            el.style.opacity = '1';
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        const up = `translate(-${d.lift}px, -${d.lift}px)`;
        const down = `scale(${d.scale})`;
        const off = { x: at.x + d.from[0], y: at.y + d.from[1] };
        const duration = d.lead + d.move;
        const come = el.animate([
            { transform: frame(off, t, up), opacity: 0, offset: 0 },
            { transform: frame(off, t, up), opacity: 0.95, offset: d.lead / duration, easing: 'ease-in-out' },
            { transform: frame(at, t, up), opacity: 0.95, offset: 1 },
        ], { duration, fill: 'forwards' });
        come.finished.then(() => {
            if (shown !== key) return;
            el.style.transform = frame(at, t, up);
            el.style.opacity = '0.95';
            come.cancel();
            el.animate([
                { transform: frame(at, t, up), offset: 0 },
                { transform: frame(at, t, down), offset: 0.35 },
                { transform: frame(at, t, up), offset: 0.7 },
                { transform: frame(at, t, up), offset: 1 },
            ], { duration: COACH.run.loop, iterations: Infinity, easing: 'ease-in-out' });
        }, () => {});
    });
}

// The sorting demo's ghost card (BACKLOG B-259): the card's sign (game.css
// .sort-sign) with `word` at the card's font, fixed on <body> under the
// mitten (game.css .coach-card), no taps; made once. Merge sorting's
// (B-267, `merge`) has a merge card's padding (game.css .is-merge).
function ghostCard(word, font, merge = false) {
    if (!ghost) {
        ghost = document.createElement('span');
        ghost.setAttribute('aria-hidden', 'true');
        document.body.appendChild(ghost);
    }
    ghost.className = merge ? 'sort-sign coach-card is-merge' : 'sort-sign coach-card';
    ghost.textContent = word;
    if (font) ghost.style.setProperty('--card-font', font);
    return ghost;
}

// The card's place on the rail and its size, in screen px (BACKLOG B-259):
// its box without GSAP's drag (the translate and scale of its inline
// transform, as sortfx.js reads them), so a card the kid holds or lets go
// still gives its place; null when it is not on the rail.
function cardRest(el) {
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0)) return null;
    let m = { x: 0, y: 0, k: 1 };
    const t = el.style ? el.style.transform : '';
    if (t && t !== 'none' && typeof DOMMatrix !== 'undefined') {
        try {
            const d = new DOMMatrix(t);
            m = { x: d.e || 0, y: d.f || 0, k: Math.hypot(d.a, d.b) || 1 };
        } catch (e) {
            // not a transform it can read: as it is
        }
    }
    return { x: r.left + r.width / 2 - m.x, y: r.top + r.height / 2 - m.y, w: r.width / m.k, h: r.height / m.k };
}

// Where the sorting demo carries the card (BACKLOG B-259; carryFrames'
// `spot`): the card on the rail and bin `step.bin` (its inside's box,
// sortview.js's `.bin-cards`: its bottom is the front's lip), and the safe
// area's left edge (`left`: the play screen's left and game.css
// `--safe-side`), or null.
function carrySpot(step) {
    const card = cardRest(document.getElementById('sort-card'));
    const col = document.querySelector(`#sort-bins .sort-col[data-bin="${step.bin}"]`);
    const inside = col ? col.querySelector('.bin-cards') : null;
    if (!card || !inside) return null;
    const b = inside.getBoundingClientRect();
    return { card, bin: { x: b.left + b.width / 2, lip: b.top + b.height, inside: b.width }, left: safeLeft() };
}

// The sorting demo's mitten (BACKLOG B-259) carrying the card of `word`
// into bin `step.bin`: once the card has slid onto the rail (sortfx.js's
// `sort-` animations on #sort-card), it and the card's ghost play
// carryFrames, over and over, until the step is gone (the kid's first drop
// or bin tap: demoOut). It calls nothing: it only shows the kid where the
// card goes. While the kid holds the card both hide (game.css). Reduced
// motion: still on the card, then still at the bin, fading in and out.
function carry(step, key, word) {
    pressedAt = null;
    carryAt = null;
    const el = mitten();
    const cardEl = document.getElementById('sort-card');
    const font = cardEl && cardEl.style && cardEl.style.getPropertyValue ? cardEl.style.getPropertyValue('--card-font') : '';
    const copy = ghostCard(word, font);
    [el, copy].forEach((x) => {
        x.getAnimations().forEach((a) => a.cancel());
        x.style.opacity = '0';
        x.style.translate = '';
    });
    copy.style.clipPath = '';
    if (!cardEl) return;
    const slid = cardEl.getAnimations()
        .filter((a) => typeof a.id === 'string' && a.id.startsWith('sort-'))
        .map((a) => a.finished.catch(() => {}));
    Promise.all(slid).then(() => {
        if (shown !== key) return;
        const spot = carrySpot(step);
        if (!spot) return;
        carryAt = { kind: 'sort', x: spot.card.x, y: spot.card.y };
        playCarry(el, copy, spot);
    });
}

// The carrying loop on the mitten `el` and the ghost `copy` (the sorting
// demo's, BACKLOG B-259, and merge sorting's, B-267): carryFrames of
// `spot`, the ghost laid on the card it is a ghost of, over and over.
function playCarry(el, copy, spot) {
    const plan = carryFrames(spot, reducedMotion());
    el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    el.style.transform = plan.hand[0].transform;
    copy.style.left = `${(spot.card.x - spot.card.w / 2).toFixed(1)}px`;
    copy.style.top = `${(spot.card.y - spot.card.h / 2).toFixed(1)}px`;
    copy.style.width = `${spot.card.w.toFixed(1)}px`;
    copy.style.transform = plan.ghost[0].transform;
    el.animate(plan.hand, { duration: plan.duration, iterations: Infinity });
    copy.animate(plan.ghost, { duration: plan.duration, iterations: Infinity });
}

// The safe area's left edge on screen (the play screen's left and game.css
// `--safe-side`): carryFrames' `spot.left`.
function safeLeft() {
    const scene = document.getElementById('screen-play');
    let side = 0;
    try {
        side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-side')) || 0;
    } catch (e) {
        // no stylesheet to read: the play screen's own edge
    }
    return (scene ? scene.getBoundingClientRect().left : 0) + side;
}

// The pile element in place `place` of merge sorting's board (mergeview.js),
// or null.
const pileEl = (place) => document.querySelector(`#merge-board .merge-pile[data-place="${place}"]`);

// Where merge sorting's demo carries the card (BACKLOG B-267; carryFrames'
// `spot`): the card in place `step.from` (`card`) and the one in place
// `step.to` (`to`), each its box without GSAP's drag (cardRest), and the
// safe area's left edge; or null.
function joinSpot(step) {
    const card = cardRest(pileEl(step.from));
    const to = cardRest(pileEl(step.to));
    if (!card || !to) return null;
    return { card, to, left: safeLeft() };
}

// Merge sorting's demo mitten (BACKLOG B-267) carrying the card of `word`
// in place `step.from` onto the card in place `step.to`: once the cards are
// dealt (mergefx.js's `merge-` animations on the board's piles and their
// inner layers), it and the card's ghost play carryFrames, over and over,
// until the step is gone (the kid's first join: demoOut). It calls nothing:
// it only shows the kid which cards go together. While the kid holds a pile
// both hide (game.css). Reduced motion: still on the card, then still on
// the target, fading in and out.
function joinCarry(step, key, word) {
    pressedAt = null;
    carryAt = null;
    const el = mitten();
    const from = pileEl(step.from);
    const face = from ? from.querySelector('.merge-card') : null;
    const font = face && face.style && face.style.getPropertyValue ? face.style.getPropertyValue('--card-font') : '';
    const copy = ghostCard(word || '', font, true);
    [el, copy].forEach((x) => {
        x.getAnimations().forEach((a) => a.cancel());
        x.style.opacity = '0';
        x.style.translate = '';
    });
    copy.style.clipPath = '';
    const host = document.getElementById('merge-board');
    if (!host || !from) return;
    const dealt = [...host.querySelectorAll('.merge-pile, .merge-pile .mp-in')]
        .flatMap((p) => p.getAnimations())
        .filter((a) => typeof a.id === 'string' && a.id.startsWith('merge-'))
        .map((a) => a.finished.catch(() => {}));
    Promise.all(dealt).then(() => {
        if (shown !== key) return;
        const spot = joinSpot(step);
        if (!spot) return;
        const r = host.getBoundingClientRect();
        carryAt = { kind: 'merge', x: r.left, y: r.top };
        playCarry(el, copy, spot);
    });
}

// The first time's mitten on a menu screen (BACKLOG B-255): once its
// screen is clear (COACH[kind].wait), it fades in near its target (the
// day's box, or the drawing of decoration `step.id` on the lab's bench),
// moves onto it and taps it, over and over: the box once a loop, the
// decoration twice (the preview and the buy). Its taps call nothing: they
// only show the kid where to tap. Reduced motion: still on its target,
// fading in and out. A scroll carries it with its target (followCoach).
function menuTap(step, key) {
    pressedAt = null;
    const c = step.kind === 'box' ? COACH.box : COACH.lab;
    const el = mitten();
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0';
    const wait = el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: c.wait });
    wait.finished.then(() => {
        if (shown !== key) return;
        const at = menuPoint(step);
        if (!at) return;
        menuAt = { step, x: at.x, y: at.y };
        el.style.translate = '';
        const t = c.turn;
        const d = COACH.demo;
        el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
        if (reducedMotion()) {
            el.style.transform = frame(at, t);
            el.style.opacity = '1';
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        const up = frame(at, t, `translate(-${d.lift}px, -${d.lift}px)`);
        const down = frame(at, t, `scale(${d.scale})`);
        const off = { x: at.x + c.from[0], y: at.y + c.from[1] };
        const duration = d.lead + d.move;
        const come = el.animate([
            { transform: frame(off, t, `translate(-${d.lift}px, -${d.lift}px)`), opacity: 0, offset: 0 },
            { transform: frame(off, t, `translate(-${d.lift}px, -${d.lift}px)`), opacity: 0.95, offset: d.lead / duration, easing: 'ease-in-out' },
            { transform: up, opacity: 0.95, offset: 1 },
        ], { duration, fill: 'forwards' });
        come.finished.then(() => {
            if (shown !== key) return;
            el.style.transform = up;
            el.style.opacity = '0.95';
            come.cancel();
            el.animate(tapFrames(step.kind, up, down), { duration: c.loop, iterations: Infinity, easing: 'ease-in-out' });
        }, () => {});
    }, () => {});
}

// Where the menu mitten's fingertip goes for `step` now (BACKLOG B-255):
// the day's box's centre, or `COACH.lab.down` of the way down the drawing
// of decoration `step.id` on the lab's bench; null when it is not there.
function menuPoint(step) {
    const c = step.kind === 'box' ? COACH.box : COACH.lab;
    const target = step.kind === 'box'
        ? document.getElementById('day-box')
        : document.querySelector(`#lab-bench .lab-stand[data-decor="${step.id}"] .lab-item`);
    if (!target) return null;
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * (c.down || 0.5) };
}

// The page scrolled (main.js's scroll listener, as the menu robot's,
// BACKLOG B-243): the menu mitten (B-255) moves with its target, which a
// scroll carries while the mitten (fixed) stays. It is shifted by how far
// the target has moved since the mitten was placed on it (`translate`, on
// top of its animated `transform`), so its loop runs on, never restarted;
// nothing while it is not placed yet (it reads the target's box when it
// comes) or the target is gone. The sorting demo's mitten and its ghost
// card (BACKLOG B-259; the play screen pans on a short phone) move the same
// way with the card on the rail, which the bins move with; merge sorting's
// (B-267) with the board.
export function followCoach() {
    if (carryAt && hand && ghost && shown && shown.startsWith('demo:')) {
        const at = carryAnchor(carryAt.kind);
        if (!at) return;
        const shift = `${at.x - carryAt.x}px ${at.y - carryAt.y}px`;
        hand.style.translate = shift;
        ghost.style.translate = shift;
        return;
    }
    if (!menuAt || !hand || !shown || !shown.startsWith('menu:')) return;
    const at = menuPoint(menuAt.step);
    if (!at) return;
    hand.style.translate = `${at.x - menuAt.x}px ${at.y - menuAt.y}px`;
}

// Where a carrying loop's anchor is now (followCoach): the sorting card's
// place on the rail, or merge sorting's board's top left; null when it is
// not there.
function carryAnchor(kind) {
    if (kind === 'merge') {
        const host = document.getElementById('merge-board');
        if (!host) return null;
        const r = host.getBoundingClientRect();
        return { x: r.left, y: r.top };
    }
    return cardRest(document.getElementById('sort-card'));
}

// One loop of the menu mitten's taps (BACKLOG B-255; pure): the box's, the
// dome's (pressed at 0.35, lifted by 0.7); the bench's, two taps, each
// pressed over COACH.demo.press ms up to its time in COACH.lab.taps and
// lifted as long after it, then a rest. `up` and `down` its transforms
// lifted and pressed.
export function tapFrames(kind, up, down) {
    if (kind === 'box') {
        return [
            { transform: up, offset: 0 },
            { transform: down, offset: 0.35 },
            { transform: up, offset: 0.7 },
            { transform: up, offset: 1 },
        ];
    }
    const { taps, loop } = COACH.lab;
    const press = COACH.demo.press;
    const frames = [{ transform: up, offset: 0 }];
    for (const at of taps) {
        frames.push({ transform: up, offset: round4((at - press) / loop) });
        frames.push({ transform: down, offset: round4(at / loop) });
        frames.push({ transform: up, offset: round4((at + press) / loop) });
    }
    frames.push({ transform: up, offset: 1 });
    return frames;
}

const round4 = (n) => Math.round(n * 10000) / 10000;
const px = (n) => `${Math.round(n * 10) / 10}px`;

// How far the mitten reaches to the left of its fingertip, turned `turn`
// degrees (BACKLOG B-259; pure): the leftmost of its visible part's corners
// (COACH.shape), resting or lifted (COACH.demo.lift), in px (0 or less).
export function reachOf(turn) {
    const [l, t, r, b] = COACH.shape;
    const a = (turn * Math.PI) / 180;
    let min = 0;
    for (const dx of [0, -COACH.demo.lift]) {
        for (const x of [l, r]) {
            for (const y of [t, b]) min = Math.min(min, (x + dx) * Math.cos(a) - (y + dx) * Math.sin(a));
        }
    }
    return round4(min);
}

// The sorting demo mitten's turn with its fingertip at `x` (BACKLOG B-259;
// pure): COACH.sort.turn, or, where it would reach past `left` (the safe
// area's left edge, as over a far left bin), the least turn after it in 5
// degree steps that keeps it in, at most COACH.sort.steep (straight down,
// as the lab's mitten reaches from above). `s` the table's turns (merge
// sorting's demo passes COACH.merge, BACKLOG B-267).
export function turnAt(x, left, s = COACH.sort) {
    for (let t = s.turn; t < s.steep; t += 5) {
        if (x + reachOf(t) >= left) return t;
    }
    return s.steep;
}

// The sorting demo's loop (BACKLOG B-259; pure): its keyframes for the
// mitten (`hand`, its fingertip's place through `frame`) and the card's
// ghost (`ghost`: a translate from the card's place and a scale, its
// opacity and its clip), and the loop's `duration`, from `spot`, measured
// on screen: `card` the card on the rail ({ x, y } its centre, { w, h }
// its size) and `bin` the right bin ({ x } its middle, `lip` the y of its
// front's top edge, `inside` its inside's width). `at` gives the
// fingertip's three places: on the card (`grab`), over the bin's mouth
// (`mouth`, the ghost there COACH.sort.fall px over its place in the bin,
// as sortfx.js's SORTFX.drop.fall) and on the ghost standing in the bin
// (`in`). The ghost at the mouth and in the bin is shrunk to the inside's
// width (never grown), as sortfx.js's card is on its way to the mouth; in
// the bin its bottom is COACH.sort.sink px under the lip and the part under
// it clipped, as a sorted card stands. `spot.left`, the safe area's left
// edge (none: no edge), sets the mitten's turn at each place (`turn`:
// turnAt, `grab` on the card and `in` at the bin, the mouth's too; it turns
// between them as it carries), and where even COACH.sort.steep would not
// keep it in, its fingertip moves right along the ghost at the bin.
// `reduced`:
// still at each place, fading in and out (COACH.loop.drag).
// Merge sorting's demo (BACKLOG B-267) gives `to` in place of `bin`: the
// other card's box on screen ({ x, y } its centre, { w, h } its size), and
// gets joinFrames' loop.
export function carryFrames(spot, reduced = false) {
    if (spot && spot.to) return joinFrames(spot, reduced);
    const s = COACH.sort;
    const d = COACH.demo;
    const { card, bin } = spot;
    const L = s.lift;
    const k = Math.min(1, bin.inside > 0 && card.w > 0 ? bin.inside / card.w : 1);
    const yIn = bin.lip + s.sink - (k * card.h) / 2;
    const yMouth = yIn - s.fall;
    // the fingertip on the same spot of the ghost as on the card; where even
    // straight down it would reach past the safe area's edge, just far
    // enough right along the ghost (at most to its middle)
    const edge = Number.isFinite(spot.left) ? spot.left : -Infinity;
    const xIn = Math.max(bin.x - (k * card.w) / 2 + s.inset * k, Math.min(edge - reachOf(s.steep), bin.x));
    const at = {
        grab: { x: card.x - card.w / 2 + s.inset, y: card.y },
        mouth: { x: xIn, y: yMouth },
        in: { x: xIn, y: yIn },
    };
    const move = (x, y, scale) => `translate(${px(x - card.x)}, ${px(y - card.y)}) scale(${Math.round(scale * 1000) / 1000})`;
    const open = 'inset(-24px -24px -24px -24px)';
    const lip = 'inset(-24px -24px 0px -24px)';
    const sunk = `inset(-24px -24px ${px(s.sink / k)} -24px)`;
    const turn = { grab: turnAt(at.grab.x, edge), in: turnAt(at.in.x, edge) };
    const t = turn.grab;
    const u = turn.in;
    if (reduced) {
        const g = at.grab;
        const m = at.in;
        const hand = [
            { transform: frame(g, t), opacity: 0, offset: 0 },
            { transform: frame(g, t), opacity: 0.95, offset: 0.15 },
            { transform: frame(g, t), opacity: 0.95, offset: 0.35 },
            { transform: frame(g, t), opacity: 0, offset: 0.5 },
            { transform: frame(m, u), opacity: 0, offset: 0.5 },
            { transform: frame(m, u), opacity: 0.95, offset: 0.65 },
            { transform: frame(m, u), opacity: 0.95, offset: 0.85 },
            { transform: frame(m, u), opacity: 0, offset: 1 },
        ];
        const still = move(bin.x, yIn, k);
        const ghost = [
            { transform: still, opacity: 0, clipPath: sunk, offset: 0 },
            { transform: still, opacity: 0, clipPath: sunk, offset: 0.5 },
            { transform: still, opacity: s.ghost, clipPath: sunk, offset: 0.65 },
            { transform: still, opacity: s.ghost, clipPath: sunk, offset: 0.85 },
            { transform: still, opacity: 0, clipPath: sunk, offset: 1 },
        ];
        return { hand, ghost, duration: COACH.loop.drag, at, turn };
    }
    const T1 = s.fade;
    const T2 = T1 + d.press;
    const T3 = T2 + s.carry;
    const T4 = T3 + d.release;
    const T5 = T3 + s.drop;
    const T6 = T5 + d.out;
    const o = (ms) => round4(ms / s.loop);
    const up = `translate(-${d.lift}px, -${d.lift}px)`;
    const down = `scale(${d.scale})`;
    const hand = [
        { transform: frame(at.grab, t, up), opacity: 0, offset: 0 },
        { transform: frame(at.grab, t, up), opacity: 0.95, offset: o(T1), easing: 'ease-in' },
        { transform: frame(at.grab, t, down), opacity: 0.95, offset: o(T2), easing: 'ease-in-out' },
        { transform: frame(at.mouth, u, down), opacity: 0.95, offset: o(T3), easing: 'ease-out' },
        { transform: frame(at.mouth, u, up), opacity: 0.95, offset: o(T4) },
        { transform: frame(at.mouth, u, up), opacity: 0.95, offset: o(T5) },
        { transform: frame(at.mouth, u, up), opacity: 0, offset: o(T6) },
        { transform: frame(at.mouth, u, up), opacity: 0, offset: 1 },
    ];
    const ghost = [
        { transform: move(card.x, card.y, 1), opacity: 0, clipPath: open, offset: 0 },
        { transform: move(card.x, card.y, 1), opacity: 0, clipPath: open, offset: o(T1), easing: 'ease-out' },
        { transform: move(card.x, card.y, L), opacity: s.ghost, clipPath: open, offset: o(T2), easing: 'ease-in-out' },
        { transform: move(bin.x, yMouth, k), opacity: s.ghost, clipPath: lip, offset: o(T3), easing: 'ease-in' },
        { transform: move(bin.x, yIn, k), opacity: 0, clipPath: sunk, offset: o(T5) },
        { transform: move(bin.x, yIn, k), opacity: 0, clipPath: sunk, offset: 1 },
    ];
    return { hand, ghost, duration: s.loop, at, turn };
}

// Merge sorting's demo loop (BACKLOG B-267; pure, carryFrames' with
// `spot.to`): the mitten's keyframes (`hand`, its fingertip's place through
// `frame`) and the ghost's (`ghost`: a translate from the card's place and
// a scale, its opacity), and the loop's `duration`, from `spot`, measured
// on screen: `card` the card the mitten moves and `to` the card it goes
// onto ({ x, y } their centres, { w, h } their sizes), `left` the safe
// area's left edge (none: no edge). `at` gives the fingertip's places: on
// the card (`grab`) and on the ghost over the other card (`over`: the ghost
// centred over it, COACH.merge.over px higher, lifted; under `reduced`
// motion at its own size), the fingertip on the same spot of the ghost as
// on the card. `turn` the mitten's turn at each (turnAt with COACH.merge),
// turning between them as it carries; where even COACH.merge.steep would
// not keep it in, its fingertip moves right along the card and the ghost
// (at most to their middle). `reduced`: still on the card, fading in and out, then still on
// the target with the ghost standing on it, fading in and out
// (COACH.loop.drag).
function joinFrames(spot, reduced) {
    const s = COACH.merge;
    const d = COACH.demo;
    const { card, to } = spot;
    const L = reduced ? 1 : s.lift;
    const edge = Number.isFinite(spot.left) ? spot.left : -Infinity;
    const yOver = to.y - s.over;
    const fit = (x, mid) => Math.max(x, Math.min(edge - reachOf(s.steep), mid));
    const at = {
        grab: { x: fit(card.x - card.w / 2 + s.inset, card.x), y: card.y },
        over: { x: fit(to.x - (L * card.w) / 2 + s.inset * L, to.x), y: yOver },
    };
    const move = (x, y, scale) => `translate(${px(x - card.x)}, ${px(y - card.y)}) scale(${Math.round(scale * 1000) / 1000})`;
    const turn = { grab: turnAt(at.grab.x, edge, s), over: turnAt(at.over.x, edge, s) };
    const t = turn.grab;
    const u = turn.over;
    if (reduced) {
        const hand = [
            { transform: frame(at.grab, t), opacity: 0, offset: 0 },
            { transform: frame(at.grab, t), opacity: 0.95, offset: 0.15 },
            { transform: frame(at.grab, t), opacity: 0.95, offset: 0.35 },
            { transform: frame(at.grab, t), opacity: 0, offset: 0.5 },
            { transform: frame(at.over, u), opacity: 0, offset: 0.5 },
            { transform: frame(at.over, u), opacity: 0.95, offset: 0.65 },
            { transform: frame(at.over, u), opacity: 0.95, offset: 0.85 },
            { transform: frame(at.over, u), opacity: 0, offset: 1 },
        ];
        const still = move(to.x, yOver, 1);
        const ghost = [
            { transform: still, opacity: 0, offset: 0 },
            { transform: still, opacity: 0, offset: 0.5 },
            { transform: still, opacity: s.ghost, offset: 0.65 },
            { transform: still, opacity: s.ghost, offset: 0.85 },
            { transform: still, opacity: 0, offset: 1 },
        ];
        return { hand, ghost, duration: COACH.loop.drag, at, turn };
    }
    const T1 = s.fade;
    const T2 = T1 + d.press;
    const T3 = T2 + s.carry;
    const T4 = T3 + d.release;
    const T5 = T3 + s.drop;
    const T6 = T5 + d.out;
    const o = (ms) => round4(ms / s.loop);
    const up = `translate(-${d.lift}px, -${d.lift}px)`;
    const down = `scale(${d.scale})`;
    const hand = [
        { transform: frame(at.grab, t, up), opacity: 0, offset: 0 },
        { transform: frame(at.grab, t, up), opacity: 0.95, offset: o(T1), easing: 'ease-in' },
        { transform: frame(at.grab, t, down), opacity: 0.95, offset: o(T2), easing: 'ease-in-out' },
        { transform: frame(at.over, u, down), opacity: 0.95, offset: o(T3), easing: 'ease-out' },
        { transform: frame(at.over, u, up), opacity: 0.95, offset: o(T4) },
        { transform: frame(at.over, u, up), opacity: 0.95, offset: o(T5) },
        { transform: frame(at.over, u, up), opacity: 0, offset: o(T6) },
        { transform: frame(at.over, u, up), opacity: 0, offset: 1 },
    ];
    const ghost = [
        { transform: move(card.x, card.y, 1), opacity: 0, offset: 0 },
        { transform: move(card.x, card.y, 1), opacity: 0, offset: o(T1), easing: 'ease-out' },
        { transform: move(card.x, card.y, L), opacity: s.ghost, offset: o(T2), easing: 'ease-in-out' },
        { transform: move(to.x, yOver, L), opacity: s.ghost, offset: o(T3), easing: 'ease-in' },
        { transform: move(to.x, to.y, 1), opacity: 0, offset: o(T5) },
        { transform: move(to.x, to.y, 1), opacity: 0, offset: 1 },
    ];
    return { hand, ghost, duration: s.loop, at, turn };
}

// The demo is over (its letter landed, the kid took over, the word or the
// screen changed): the mitten fades from where it is, and so does the
// sorting demo's or merge sorting demo's ghost card (BACKLOG B-259, B-267).
function demoOut() {
    pressedAt = null;
    carryAt = null;
    fadeFrom(ghost);
    fadeFrom(hand);
}

// `el` (the mitten, the ghost card) stops where it is and fades out.
function fadeFrom(el) {
    if (!el) return;
    const look = getComputedStyle(el);
    const transform = look.transform;
    const opacity = Number(look.opacity) || 0;
    const clip = look.clipPath;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = transform === 'none' ? '' : transform;
    if (clip && clip !== 'none') el.style.clipPath = clip;
    el.style.opacity = '0';
    if (opacity > 0 && !reducedMotion()) el.animate([{ opacity }, { opacity: 0 }], { duration: COACH.demo.out });
}

// The front card's word of the pile in place `place` of the round's board
// (merge sorting, BACKLOG B-267), or ''.
function frontWord(state, place) {
    const board = state.round ? state.round.board : null;
    const pile = board && Array.isArray(board.piles) ? board.piles.find((p) => p.place === place) : null;
    return pile && pile.cards.length ? pile.cards[pile.cards.length - 1] : '';
}

// `onTap(step)`: the demo's tap of its step (main.js onDemoTap; BACKLOG
// B-237, B-248: the screw puzzle's bolt); the runner's mitten calls none
// (B-241), nor do its letters mode's (B-263), the sorting bins' (B-259) and
// merge sorting's (B-267). The demo's step is the round's game's
// (demoCoach).
export function renderCoach(state, onTap = () => {}) {
    // the first time on the menu screens (BACKLOG B-255): the first box,
    // the lab's bench
    const menu = menuCoach(state);
    if (menu) {
        const key = `menu:${menu.kind}:${menu.id || ''}`;
        if (key === shown) return;
        shown = key;
        stop();
        menuTap(menu, key);
        return;
    }
    if (shown && shown.startsWith('menu:')) {
        // the kid tapped it, or the screen changed: it goes
        shown = null;
        stop();
    }
    const demo = demoCoach(state);
    if (demo || (shown && shown.startsWith('demo:'))) {
        // (merge sorting's, B-267: its pair's places)
        const joined = !!demo && demo.kind === 'carry' && demo.bin === undefined;
        const at = demo ? (demo.kind === 'tap' ? demo.lane : joined ? `${demo.from}>${demo.to}` : demo.kind === 'carry' ? demo.bin : demo.bolt) : null;
        // a screw word's board has the round's seed (B-248), a runner word
        // its own, a sorting word its card's id (B-259), merge sorting's
        // waiting turn its own (B-267)
        const { current } = state;
        const seed = current.screw && state.round && state.round.board ? state.round.board.seed : current.sort ? current.card : current.merge ? current.turn : current.seed;
        const key = demo ? `demo:${current.word}:${seed}:${demo.kind}:${at}` : null;
        if (key === shown) return;
        shown = key;
        if (!demo) demoOut();
        else if (demo.kind === 'tap') laneTap(demo, key);
        else if (joined) joinCarry(demo, key, frontWord(state, demo.from));
        else if (demo.kind === 'carry') carry(demo, key, current.word);
        else demoStep(demo, key, onTap);
        return;
    }
    const step = coachStep(state);
    const target = step === 'drag' ? dragTarget(state.current) : null;
    const key = step ? `${step}:${state.current.word}:${target ? `${target.index}:${target.tileId}` : ''}` : null;
    if (key === shown) return;
    shown = key;
    stop();
    if (!step) return;
    const el = mitten();
    el.style.transformOrigin = `${COACH.tip[0] * 100}% ${COACH.tip[1] * 100}%`;
    const still = reducedMotion();
    if (step === 'drag' && target) {
        const tile = document.querySelector(`.draggable-letter[data-tile-id="${target.tileId}"]`);
        const slot = document.querySelectorAll('#letter-boxes .letter-box')[target.index];
        if (!tile || !slot) return;
        const from = centre(tile);
        const to = centre(slot);
        const t = COACH.turn.drag;
        el.style.opacity = '1';
        if (still) {
            el.style.transform = frame(to, t);
            el.animate([{ opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }], { duration: COACH.loop.drag, iterations: Infinity });
            return;
        }
        el.animate([
            { transform: frame(from, t), opacity: 0, offset: 0 },
            { transform: frame(from, t, 'scale(0.9)'), opacity: 0.95, offset: 0.15 },
            { transform: frame(to, t, 'scale(0.9)'), opacity: 0.95, offset: 0.65, easing: 'ease-in-out' },
            { transform: frame(to, t), opacity: 0.95, offset: 0.8 },
            { transform: frame(to, t), opacity: 0, offset: 1 },
        ], { duration: COACH.loop.drag, iterations: Infinity, easing: 'ease-in-out' });
        return;
    }
    if (step === 'press') {
        const dome = document.getElementById('check-btn');
        if (!dome) return;
        const at = centre(dome);
        const t = COACH.turn.press;
        el.style.opacity = '1';
        if (still) {
            el.style.transform = frame(at, t);
            return;
        }
        el.animate([
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 0 },
            { transform: frame(at, t, 'scale(0.88)'), opacity: 0.95, offset: 0.35 },
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 0.7 },
            { transform: frame(at, t, 'translate(-10px, -10px)'), opacity: 0.95, offset: 1 },
        ], { duration: COACH.loop.press, iterations: Infinity, easing: 'ease-in-out' });
    }
}

// The window was resized: the targets moved, so show the step again (the
// demo's mitten from where it is now). A scroll only moves the menu
// mitten (followCoach).
export function resetCoach() {
    if (shown && shown.startsWith('demo:')) {
        stop();
        pressedAt = null;
    }
    shown = null;
}
