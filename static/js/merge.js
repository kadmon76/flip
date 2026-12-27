// merge.js — merge sorting's pure part (BACKLOG B-264, M8e; PROGRESSION.md
// "Games"). A recognition game on the player's solved words across themes:
// same-theme word cards merge into crates, crates into the full bin. The
// round's five cards (3 of the round's theme and 2 of one other theme,
// mergeRound) are dealt at random into the board's five places, with no
// picture (the TV stays off until a word is answered, since the picture
// would give the theme away). The kid drags a pile (a card, or a crate of
// cards) onto another pile, and the two join when they are of the same
// theme. A pile that holds every card of its theme on the board is its
// theme's full bin and takes no more drags. A right join answers its loose
// cards (main.js settles them, the TV tuning in to the first one's
// picture); a join of another theme is classic's wrong check (main.js: a
// bulb off, one miss for the loose card in it, his hint on its second miss,
// the reveal on its third or on the round's last bulb).
//
// This module is the pure part: the numbers (MERGE), the round's cards
// (mergeRound), the board (makeBoard) and its helpers (pileAt, fullOf,
// done, partnerOf, roundEnds), the transitions (join, hintOn, revealOf,
// stop) and the word on the TV as the play screen keeps it (mergeWord,
// classic's `current` plus its theme and the word a two-card join answered
// with it; mergeWait, the turn before the board's first answer). No DOM,
// no storage and no module state; every transition returns a new board
// and never changes the one it is given (the same board comes back when
// nothing changes). A Django test runs it through node. Its play screen is
// BACKLOG B-265's: main.js plays it (startRound, PLAYS.merge), mergeview.js
// draws its board and character.js reads its partner pile (partnerOf), as
// does coach.js for its first-time demo's pair (BACKLOG B-267).

import { binThemes, SORT } from './sort.js';

// Merge sorting's numbers (starting values the human tunes, DECISIONS
// 2026-12-25):
//   cards  the round's theme's cards, then the other theme's (each at
//          least 2, so every card has a pile of its theme to join)
//   size   their sum: the round's cards and the board's places
export const MERGE = {
    cards: [3, 2],
    size: 5,
};

// --- The round ---

// A theme's word name from its `words` entry (state.themes' `{ word,
// image }`, or a name), else null.
const nameOf = (w) => (typeof w === 'string' ? w : w && typeof w.word === 'string' ? w.word : null);

// The first theme of `themes` (state.themes) named `name`, else null.
function themeNamed(themes, name) {
    return (Array.isArray(themes) ? themes : []).find((t) => t && t.name === name) || null;
}

// The words of `theme` (state.themes' entry, { name, words }) the player
// has solved (progress.js `solved` of `progress`, every theme's) and the
// theme's data still has, each once, in the theme's own order (as sort.js
// counts a bin's words).
function solvedIn(progress, theme) {
    const all = progress && typeof progress === 'object' ? progress : {};
    const own = theme ? all[theme.name] : null;
    const solved = new Set(own && Array.isArray(own.solved) ? own.solved : []);
    const names = (theme && Array.isArray(theme.words) ? theme.words : []).map(nameOf).filter((w) => w !== null && solved.has(w));
    return names.filter((w, i) => names.indexOf(w) === i);
}

// A shuffled copy of `arr` (Fisher-Yates, as round.js shuffle).
function shuffled(arr, rand) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// A merge round (BACKLOG B-264): { themes: [theme, other], words }, or null
// when sort.js binThemes (the themes with at least SORT.perTheme solved
// words their data still has) gives fewer than SORT.minThemes themes or
// `theme`, the round's, is not among them (main.js then plays classic, as
// a sorting round falls back). `other` is a random one of the other bin
// themes. `words`, [{ word, theme }]: MERGE.cards[0] random solved words
// of `theme` and MERGE.cards[1] of `other`, only words a theme's `words`
// still has (each pool in the theme's own order, so the same `rand` gives
// the same round whatever order the save lists them in), then shuffled. No
// word comes twice (a word in two themes' data, never so in the data, is
// taken once). A theme with fewer solved words than its cards gives the
// ones it has (never with SORT.perTheme 3). The same `rand` gives the same
// round.
export function mergeRound(progress, themes, theme, rand = Math.random) {
    const bins = binThemes(progress, themes);
    if (bins.length < SORT.minThemes || !bins.includes(theme)) return null;
    const others = bins.filter((name) => name !== theme);
    const other = others[Math.min(others.length - 1, Math.floor(rand() * others.length))];
    const taken = new Set();
    const words = [];
    [theme, other].forEach((name, i) => {
        const pool = solvedIn(progress, themeNamed(themes, name)).filter((w) => !taken.has(w));
        for (const word of shuffled(pool, rand).slice(0, MERGE.cards[i])) {
            taken.add(word);
            words.push({ word, theme: name });
        }
    });
    return { themes: [theme, other], words: shuffled(words, rand) };
}

// --- The board ---

// The round's board (state.round.board; BACKLOG B-264) from mergeRound's
// `words`: { piles, misses, hint, answered, over }.
//   piles     one { id, theme, cards, place, full } per word, in place `i`
//             for word `i` (the board's places, 0 to MERGE.size - 1; the
//             view maps them, BACKLOG B-265). `id` is `p<i>`, the place it
//             was dealt into; a joined pile keeps its target's id and
//             place, so a pile never moves and its id stays `p<place>`.
//             `cards` are its words, the oldest first: the last is its
//             front card (on a crate the newest, in front). `full` is true
//             for a pile that holds every card of its theme on the board
//             (fullOf): its theme's full bin. In place order; a place
//             emptied by a join has none.
//   misses    per word (an object keyed by the word), its own wrong joins
//   hint      the word whose hint shows (hintOn), or null
//   answered  the words answered so far, in the order they were answered
//   over      true once the board takes no more joins (stop)
// An entry that is not { word } leaves its place empty.
export function makeBoard(words) {
    const list = Array.isArray(words) ? words : [];
    const piles = list
        .map((w, i) => (w && typeof w.word === 'string' ? { id: `p${i}`, theme: w.theme, cards: [w.word], place: i, full: false } : null))
        .filter(Boolean);
    const board = { piles, misses: Object.fromEntries(piles.map((p) => [p.cards[0], 0])), hint: null, answered: [], over: false };
    return { ...board, piles: piles.map((p) => ({ ...p, full: fullOf(board, p) })) };
}

// The pile in place `place` of `board`, or null (an empty place, or not a
// place).
export function pileAt(board, place) {
    if (!board || !Array.isArray(board.piles)) return null;
    return board.piles.find((p) => p.place === place) || null;
}

// Whether `pile` holds every card of its theme on `board`: its theme's
// full bin.
export function fullOf(board, pile) {
    if (!board || !Array.isArray(board.piles) || !pile || !Array.isArray(pile.cards) || !pile.cards.length) return false;
    const all = board.piles.filter((p) => p.theme === pile.theme).reduce((n, p) => n + p.cards.length, 0);
    return pile.cards.length === all;
}

// Whether every pile of `board` is full: every theme's cards are in its
// bin.
export function done(board) {
    return !!board && Array.isArray(board.piles) && board.piles.every((p) => fullOf(board, p));
}

// The pile holding `word`, or null.
function pileOf(board, word) {
    if (!board || !Array.isArray(board.piles)) return null;
    return board.piles.find((p) => p.cards.includes(word)) || null;
}

// The pile of `word`'s theme it should join (his hint points at it, the
// reveal flies it there): the biggest pile of its theme other than its
// own, the lower place on a tie. Null when the word is not on the board or
// its theme has no other pile.
export function partnerOf(board, word) {
    const own = pileOf(board, word);
    if (!own) return null;
    return board.piles
        .filter((p) => p !== own && p.theme === own.theme)
        .reduce((best, p) => (!best || p.cards.length > best.cards.length
            || (p.cards.length === best.cards.length && p.place < best.place) ? p : best), null);
}

// Whether the round ends (main.js, in place of bulbs.js roundOver, BACKLOG
// B-265): the board is done or stopped, or no bulb is left (`lives`, the
// round's bulbs lit).
export function roundEnds(board, lives) {
    return (!!board && (board.over === true || done(board))) || !(lives > 0);
}

// --- The transitions ---

// A loose pile's card (a pile of one card: a card that has joined nothing
// yet, so it has no answer), else null.
const looseCard = (pile) => (pile.cards.length === 1 ? pile.cards[0] : null);

// Pile `drag` joined onto pile `target` (the same theme): one pile in the
// target's place with its id, the target's cards then the dragged pile's,
// so the dragged pile's newest card is in front; the dragged pile's place
// empties. { board, answered, full }: `answered`, the loose cards of the
// two (the dragged one first), joins the board's; `full`, the pile is now
// its theme's full bin; a join of the hinted card clears the hint.
function merged(board, drag, target) {
    const answered = [drag, target].map(looseCard).filter((w) => w !== null);
    const joined = { ...target, cards: [...target.cards, ...drag.cards] };
    const piles = board.piles.filter((p) => p !== drag).map((p) => (p === target ? joined : p));
    const hinted = board.hint !== null && joined.cards.includes(board.hint);
    const next = { ...board, piles, answered: [...board.answered, ...answered], hint: hinted ? null : board.hint };
    const full = fullOf(next, joined);
    return { board: { ...next, piles: piles.map((p) => (p === joined ? { ...joined, full } : p)) }, answered, full };
}

// The pile in place `from` let go over the pile in place `to` (BACKLOG
// B-265: a drag let go over another pile's place): { kind, board,
// answered, missed, full }.
//   'none'   nothing changes (the same board; `answered` empty, `missed`
//            null, `full` false): `from` is `to`, either place is empty
//            (or not a place), the pile in `from` is a full bin, or the
//            board is over
//   'right'  the same theme: the piles become one in place `to` (merged),
//            place `from` empties; `answered` lists the loose cards of the
//            two (the dragged one first), and they join `board.answered`;
//            `full` is true when the pile is now its theme's full bin; a
//            join of the hinted card clears `hint`; `missed` null
//   'wrong'  another theme: no pile moves; `missed` is the dragged pile's
//            card when it is loose, else the target's when it is loose,
//            else null (two crates, or a crate dropped on a full bin: their
//            words are answered already), and its `misses` count one more
//            (the same board when `missed` is null); `answered` empty,
//            `full` false. main.js plays it as classic's wrong check (a
//            bulb, the missed card's hint on its second miss, the reveal
//            on its third or on the last bulb)
export function join(board, from, to) {
    const none = { kind: 'none', board, answered: [], missed: null, full: false };
    if (!board || board.over === true || from === to) return none;
    const drag = pileAt(board, from);
    const target = pileAt(board, to);
    if (!drag || !target || fullOf(board, drag)) return none;
    if (drag.theme === target.theme) return { kind: 'right', ...merged(board, drag, target), missed: null };
    const missed = looseCard(drag) !== null ? looseCard(drag) : looseCard(target);
    if (missed === null) return { kind: 'wrong', board, answered: [], missed, full: false };
    const misses = { ...board.misses, [missed]: (board.misses[missed] || 0) + 1 };
    return { kind: 'wrong', board: { ...board, misses }, answered: [], missed, full: false };
}

// His help on a card's second miss (BACKLOG B-265 applies it with the
// wrong join, as classic's giveHint): `hint` is the word (the card glows
// amber with its partner pile, partnerOf, and the robot points at it). The
// same board when it is already the hint, or the word is not on the board
// or already answered.
export function hintOn(board, word) {
    if (!board || board.hint === word || !pileOf(board, word) || board.answered.includes(word)) return board;
    return { ...board, hint: word };
}

// The reveal (a card's third miss, or the round's last bulb gone; BACKLOG
// B-265 applies it with the wrong join): the card flies onto its partner
// pile (partnerOf) by itself, as a right join of its pile onto that one:
// { board, answered }, `answered` the word, then the partner's card when
// the partner is loose (main.js: the word revealed, the partner's correct).
// It is taken on a stopped board too (main.js may stop the board on the
// same wrong join). The same board and no answer when the word is not a
// loose card on the board or has no partner.
export function revealOf(board, word) {
    const own = pileOf(board, word);
    const partner = partnerOf(board, word);
    if (!own || !partner || looseCard(own) !== word || board.answered.includes(word)) return { board, answered: [] };
    const out = merged(board, own, partner);
    return { board: out.board, answered: out.answered };
}

// The board takes no more joins (BACKLOG B-265: the round's last bulb has
// gone off, or main.js as its last bin fills): `over` true. The same board when it is over already.
export function stop(board) {
    if (!board || board.over === true) return board;
    return { ...board, over: true };
}

// --- The word on the TV ---

// The word on the TV as the play screen keeps it (state.current; BACKLOG
// B-264): classic's shape where the shared code reads it (round.js
// makeWord: word, image, audio, break, tray, placed, status, rightAtCheck,
// justPulled, filledOnce, boosts; and misses, BACKLOG B-231; as sort.js
// sortWord: no bench, so `tray` is empty, and slots that never fill,
// `placed` all null, so nothing reads the word as spelled; `break` the
// entry's, as layout.js isBreak takes it), plus:
//   merge   true: a merge word
//   theme   its theme (its card's)
//   held    false: the TV shows its picture (it tunes in as the word is
//           answered)
//   pair    the other word a two-card join answered with it (his Correct
//           moment says it after this one), or null
//   status  its status (`status`, 'playing' unless given: main.js settles
//           'correct' at the picture's lock, or gives 'revealed')
//   misses  its own wrong joins (`misses`, the board's, 0 unless given)
//   turn    the turn's id, fresh from `newId()` (main.js's tile ids, unique
//           over the session), so the play screen can key the TV's turn
//           to it, the waiting turn (mergeWait) as well as each answer
export function mergeWord(entry, theme, newId, { pair = null, status = 'playing', misses = 0 } = {}) {
    const letters = entry.word.split('');
    const brk = Number.isInteger(entry.break) && entry.break >= 1 && entry.break < letters.length ? entry.break : null;
    return {
        word: entry.word,
        image: entry.image,
        audio: entry.audio,
        break: brk,
        tray: [],
        placed: new Array(letters.length).fill(null),
        status: typeof status === 'string' ? status : 'playing',
        rightAtCheck: null,
        justPulled: false,
        filledOnce: new Array(letters.length).fill(false),
        boosts: 0,
        misses: Number.isInteger(misses) && misses > 0 ? misses : 0,
        merge: true,
        theme: typeof theme === 'string' ? theme : null,
        held: false,
        pair: typeof pair === 'string' ? pair : null,
        turn: newId(),
    };
}

// The waiting turn before the board's first answer (state.current while
// the cards wait; BACKLOG B-264): mergeWord's fields with no word (`word`,
// `image`, `audio`, `theme` and `pair` null; no slots, `placed` and
// `filledOnce` empty), `held` true (the TV is off), status 'playing'.
export function mergeWait(newId) {
    return {
        word: null,
        image: null,
        audio: null,
        break: null,
        tray: [],
        placed: [],
        status: 'playing',
        rightAtCheck: null,
        justPulled: false,
        filledOnce: [],
        boosts: 0,
        misses: 0,
        merge: true,
        theme: null,
        held: true,
        pair: null,
        turn: newId(),
    };
}
