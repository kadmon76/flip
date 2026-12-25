// letterrun.js — the runner's letters mode, its pure part (BACKLOG B-260,
// M8d; PROGRESSION.md "Games"). A spelling game on the runner's track: the
// TV shows the word's picture, the word's slots show from the start, and
// rows of gates roll in from the track's right edge toward the robot, one
// gate per lane, each holding one letter on a letter block. One lane holds
// the next empty slot's letter, the other two wrong ones (a letter a
// beginner mixes it up with, and a later letter of the word, so the kid must
// know the order). The kid steers him (runner.js steer: a tap on a lane, a
// swipe, the arrow keys) and the lane he is in when the row reaches him
// decides. The right letter is caught: it goes into the next slot, locked,
// and the next letter's row comes, a little quicker for each letter caught
// on the word (LETTERS, letterMs). When the last slot fills the word is
// spelled (main.js settles it correct). Another letter he was steered into
// is classic's wrong check (main.js: a bulb off, one of the word's own
// misses, the letter's block glowing from its second miss, hintLetter, the
// reveal on its third or on the round's last bulb, revealLetters), and then
// the same three letters come again with the lanes shuffled. A row that
// reaches him at another letter with no tap on the track since it appeared
// counts as no answer: nothing is lost, and the same letters wait at the
// edge for a tap.
//
// This module is the pure part: the numbers (LETTERS, letterMs), a row's
// letters (letterRow), the word as the play screen keeps it (lettersWord:
// classic's `current` plus his lane and the row) and the transitions
// (catchPass, letterNext, hintLetter, revealLetters). Its clock and its
// steering are the runner's (runner.js rowAt, passAt, holdRow, resumeRow,
// startRow, steer, nextRow, RUN), imported and re-exported unchanged, so a
// letters row rolls as a gates row does, at its own trip (`ms`, runner.js
// rowMs), and gates mode plays as before. No DOM, no storage and no module
// state; every transition returns a new word and never changes the one it
// is given (the same word comes back when nothing changes). A Django test
// runs it through node. Its play screen is BACKLOG B-261's: main.js plays
// it (PLAYS.letters: its words, its row timers, letterPass on each pass),
// and runnerview.js draws its rows as gates of letter blocks. Its first time
// is BACKLOG B-263's: the demo word's first LETTERS.demoRows rows wait at the
// right edge (main.js), and coach.js lettersCoach reads LETTERS for them.
//
// The row (`current.row`): runner.js's row (words, right, seq, startAt,
// heldMs, heldAt, waiting, passed; see its header), with `words` one letter
// per lane, the top lane first, and `right` the lane of the slot's letter,
// plus `ms`, its own trip from the track's right edge to him (letterMs), and
// `slot`, the slot whose letter it asks for (so letterNext can tell a row
// that was caught from one that comes again).

import { RUN, rowAt, passAt, holdRow, resumeRow, startRow, steer, nextRow } from './runner.js';
import { CONFUSIONS, shuffle } from './round.js';
import { stageRules } from './stage.js';
import { isBreak } from './layout.js';

// The letters mode plays on the runner's clock and steering, unchanged.
export { RUN, rowAt, passAt, holdRow, resumeRow, startRow, steer };

// The letters mode's numbers (starting values the human tunes, DECISIONS
// 2026-12-24, BACKLOG B-260):
//   approachMs  a letter row's trip from the track's right edge to him, for
//               the word's first letter to catch
//   stepMs      that much quicker for each letter caught on the word
//   minMs       never quicker than that (letterMs)
//   catchGapMs  from a caught letter to the next letter's row rolling in:
//               the time the caught row takes to roll off (runnerview.js
//               TRACK.exitMs), so one row is on the track at a time (main.js,
//               BACKLOG B-261; after a wrong or idle pass the gap is
//               RUN.gapMs, as in gates mode)
//   demoRows    on a new game's demo word (BACKLOG B-263, the player's first
//               letters round's first word), its first that many rows (by
//               `seq`, 1 and up) wait at the track's right edge for the kid's
//               tap while coach.js's ghost mitten taps the right letter's
//               block (lettersCoach); from the next one on they roll. The
//               first waits as the runner's demo row does (main.js onTuned,
//               startRow's `wait`), the later ones by main.js lettersNext
//               (letterNext's `wait`); at least 1
export const LETTERS = {
    approachMs: 3600,
    stepMs: 150,
    minMs: 2700,
    catchGapMs: 500,
    demoRows: 2,
};

// A letter row's trip (ms) once the kid has caught `caught` letters on the
// word: the larger of LETTERS.minMs and LETTERS.approachMs less
// LETTERS.stepMs per letter caught (3600, 3450, ... 2700 from the sixth on).
// A fraction counts its whole letters; anything that is not a finite number
// above 0 counts as none.
export function letterMs(caught) {
    const n = Number.isFinite(caught) && caught > 0 ? Math.floor(caught) : 0;
    return Math.max(LETTERS.minMs, LETTERS.approachMs - LETTERS.stepMs * n);
}

// --- A row's letters ---

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

// The letters a beginner mixes `letter` up with (round.js CONFUSIONS), in
// the table's order: one for most, two for c (k, s), s (z, c), e (i, a) and
// i (e, y), none for a letter in no pair.
function partnersOf(letter) {
    const out = [];
    for (const [a, b] of CONFUSIONS) {
        const other = a === letter ? b : b === letter ? a : null;
        if (other !== null && !out.includes(other)) out.push(other);
    }
    return out;
}

// A row's letters (BACKLOG B-260): { words, right }, one letter per lane
// (RUN.lanes, the top first) and `right` the lane of the letter of slot
// `index` of `word` (a string). The other letters are never it and never
// one twice: first one of its CONFUSIONS partners, when it has one (at
// random when it has two); then a later letter of the word, the nearest
// after it first, else an earlier one, the nearest before it first (the
// order test); then a random letter of the alphabet for each place still
// empty. The lanes are random. The same `rand` gives the same row. Null
// when `index` is not a slot of `word`.
export function letterRow(word, index, rand = Math.random) {
    const letters = typeof word === 'string' ? word.split('') : [];
    if (!Number.isInteger(index) || index < 0 || index >= letters.length) return null;
    const letter = letters[index];
    const row = [letter];
    const free = (ch) => !row.includes(ch);
    const partners = partnersOf(letter).filter(free);
    if (partners.length && row.length < RUN.lanes) {
        row.push(partners.length > 1 ? partners[Math.floor(rand() * partners.length)] : partners[0]);
    }
    const later = [...letters.slice(index + 1), ...letters.slice(0, index).reverse()].find(free);
    if (later !== undefined && row.length < RUN.lanes) row.push(later);
    while (row.length < RUN.lanes) {
        const left = ALPHABET.filter(free);
        row.push(left[Math.floor(rand() * left.length)]);
    }
    const words = shuffle(row, rand);
    return { words, right: words.indexOf(letter) };
}

// --- The word ---

// Whether `lane` is one of the track's lanes (as runner.js's).
const inLane = (lane) => Number.isInteger(lane) && lane >= 0 && lane < RUN.lanes;

// The first empty slot of the word, or -1.
const nextSlot = (current) => (Array.isArray(current.placed) ? current.placed.findIndex((p) => !p) : -1);

// The letters caught on the word so far: its filled slots but the given
// one (stage 1's first letter, a `given` block in `tray`).
function caughtOf(current) {
    const given = new Set((current.tray || []).filter((t) => t.given).map((t) => t.id));
    return current.placed.filter((p) => p && !given.has(p.tileId)).length;
}

// The row asking for slot `slot` of `word` (letterRow), `ms` its trip, not
// rolling yet unless `startAt` is given; null when there is no such slot.
function rowFor(word, slot, ms, rand, { seq = 1, startAt = null, waiting = false } = {}) {
    const r = letterRow(word, slot, rand);
    if (!r) return null;
    return { words: r.words, right: r.right, ms, slot, seq, startAt, heldMs: 0, heldAt: null, waiting, passed: false };
}

// A letters word as the play screen keeps it (state.current; BACKLOG
// B-260): classic's shape where the shared code reads it (round.js
// makeWord: word, image, audio, break, tray, placed, status, rightAtCheck,
// justPulled, filledOnce, boosts; and misses, BACKLOG B-231; null, false or
// 0 where this game has no lever or boost, as runner.js runnerWord), plus:
//   letters   true: the runner's letters mode (a gates word has none)
//   lane      his lane (0 the top); he keeps it from word to word, main.js
//             passes in the last word's (a lane out of range reads as 1)
//   row       the first empty slot's letter row (letterRow) at its own trip,
//             letterMs(0), not started yet: main.js starts it RUN.leadMs
//             after the picture's lock (runner.js startRow)
//   hint      the row's right letter glows (from the word's second miss,
//             hintLetter, until that letter is caught: a catch clears it)
//   steered   a tap on the track since the row appeared (runner.js steer)
//   tileIds   per letter, the tile id its block takes in its slot (fresh
//             from `newId()`, main.js's tile ids, unique over the session,
//             so card.js can key the block to it)
// The slots show from the start (the kid spells the word). On stage 1
// (stageRules givenFirst) the first letter is a locked block in its slot,
// marked `given` in `tray`, as screw.js boardWord; there are no extra
// letters on any stage (the rows' wrong letters take their place). `tray`
// holds only the blocks in slots; there is no bench.
export function lettersWord(entry, stage, newId, rand = Math.random, lane = 1) {
    const letters = entry.word.split('');
    const tileIds = letters.map(() => newId());
    const placed = new Array(letters.length).fill(null);
    const tray = [];
    if (stageRules(stage).givenFirst && letters.length > 0) {
        tray.push({ id: tileIds[0], letter: letters[0], used: true, given: true });
        placed[0] = { letter: letters[0], tileId: tileIds[0], locked: true };
    }
    return {
        word: entry.word,
        image: entry.image,
        audio: entry.audio,
        break: isBreak(entry.break, letters.length) ? entry.break : null,
        tray,
        placed,
        status: 'playing',
        rightAtCheck: null,
        justPulled: false,
        filledOnce: placed.map(Boolean),
        boosts: 0,
        misses: 0,
        letters: true,
        lane: inLane(lane) ? lane : 1,
        row: rowFor(entry.word, placed.findIndex((p) => !p), letterMs(0), rand),
        hint: false,
        steered: false,
        tileIds,
    };
}

// --- The transitions ---

// The word still plays: a letters word, not correct or revealed, with an
// empty slot left (a word spelled that main.js has not settled yet is not).
const open = (current) => !!current && current.letters === true && Array.isArray(current.placed)
    && current.status !== 'correct' && current.status !== 'revealed' && current.placed.some((p) => !p);

// The row is on the clock: started and not waiting (as runner.js's).
const rolling = (row) => !!row && !row.waiting && Number.isFinite(row.startAt);

// `current` with the slots `slots` filled with their letters, each a locked
// block of its tile id (`tileIds`), added to `tray` as used: the letters
// land as the screw puzzle's do (nothing moves a letter once it is in).
function fill(current, slots) {
    const letters = current.word.split('');
    const ids = Array.isArray(current.tileIds) ? current.tileIds : [];
    const placed = current.placed.map((p, i) => (slots.includes(i) ? { letter: letters[i], tileId: ids[i], locked: true } : p));
    const before = Array.isArray(current.filledOnce) ? current.filledOnce : current.placed.map(Boolean);
    return {
        ...current,
        placed,
        tray: [...(current.tray || []), ...slots.map((i) => ({ id: ids[i], letter: letters[i], used: true }))],
        filledOnce: placed.map((p, i) => !!before[i] || slots.includes(i)),
        justPulled: false,
    };
}

// The row reaches him (main.js at runner.js passAt; BACKLOG B-261):
// { kind, current }, `current` a new word with its row `passed` (it rolls on
// past him).
//   'right'    his lane is the row's right one, steered or not (the kid may
//              have read it and stayed): the letter goes into the first
//              empty slot, a locked block of the slot's tile id; `hint`
//              false; the status stays as it was ('playing'); main.js brings
//              the next row LETTERS.catchGapMs later (letterNext)
//   'spelled'  as 'right', and that was the last empty slot: the status is
//              left to main.js, which settles the word correct (as runner.js
//              pass leaves it)
//   'wrong'    another lane, and he was steered: status 'wrong', nothing
//              placed; main.js plays it as classic's wrong check (a bulb, the
//              word's misses, hintLetter on the second, revealLetters on the
//              third or the last bulb), then letterNext
//   'idle'     another lane, and nobody steered: nothing is counted; main.js
//              then makes a waiting row (letterNext with `wait`)
//   'none'     nothing changes (the same word): the word is answered (or not
//              a letters word), it has no row, its row has not started or
//              waits, or has passed
export function catchPass(current) {
    const none = { kind: 'none', current };
    if (!open(current) || !rolling(current.row) || current.row.passed) return none;
    const row = { ...current.row, passed: true };
    if (current.lane === row.right) {
        const caught = { ...fill(current, [nextSlot(current)]), row, hint: false };
        return { kind: caught.placed.every(Boolean) ? 'spelled' : 'right', current: caught };
    }
    if (current.steered) return { kind: 'wrong', current: { ...current, row, status: 'wrong' } };
    return { kind: 'idle', current: { ...current, row } };
}

// The next row, once the row has passed him (BACKLOG B-261: main.js,
// LETTERS.catchGapMs after a right pass, RUN.gapMs after a wrong or idle
// one): after a right pass a new row for the next empty slot (letterRow),
// its trip letterMs of the letters caught so far; after a wrong or idle
// pass the same letters with the lanes shuffled, the right one in another
// lane, at the same trip (runner.js nextRow). `seq` one more; it starts
// rolling at `now`, or with `wait` (after an idle pass) it waits at the
// right edge until a tap (runner.js steer). The word plays on: status
// 'playing', `steered` false; `hint` is kept. The same word when it is
// answered, has no row, or its row has not passed yet.
export function letterNext(current, now, rand = Math.random, { wait = false } = {}) {
    if (!open(current) || !current.row || !current.row.passed) return current;
    const { row } = current;
    const slot = nextSlot(current);
    if (slot === row.slot) {
        const again = nextRow(current, now, rand, { wait });
        return { ...again, row: { ...again.row, slot } };
    }
    const next = rowFor(current.word, slot, letterMs(caughtOf(current)), rand, { seq: row.seq + 1, startAt: wait ? null : now, waiting: !!wait });
    return { ...current, status: 'playing', steered: false, row: next };
}

// His help on the word's second miss (BACKLOG B-261: main.js applies it with
// the wrong pass, as classic's giveHint): the row's right letter glows, on
// this row and every row after until it is caught (`hint`; catchPass clears
// it, so the next letters are the kid's again). The same word when it
// already glows or the word is answered.
export function hintLetter(current) {
    if (!open(current) || current.hint) return current;
    return { ...current, hint: true };
}

// The reveal (the word's third miss, or the round's last bulb gone; bulbs.js
// missKind; BACKLOG B-261 applies it with the wrong pass): he takes the
// row's right lane himself, every empty slot is filled with its letter,
// locked, and the status is 'revealed'; steer and catchPass do nothing
// after. The same word when it is already answered.
export function revealLetters(current) {
    if (!open(current)) return current;
    const empty = current.placed.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
    const lane = current.row && inLane(current.row.right) ? current.row.right : current.lane;
    return { ...fill(current, empty), lane, status: 'revealed' };
}
