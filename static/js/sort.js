// sort.js — the sorting bins' pure part (BACKLOG B-256, M8c; PROGRESSION.md
// "Games"). A recognition game: a word card comes with no picture (the TV
// stays off while it waits, since the picture would give the answer away),
// and the kid reads it and puts it in its theme's bin. The bins stand in one
// row in the bench's place, one per theme where the player has solved
// enough words (binThemes), in the theme screen's order, so each bin keeps
// its place from round to round. The cards are the player's solved words of
// those themes (sortRound), so the kid reads only words they have already
// spelled. The right bin answers the word: the card stays in it and the TV
// tunes in to its picture (main.js settles the word at the picture's lock).
// Another bin is classic's wrong check (main.js: a bulb off, one of the
// word's own misses, the right bin's label glowing from its second miss,
// the reveal on its third or on the round's last bulb), and the card springs
// back onto the rail.
//
// This module is the pure part: the numbers (SORT), the bins (binThemes),
// the round's cards (sortRound) and their data and wins files in one
// (mergeData, mergeWins), the word as the play screen keeps it (sortWord:
// classic's `current` plus its theme, the round's bins and where the card
// is) and the transitions (drop, hintBin, revealSort). No DOM, no storage
// and no module state; every transition returns a new word and never
// changes the one it is given (the same word comes back when nothing
// changes). A Django test runs it through node. Its play screen is BACKLOG
// B-257's: main.js (PLAYS.sort) and sortview.js.

import { shuffle } from './round.js';
import { isBreak } from './layout.js';

// The sorting bins' numbers (starting values the human tunes, DECISIONS
// 2026-12-22):
//   size       the round's cards
//   perTheme   the solved words a theme needs (words its data still has)
//              to get a bin
//   minThemes  the bins a round needs at least: below it the game is not
//              played (games.js playable, the table's row, BACKLOG B-257)
//   maxBins    the bins a round has at most (the first in the themes'
//              order)
export const SORT = {
    size: 5,
    perTheme: 3,
    minThemes: 2,
    maxBins: 4,
};

// --- The bins ---

// A theme's word name from its `words` entry (state.themes' `{ word,
// image }`, or a name), else null.
const nameOf = (w) => (typeof w === 'string' ? w : w && typeof w.word === 'string' ? w.word : null);

// The words of `theme` (state.themes' entry, { name, words }) the player
// has solved (progress.js `solved` of `progress`, every theme's) and the
// theme's data still has, each once, in the theme's own order.
function solvedIn(progress, theme) {
    const all = progress && typeof progress === 'object' ? progress : {};
    const own = all[theme.name];
    const solved = new Set(own && Array.isArray(own.solved) ? own.solved : []);
    const names = (Array.isArray(theme.words) ? theme.words : []).map(nameOf).filter((w) => w !== null && solved.has(w));
    return names.filter((w, i) => names.indexOf(w) === i);
}

// The themes of `themes` (state.themes, [{ name, words }]) as an array of
// themes with a name, each once.
function themesOf(themes) {
    const list = (Array.isArray(themes) ? themes : []).filter((t) => t && typeof t.name === 'string');
    return list.filter((t, i) => list.findIndex((u) => u.name === t.name) === i);
}

// The bins (BACKLOG B-256): the names of the themes of `themes` (state.themes,
// in its order: the theme screen's) where the player has solved at least
// SORT.perTheme words (progress.js `solved`, `progress` its load(), every
// theme's) that the theme's `words` still has; the first SORT.maxBins of
// them.
export function binThemes(progress, themes) {
    return themesOf(themes)
        .filter((t) => solvedIn(progress, t).length >= SORT.perTheme)
        .slice(0, SORT.maxBins)
        .map((t) => t.name);
}

// --- The round ---

// A sorting round (BACKLOG B-256): { bins, words }, or null when the bins
// are fewer than SORT.minThemes or the round's `theme` has none (main.js
// then plays classic, BACKLOG B-257). `bins` is binThemes'. `words`, [{ word,
// theme }]: SORT.size of the bin themes' solved words (solvedIn), taken one
// theme at a time in turn, the round's theme first and the others in a
// random order, the same order on every turn; each turn takes a random one
// of the theme's words not yet taken, and a theme with none left is
// skipped. So every bin gets a card while the round has as many as bins (2
// bins: 3 and 2; 3 bins: 2, 2 and 1; 4 bins: 2, 1, 1 and 1). Then the
// words are shuffled. No word comes twice (a word in two themes' data, never
// so in the data, would be taken once). The same `rand` gives the same
// round.
export function sortRound(progress, themes, theme, rand = Math.random) {
    const bins = binThemes(progress, themes);
    if (bins.length < SORT.minThemes || !bins.includes(theme)) return null;
    const byName = new Map(themesOf(themes).map((t) => [t.name, t]));
    const pools = new Map(bins.map((name) => [name, solvedIn(progress, byName.get(name))]));
    const order = [theme, ...shuffle(bins.filter((name) => name !== theme), rand)];
    const taken = new Set();
    const words = [];
    const left = (name) => pools.get(name).filter((w) => !taken.has(w));
    while (words.length < SORT.size && order.some((name) => left(name).length)) {
        for (const name of order) {
            if (words.length >= SORT.size) break;
            const pool = left(name);
            if (!pool.length) continue;
            const word = pool[Math.floor(rand() * pool.length)];
            taken.add(word);
            words.push({ word, theme: name });
        }
    }
    return { bins, words: shuffle(words, rand) };
}

// The data of a sorting round (BACKLOG B-257; pure): every card's entry in
// one data object (state.data: the TV, the picture's life and his voice
// read a word's entry there), from the round's theme's `data` and the
// other bin themes' data files (`others`); the round's theme's entry kept
// where a word is in two (never so in the data). A new object.
export function mergeData(data, others) {
    const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    return Object.assign({}, ...(Array.isArray(others) ? others : []).filter(isObj), isObj(data) ? data : {});
}

// The wins of a sorting round (BACKLOG B-257; pure): one wins file
// (state.wins) holding every card's word's own win, from the round's
// theme's wins file `wins` and the other bin themes' (`others`; each a
// file or null: a theme with none plays the shared win), the round's
// theme's win kept where a word is in two; its other fields (the shared
// `ms`) the round's theme's file's, else the first other's. Null when none
// of them has a file. A new object.
export function mergeWins(wins, others) {
    const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    const files = [wins, ...(Array.isArray(others) ? others : [])].filter(isObj);
    if (!files.length) return null;
    const words = Object.assign({}, ...files.slice(1).reverse().map((f) => (isObj(f.words) ? f.words : {})), isObj(files[0].words) ? files[0].words : {});
    return { ...files[0], words };
}

// --- The word ---

// A sorting word as the play screen keeps it (state.current; BACKLOG
// B-256): classic's shape where the shared code reads it (round.js makeWord:
// word, image, audio, break, tray, placed, status, rightAtCheck, justPulled,
// filledOnce, boosts; and misses, BACKLOG B-231; null, false, 0 or empty
// where this game has none, as runner.js runnerWord: no bench, so `tray` is
// empty, and slots that never fill, `placed` all null, so nothing reads the
// word as spelled), plus:
//   sort    true: a sorting word
//   theme   its bin: the theme its word comes from (one of `bins`)
//   bins    the round's bins (sortRound's), in their order
//   bin     null while the card is on the rail; the bin it is in once
//           answered (a right drop, or the reveal)
//   held    true while the TV holds its picture back (it would give the
//           answer away), until the word is answered
//   hint    the right bin's label glows (from the word's second miss,
//           hintBin)
//   tried   the bins it went into wrong, in order
//   card    the card's id, fresh from `newId()` (main.js's tile ids, unique
//           over the session), so the play screen can key the card's
//           element to it as card.js keys a block to its tile id
export function sortWord(entry, theme, bins, newId) {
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
        sort: true,
        theme,
        bins: Array.isArray(bins) ? [...bins] : [],
        bin: null,
        held: true,
        hint: false,
        tried: [],
        card: newId(),
    };
}

// --- The transitions ---

// The word is answered: correct or revealed, or its card in a bin (a right
// drop main.js has not settled yet).
const answered = (current) => !current || current.status === 'correct' || current.status === 'revealed'
    || (current.bin !== null && current.bin !== undefined);

// The card goes into bin `bin` (a drag let go over the bin's column, or a
// tap on it; BACKLOG B-257): { kind, current }. A drop is taken while the
// word's status is 'playing' or 'wrong' and its card is on the rail (`bin`
// null).
//   'right'  its own theme: the card in the bin (`bin`), the picture no
//            longer held; the status is left to main.js, which settles the
//            word at the picture's lock (as runner.js pass leaves 'correct'
//            to main.js)
//   'wrong'  another of the round's bins: status 'wrong', the bin added to
//            `tried`, the card back on the rail (`bin` stays null); main.js
//            plays it as classic's wrong check (a bulb, the word's misses,
//            hintBin on the second, revealSort on the third or the last
//            bulb)
//   'none'   nothing changes (the same word): the word is answered (or its
//            status is neither), it is not a sorting word, or `bin` is not
//            one of its bins
export function drop(current, bin) {
    const none = { kind: 'none', current };
    if (!current || (current.status !== 'playing' && current.status !== 'wrong') || current.bin !== null) return none;
    if (!Array.isArray(current.bins) || !current.bins.includes(bin)) return none;
    if (bin === current.theme) return { kind: 'right', current: { ...current, bin, held: false } };
    return { kind: 'wrong', current: { ...current, status: 'wrong', tried: [...current.tried, bin] } };
}

// His help on the word's second miss (BACKLOG B-257: main.js applies it with
// the wrong drop, as classic's giveHint): the right bin's label glows
// (`hint`). The same word when it already glows or the word is answered.
export function hintBin(current) {
    if (answered(current) || current.hint) return current;
    return { ...current, hint: true };
}

// The reveal (the word's third miss, or the round's last bulb gone; bulbs.js
// missKind; BACKLOG B-257 applies it with the wrong drop): the card goes
// into its own bin by itself, the picture no longer held, status
// 'revealed'. The same word when it is already answered.
export function revealSort(current) {
    if (answered(current)) return current;
    return { ...current, bin: current.theme, held: false, status: 'revealed' };
}
