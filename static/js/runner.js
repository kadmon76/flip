// runner.js — the runner's pure part, gates mode (BACKLOG B-238, M8b;
// PROGRESSION.md "Games"). A recognition game: a picture shows on the TV and
// the kid steers the robot, who runs on a three-lane test track in the
// bench's place, through the gate that carries its word. Rows of gates roll
// in from the track's right edge toward him, one gate per lane: the
// picture's word and two other real words of its theme. The lane he is in
// when a row reaches him decides. The right gate answers the word (its
// letters fill the slots, which stay empty until then). Another gate he was
// steered into is classic's wrong check (main.js: a bulb off, one of the
// word's own misses, the right sign glowing from its second miss, the reveal
// on its third or on the round's last bulb), and then the same three words
// come again with the lanes shuffled. A row that reaches him at another gate
// with no tap on the track since it appeared counts as no answer: nothing
// is lost, and the next row waits at the edge for a tap.
//
// This module is the pure part: the numbers (RUN), the row's words
// (gateWords), the word as the play screen keeps it (runnerWord: classic's
// `current` plus his lane and the row), the clock (rowMs, rowAt, passAt,
// holdRow, resumeRow: the row's place from time, never from a per-frame
// setState, as boss.js thiefAt) and the transitions (startRow, steer, pass,
// nextRow, hintGate, revealRun). No DOM, no storage and no module state;
// every transition returns a new word and never changes the one it is given
// (the same word comes back when nothing changes). A Django test runs it
// through node. Its play screen is BACKLOG B-239's: main.js (PLAYS.runner,
// its row timers), runnerview.js and its feel's runnerfx.js (BACKLOG
// B-240) import it; its first time is B-241's (the demo on a waiting row).
// The runner's letters mode (BACKLOG B-260, letterrun.js) imports its clock
// and steering, on rows of letters that carry their own trip (`ms`).
//
// The row (`current.row`): { words, right, seq, startAt, heldMs, heldAt,
// waiting, passed }. `words`: one per lane, the top lane first (null for a
// lane with no gate, only when the theme has fewer than RUN.lanes words);
// `right` the lane of the word; a letters row (letterrun.js) also has `ms`,
// its own trip (rowMs), which nextRow keeps, and letterrun.js's own `slot`;
// `seq` the row's number on its word, 1 for its first row; `startAt` the
// time (ms, as performance.now()) it leaves the track's right edge, null
// while it has not started (a new word's first row until startRow, a
// waiting row until a steer); `heldMs` the time it has been held so far
// and `heldAt` when the hold it is in began, else null
// (holdRow, resumeRow: a hidden page); `waiting` it waits at the right edge
// until a tap starts it (steer); `passed` it has reached him and been
// judged (pass).

import { STAGES, isStage } from './stage.js';
import { shuffle } from './round.js';
import { isBreak } from './layout.js';

// The runner's numbers (starting values the human tunes, DECISIONS
// 2026-12-13):
//   lanes        the track's lanes, one gate each on a row (0 the top)
//   approachMs   a row's trip from the track's right edge to him, for a row
//                whose longest word has up to `baseLetters` letters
//   baseLetters  the letters `approachMs` covers
//   perLetterMs  added to the trip per letter of the row's longest word over
//                `baseLetters` (rowMs: 5 s for a cat row, 6.5 s for a
//                helicopter row)
//   leadMs       from the picture's lock to the word's first row (main.js,
//                startRow; BACKLOG B-239)
//   gapMs        from a row passing him to the next one rolling in (main.js,
//                nextRow; BACKLOG B-239)
//   slideMs      his slide from lane to lane (CHARACTER.md "Presence": his
//                pop; runnerview.js, BACKLOG B-239)
//   runnerX      his centre, as a share of the track's width from its left
//                edge (runnerview.js)
export const RUN = {
    lanes: 3,
    approachMs: 5000,
    baseLetters: 4,
    perLetterMs: 250,
    leadMs: 600,
    gapMs: 900,
    slideMs: 180,
    runnerX: 0.22,
};

// --- The row's words ---

// The theme's words other than `word`, in the groups gateWords takes them
// from, in order: the words of `stage` and the earlier stages, with the
// words whose `stage` is not a stage; then each later stage's words, the
// nearest stage first. A `stage` that is not a stage reads as stage 1, as in
// round.js pickWords. Empty groups are left out.
function groupsOf(word, data, stage) {
    const theme = data && typeof data === 'object' ? data : {};
    const at = isStage(stage) ? STAGES.indexOf(stage) : 0;
    const names = Object.keys(theme).filter((w) => w !== word);
    const stageOf = (w) => (theme[w] && isStage(theme[w].stage) ? STAGES.indexOf(theme[w].stage) : -1);
    const groups = [names.filter((w) => stageOf(w) <= at), ...STAGES.slice(at + 1).map((s, k) => names.filter((w) => stageOf(w) === at + 1 + k))];
    return groups.filter((g) => g.length);
}

// From the first of `groups` that has a word that `fits`, one of those words
// with the lowest `rank`, at random; null when no group has one.
function pickFrom(groups, fits, rank, rand) {
    for (const group of groups) {
        const ok = group.filter(fits);
        if (!ok.length) continue;
        const best = Math.min(...ok.map(rank));
        const tied = ok.filter((w) => rank(w) === best);
        return tied[Math.floor(rand() * tied.length)];
    }
    return null;
}

// A row's words (BACKLOG B-238): { words, right }, one word per lane (top
// first) and `right` the lane of `entry.word`. The other words are real
// words of the theme (`data`, the theme's data file, { "cat": { stage, ... },
// ... }), never the word itself and never one twice: first a word sharing
// its first letter when the theme has one, then the nearest in length (the
// same length, then one letter more or less, then any); when the theme has
// no word sharing its first letter, both are the nearest in length. Each is
// taken from the words of the round's `stage`, the earlier stages and the
// words with no stage; a later stage's words only when none of those fits,
// the nearest stage first. Words equally good are picked at random, and the
// lanes are random. A theme with fewer than RUN.lanes words leaves a lane
// with no word (null). The same `rand` gives the same row.
export function gateWords(entry, data, stage, rand = Math.random) {
    const word = entry.word;
    const groups = groupsOf(word, data, stage);
    const taken = new Set([word]);
    const open = (w) => !taken.has(w);
    const near = (w) => Math.min(Math.abs(w.length - word.length), 2);
    const others = [];
    const take = (w) => {
        if (w === null) return false;
        others.push(w);
        taken.add(w);
        return true;
    };
    take(pickFrom(groups, (w) => open(w) && w[0] === word[0], () => 0, rand));
    while (others.length < RUN.lanes - 1) {
        if (!take(pickFrom(groups, open, near, rand))) break;
    }
    const blanks = new Array(Math.max(0, RUN.lanes - 1 - others.length)).fill(null);
    const words = shuffle([word, ...others, ...blanks], rand);
    return { words, right: words.indexOf(word) };
}

// --- The word ---

// Whether `lane` is one of the track's lanes.
const inLane = (lane) => Number.isInteger(lane) && lane >= 0 && lane < RUN.lanes;

// A runner word as the play screen keeps it (state.current; BACKLOG B-238):
// classic's shape where the shared code reads it (round.js makeWord: word,
// image, audio, break, tray, placed, status, rightAtCheck, justPulled,
// filledOnce, boosts; and misses, BACKLOG B-231; null, false or 0 where this
// game has no lever or boost, as screw.js boardWord), plus:
//   lane      his lane (0 the top); he keeps it from word to word, main.js
//             passes in the last word's (a lane out of range reads as 1)
//   row       the word's first row (gateWords; see the header), not started
//             yet: main.js starts it RUN.leadMs after the picture's lock
//             (startRow)
//   hint      the right sign glows (from the word's second miss, hintGate)
//   steered   a tap on the track since the row appeared (steer)
//   tileIds   per letter, the tile id its block takes when the slots fill
//             (fresh from `newId()`, main.js's tile ids, unique over the
//             session, so card.js can key the block to it), so pass and
//             revealRun need no `newId`
// The slots stay empty until the word is answered (they would give its
// length away): no letter is given and there are no extra letters on any
// stage, so the stage only picks the gates' words. `tray` holds only the
// blocks in slots (none yet; there is no bench).
export function runnerWord(entry, data, stage, newId, rand = Math.random, lane = 1) {
    const { words, right } = gateWords(entry, data, stage, rand);
    const letters = entry.word.split('');
    return {
        word: entry.word,
        image: entry.image,
        audio: entry.audio,
        break: isBreak(entry.break, letters.length) ? entry.break : null,
        tray: [],
        placed: new Array(letters.length).fill(null),
        status: 'playing',
        rightAtCheck: null,
        justPulled: false,
        filledOnce: new Array(letters.length).fill(false),
        boosts: 0,
        misses: 0,
        lane: inLane(lane) ? lane : 1,
        row: { words, right, seq: 1, startAt: null, heldMs: 0, heldAt: null, waiting: false, passed: false },
        hint: false,
        steered: false,
        tileIds: letters.map(() => newId()),
    };
}

// --- The clock ---

// A row's trip from the track's right edge to him, in ms: the row's own
// `ms` when it carries a positive number (a letters row, letterrun.js
// letterMs; BACKLOG B-260), else RUN.approachMs, and RUN.perLetterMs more
// for each letter of its longest word over RUN.baseLetters (a gates row).
export function rowMs(row) {
    if (row && Number.isFinite(row.ms) && row.ms > 0) return row.ms;
    const words = row && Array.isArray(row.words) ? row.words.filter((w) => typeof w === 'string') : [];
    const longest = Math.max(0, ...words.map((w) => w.length));
    return RUN.approachMs + RUN.perLetterMs * Math.max(0, longest - RUN.baseLetters);
}

// The row is on the clock: started and not waiting.
const rolling = (row) => !!row && !row.waiting && Number.isFinite(row.startAt);

// The row is held now.
const held = (row) => !!row && Number.isFinite(row.heldAt);

// How long `row` has rolled by `now` (ms): from `startAt`, less the time it
// was held; none before it starts, while it waits or has not started.
function rolled(row, now) {
    if (!rolling(row)) return 0;
    const end = held(row) ? Math.min(now, row.heldAt) : now;
    return Math.max(0, end - row.startAt - (row.heldMs || 0));
}

// Where `row` is at time `now` (ms, as performance.now()): 0 at the track's
// right edge, 1 at him. It stays at 0 until it starts (`startAt`; a waiting
// row until a tap starts it) and stands still while it is held. Past 1 it
// has passed him and rolls on at the same speed (runnerview.js lets it roll
// off the track, BACKLOG B-239).
export function rowAt(row, now) {
    return rolled(row, now) / rowMs(row);
}

// When `row` reaches him (ms, as `now`): its start, the time it was held and
// its trip; null while it will not (not started, waiting or held now).
// main.js arms its pass on it (BACKLOG B-239).
export function passAt(row) {
    if (!rolling(row) || held(row)) return null;
    return row.startAt + (row.heldMs || 0) + rowMs(row);
}

// A hidden page holds the row (as the boss's onBossAway holds the thief):
// it stands still from `now` until resumeRow. The same row when it is
// already held, or not on the clock (a waiting row stays at 0 anyway).
// Held before its start (during the lead), it keeps the lead it had left.
export function holdRow(row, now) {
    if (!rolling(row) || held(row)) return row;
    return { ...row, heldAt: now };
}

// The page is back: the row rolls on from where it stood, the hold added to
// `heldMs`. The same row when it is not held.
export function resumeRow(row, now) {
    if (!held(row)) return row;
    return { ...row, heldMs: (row.heldMs || 0) + Math.max(0, now - row.heldAt), heldAt: null };
}

// --- The transitions ---

// The word is answered: correct or revealed, or every slot filled (a right
// pass that main.js has not settled yet).
const answered = (current) => !current || current.status === 'correct' || current.status === 'revealed'
    || (Array.isArray(current.placed) && current.placed.length > 0 && current.placed.every(Boolean));

// A row that has not started yet (a new word's first row).
const unstarted = (row) => !!row && !row.waiting && !row.passed && !Number.isFinite(row.startAt);

// The word's first row starts (BACKLOG B-239: main.js, at the picture's lock,
// with `at` RUN.leadMs later): it leaves the right edge at `at`; with `wait`
// (a new game's demo, BACKLOG B-241) it waits there for a tap instead. The
// row appears: `steered` is false (a tap during the tune-in, before the kid
// could read a gate, does not count). The same word when its row has
// started (or waits, or has passed), or it is answered.
export function startRow(current, at, { wait = false } = {}) {
    if (answered(current) || !unstarted(current.row)) return current;
    if (!wait && !Number.isFinite(at)) return current;
    const row = wait ? { ...current.row, waiting: true } : { ...current.row, startAt: at };
    return { ...current, row, steered: false };
}

// A tap on lane `lane` at time `now` (a lane's tap, a swipe a lane up or
// down, an arrow key; BACKLOG B-239): he goes to that lane (his own lane
// too: the kid chose to stay) and `steered` is set; a waiting row starts
// rolling now. Nothing (the same word) for a lane out of range or once the
// word is answered.
export function steer(current, lane, now) {
    if (answered(current) || !inLane(lane)) return current;
    const { row } = current;
    const starts = !!row && row.waiting && !row.passed && Number.isFinite(now);
    if (lane === current.lane && current.steered && !starts) return current;
    return { ...current, lane, steered: true, row: starts ? { ...row, waiting: false, startAt: now } : row };
}

// The word's slots filled with its letters, each a locked block of its tile
// id (`tileIds`), in `tray` as used: the letters land as the screw
// puzzle's do (nothing moves a letter once it is in).
function filled(current) {
    const letters = current.word.split('');
    const ids = Array.isArray(current.tileIds) ? current.tileIds : [];
    const placed = letters.map((letter, i) => ({ letter, tileId: ids[i], locked: true }));
    return {
        ...current,
        placed,
        tray: letters.map((letter, i) => ({ id: ids[i], letter, used: true })),
        filledOnce: placed.map(() => true),
        justPulled: false,
    };
}

// The row reaches him (main.js at passAt; BACKLOG B-239): { kind, current },
// `current` a new word with its row `passed` (it rolls on past him).
//   'right'  his lane is the row's right one, steered or not (the kid may
//            have read it and stayed): the slots filled with the word's
//            letters, locked; the status is left to main.js, which settles
//            the word correct (as screw.js leaves 'correct' to settle)
//   'wrong'  another lane, and he was steered: status 'wrong'; main.js plays
//            it as classic's wrong check (a bulb, the word's misses,
//            hintGate on the second, revealRun on the third or the last
//            bulb), then nextRow
//   'idle'   another lane, and nobody steered: nothing is counted; main.js
//            then makes a waiting row (nextRow with `wait`)
//   'none'   nothing changes (the same word): the word is answered, it has
//            no row, its row has not started or waits, or has passed
export function pass(current) {
    const none = { kind: 'none', current };
    if (answered(current) || !rolling(current.row) || current.row.passed) return none;
    const row = { ...current.row, passed: true };
    if (current.lane === row.right) return { kind: 'right', current: { ...filled(current), row } };
    if (current.steered) return { kind: 'wrong', current: { ...current, row, status: 'wrong' } };
    return { kind: 'idle', current: { ...current, row } };
}

// The next row (BACKLOG B-239: main.js, RUN.gapMs after a wrong or idle
// pass): the same words, the lanes shuffled again, the right word always in
// another lane than on the row before (so the kid reads them again, not
// where it was), the other words at random; `seq` one more; it starts rolling
// at `now`, or with `wait` (after an idle pass) it waits at the right edge
// until a tap (steer). The word plays on: status 'playing', `steered` false;
// `hint` is kept (the right sign glows on every row from the second miss).
// A row's own trip (`ms`, a letters row's; BACKLOG B-260) is kept, so the
// same letters come again at the same speed. The same word when it is
// answered or has no row.
export function nextRow(current, now, rand = Math.random, { wait = false } = {}) {
    if (answered(current) || !current.row) return current;
    const { row } = current;
    const lanes = row.words.map((w, i) => i);
    const moves = lanes.filter((i) => i !== row.right);
    const right = moves.length ? moves[Math.floor(rand() * moves.length)] : row.right;
    const others = shuffle(row.words.filter((w, i) => i !== row.right), rand);
    const words = lanes.map((i) => (i === right ? row.words[row.right] : others.shift()));
    return {
        ...current,
        status: 'playing',
        steered: false,
        row: { words, right, ...('ms' in row ? { ms: row.ms } : {}), seq: row.seq + 1, startAt: wait ? null : now, heldMs: 0, heldAt: null,
            waiting: !!wait, passed: false },
    };
}

// His help on the word's second miss (BACKLOG B-239: main.js applies it with
// the wrong pass, as classic's giveHint): the right sign glows, on this row
// and every row after (`hint`). The same word when it already glows or the
// word is answered.
export function hintGate(current) {
    if (answered(current) || current.hint) return current;
    return { ...current, hint: true };
}

// The reveal (the word's third miss, or the round's last bulb gone; bulbs.js
// missKind; BACKLOG B-239 applies it with the wrong pass): he takes the
// row's right lane himself and passes it, the slots filled with the word's
// letters, locked, status 'revealed'; steer does nothing after. The same
// word when it is already answered.
export function revealRun(current) {
    if (answered(current)) return current;
    const lane = current.row && inLane(current.row.right) ? current.row.right : current.lane;
    return { ...filled(current), lane, status: 'revealed' };
}
