// newgame.js — a new game opens (BACKLOG B-237, PROGRESSION.md "Games"):
// the player's record of the new-game moments they have had (the crate
// that brings a game's icon to the stage map's shelf, crate.js) and of
// the first-time demos they have had (the ghost mitten on a new game's
// first word, coach.js), each once per game.
//
// Persisted in localStorage `flip.newgame.v1`, kept per player (players.js
// keyOf: `flip.newgame.v1@p1`), read and written only here, every read
// and write in try/catch. The stored value is JSON `{ moments: [id, ...],
// demos: [id, ...] }`: ids of games.js GAMES other than classic (always
// there, no moment and no demo), each once, in GAMES order; anything else
// is dropped on read (clean). No DOM and no module state: every call reads
// the store, so a Django test runs it through node with a fake
// `globalThis.localStorage`.
//
// The pure part: `clean`, `newGames` (the games unlocked whose moment the
// player has not had: they just unlocked), `shelfOf` (the icons on the
// stage map's shelf), `needsDemo` and `freeMiss` (the demo word's first
// wrong tap or pass costs no bulb, bulbs.js afterCheck, as the tutorial word's).

import { keyOf } from './players.js';
import { GAMES, CLASSIC, unlocked } from './games.js';

// Kept per player (players.js keyOf).
export const KEY = 'flip.newgame.v1';

// The games with a first-time demo on their first word (coach.js
// demoCoach: the runner's runnerCoach, BACKLOG B-241, and the screw
// puzzle's screwCoach, B-237), in GAMES order; a later game adds its id
// with its own.
export const DEMOS = ['runner', 'screw'];

const EMPTY = { moments: [], demos: [] };

// `raw` (anything) as a record: `moments` and `demos` the ids of `games`
// other than classic that `raw` lists, each once, in `games` order. A new
// object; `raw` is not changed.
export function clean(raw, games = GAMES) {
    const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const ids = (list) => {
        const had = new Set(Array.isArray(list) ? list : []);
        return (Array.isArray(games) ? games : []).map((g) => g && g.id).filter((id) => id && id !== CLASSIC && had.has(id));
    };
    return { moments: ids(r.moments), demos: ids(r.demos) };
}

// The games the player has unlocked (games.js unlocked, from `progress`,
// progress.js load(), and `themes`, state.themes) whose new-game moment is
// not in `record` yet: the games that just unlocked, in `games` order
// (classic never: it is there from the start). Empty before any unlock.
// `had` goes to unlocked too (BACKLOG B-239), so a game the player was
// given stays theirs when the table moves it to a later stage.
export function newGames(progress, themes, record, games = GAMES) {
    const had = clean(record, games).moments;
    return unlocked(progress, themes, games, had).filter((id) => id !== CLASSIC && !had.includes(id));
}

// The stage map's shelf of game icons (crate.js, stagemap.js): classic,
// then every game whose moment the player has had, in `games` order, each
// `{ id, arriving }`; `arriving` is true for `crate`, the game whose
// crate plays now (its slot waits empty until its icon lands).
export function shelfOf(record, crate, games = GAMES) {
    const had = clean(record, games).moments;
    return [CLASSIC, ...had].map((id) => ({ id, arriving: id === crate }));
}

// Whether a round of `game` starts with its first-time demo: a game with
// a demo (DEMOS) whose demo is not in `record` yet.
export function needsDemo(record, game) {
    return typeof game === 'string' && DEMOS.includes(game) && !clean(record).demos.includes(game);
}

// Whether a wrong tap is free (bulbs.js afterCheck's third argument, as on
// the tutorial word): on the demo word (`demo`, state.demo), its first
// wrong tap (the screw puzzle's wrong bolt; the runner's wrong pass,
// BACKLOG B-241), the word's `misses` before it 0.
export function freeMiss(demo, misses) {
    return !!demo && !(misses > 0);
}

// The store, or null. Reading `localStorage` itself can throw when the
// browser blocks storage.
function storage() {
    try {
        return globalThis.localStorage || null;
    } catch {
        return null;
    }
}

// The current player's record. Never throws; missing or broken data reads
// as none had.
export function load() {
    const store = storage();
    let raw = null;
    try {
        raw = store ? store.getItem(keyOf(KEY)) : null;
    } catch {
        return clean(EMPTY);
    }
    if (typeof raw !== 'string') return clean(EMPTY);
    try {
        return clean(JSON.parse(raw));
    } catch {
        return clean(EMPTY);
    }
}

function save(record) {
    const store = storage();
    if (!store) return;
    try {
        store.setItem(keyOf(KEY), JSON.stringify(record));
    } catch {
        // quota or private mode: the game still plays, nothing to do
    }
}

// Note `list`'s `id` (a game of GAMES other than classic) as had; returns
// the record after it. Nothing is written for any other id or one had.
function mark(list, id) {
    const record = load();
    const games = GAMES.map((g) => g.id);
    if (id === CLASSIC || !games.includes(id) || record[list].includes(id)) return record;
    const next = clean({ ...record, [list]: [...record[list], id] });
    save(next);
    return next;
}

// The new-game moment of game `id` has played (main.js startCrate, as it
// starts: a tap that skips it counts too).
export function markMoment(id) {
    return mark('moments', id);
}

// The first-time demo of game `id` is over (main.js demoSeen: its word
// answered, correct or revealed).
export function markDemo(id) {
    return mark('demos', id);
}
