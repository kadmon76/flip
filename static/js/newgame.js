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
// wrong tap, pass or drop costs no bulb, bulbs.js afterCheck, as the
// tutorial word's; merge sorting's demo round's first wrong join, BACKLOG
// B-267), and `nextGame` (BACKLOG B-244: the game that beating a stage's
// boss will bring, for the small sealed crate on the next stage's bulb).

import { keyOf } from './players.js';
import { GAMES, CLASSIC, unlocked, playable } from './games.js';
import { stations, afterBoss } from './progress.js';

// Kept per player (players.js keyOf).
export const KEY = 'flip.newgame.v1';

// The games with a first-time demo on their first word (coach.js
// demoCoach: the runner's runnerCoach, BACKLOG B-241, the screw puzzle's
// screwCoach, B-237, the sorting bins' sortCoach, B-259, and the runner's
// letters mode's lettersCoach, B-263), or on their round's board until the
// kid's first join (merge sorting's mergeCoach, B-267), in GAMES order; a
// later game adds its id with its own.
export const DEMOS = ['runner', 'screw', 'sort', 'letters', 'merge'];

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
// given stays theirs when the table moves it to a later stage. A game
// counts only once it can play (games.js playable with `themes`, BACKLOG
// B-257: the sorting bins wait for two themes of solved words), so its
// crate never brings a game no round can play yet.
export function newGames(progress, themes, record, games = GAMES) {
    const had = clean(record, games).moments;
    const fresh = unlocked(progress, themes, games, had).filter((id) => id !== CLASSIC && !had.includes(id));
    return playable(fresh, progress, games, themes);
}

// The game that beating the boss of `stage` in `theme` will bring (BACKLOG
// B-244; pure): the first game, in `games` order, that games.js unlocked
// adds once that boss is beaten (progress.js afterBoss on the theme's
// progress in `progress`, progress.js load(), every theme's; `themes`,
// state.themes) and whose new-game moment is not in `record` (newgame.js's
// record) yet; null when there is none. So null on a stage whose boss
// does not wait (not cleared, or a replay of a cleared stage whose boss is
// beaten: the next stage is open already), on the theme's last stage (no
// next stage to open), for an unknown theme, and when the player already
// has the game (unlocked by another theme, or given before, its moment
// had), and for a game that cannot play with the progress after the boss
// (games.js playable, BACKLOG B-257: its crate comes later, newGames, once
// it can). main.js puts the small sealed crate on the round end's next
// stage bulb with it, stagemap.js on the stage map's next station.
export function nextGame(progress, themes, theme, stage, record, games = GAMES) {
    const all = progress && typeof progress === 'object' ? progress : {};
    const row = (Array.isArray(themes) ? themes : []).find((t) => t && t.name === theme);
    if (!row) return null;
    const list = stations(row.stages, all[theme]);
    const at = list.findIndex((s) => s.stage === stage);
    if (at === -1 || at === list.length - 1 || !list[at].boss) return null;
    const had = clean(record, games).moments;
    const before = unlocked(all, themes, games, had);
    const won = { ...all, [theme]: afterBoss(all[theme], stage, true).progress };
    const after = playable(unlocked(won, themes, games, had), won, games, themes);
    return after.find((id) => id !== CLASSIC && !before.includes(id) && !had.includes(id)) || null;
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
// wrong tap (the runner's wrong pass, BACKLOG B-241, and its letters
// mode's, B-263; the sorting bins' wrong drop or bin tap, B-259; the
// screw puzzle's first letter into the tray, which then does not make the
// word unclean, BACKLOG B-248: main.js passes the word's `trays`; merge
// sorting's demo round's first join when it is wrong, B-267: main.js
// passes the board's joins, as `demo` holds only until the kid's first
// join), the word's count before it 0.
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
// answered, correct or revealed; merge sorting's, BACKLOG B-267, at the
// kid's first join, mergeDemoOver).
export function markDemo(id) {
    return mark('demos', id);
}
