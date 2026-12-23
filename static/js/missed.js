// missed.js — the words the kid missed, per theme (BACKLOG B-208), so the
// next round of that theme brings them back (round.js pickRound), once the
// round's stage is the word's stage or a later one (human 2026-10-25).
// Persisted in localStorage `flip.missed.v1`, read and written only here,
// as stickers.js owns the sticker book. No DOM and no module state: every
// call reads the store, so a Django test runs this through node with a
// fake `globalThis.localStorage`.
//
// Shape { "<theme>": ["rabbit", ...] }, the oldest miss first; a word is
// in its theme's list at most once. Anything corrupt or missing (bad
// JSON, not an object, a theme whose value is not an array, non-string or
// empty entries, duplicates) is dropped on read, so the lists are always
// clean arrays of unique words.
//
// main.js records a round when it ends (the round-end screen): a word not
// checked correct (revealed, or a word left without a result, which
// onNext counts as wrong) goes to the end of the list, a word checked
// correct comes out, except in a recognition game (`counts: false`,
// BACKLOG B-233, games.js resultOf): recognizing a word is not spelling
// it, so a word on the list stays there, in its place, and comes back in
// a spelling game. A round left with the back button (B-201) keeps no
// results, so it records nothing. A sorting round's cards come from more
// than one theme (BACKLOG B-257): each result carries its word's `theme`
// and goes on that theme's list (byTheme).

import { keyOf } from './players.js';

// Kept per player (players.js keyOf: `flip.missed.v1@p1`).
export const KEY = 'flip.missed.v1';

// The store, or null. Reading `localStorage` itself can throw when the
// browser blocks storage.
function storage() {
    try {
        return globalThis.localStorage || null;
    } catch {
        return null;
    }
}

// Every theme's list, sanitised. Never throws; {} when there is no
// storage, no entry, or the entry cannot be parsed.
export function load() {
    const store = storage();
    let raw = null;
    try {
        raw = store ? store.getItem(keyOf(KEY)) : null;
    } catch {
        return {};
    }
    if (typeof raw !== 'string') return {};
    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return {};
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const lists = {};
    for (const [theme, words] of Object.entries(parsed)) {
        if (!Array.isArray(words)) continue;
        const clean = [...new Set(words.filter((w) => typeof w === 'string' && w !== ''))];
        if (clean.length) lists[theme] = clean;
    }
    return lists;
}

function save(lists) {
    const store = storage();
    if (!store) return;
    try {
        store.setItem(keyOf(KEY), JSON.stringify(lists));
    } catch {
        // quota or private mode: the game still plays, nothing to do
    }
}

// The missed words of `theme`, the oldest miss first ([] when none).
export function wordsFor(theme) {
    const words = load()[theme];
    return Array.isArray(words) ? words : [];
}

// A theme's list after a round (pure): `results` is the round's
// [{ word, correct, counts? }] (state.round.results). In round order, each
// word comes out of the list, and a word not checked correct goes back in
// at the end (the newest miss); a word checked correct in a recognition
// game (`counts: false`, BACKLOG B-233) keeps its place, as words the
// round did not play keep theirs. Returns a new array; `words` is not
// changed.
export function afterRound(words, results) {
    let list = Array.isArray(words) ? [...words] : [];
    for (const r of Array.isArray(results) ? results : []) {
        if (!r || typeof r.word !== 'string' || r.word === '') continue;
        if (r.correct && r.counts === false) continue;
        list = list.filter((w) => w !== r.word);
        if (!r.correct) list.push(r.word);
    }
    return list;
}

// A round's results by theme (pure; BACKLOG B-257): [[theme, results]],
// each result under its own `theme` when it has one (a sorting round's
// cards come from more than one theme), else under `theme`, the round's;
// the round's theme first, then the others in the order they come.
export function byTheme(theme, results) {
    const groups = new Map([[theme, []]]);
    for (const r of Array.isArray(results) ? results : []) {
        const own = r && typeof r.theme === 'string' && r.theme ? r.theme : theme;
        if (!groups.has(own)) groups.set(own, []);
        groups.get(own).push(r);
    }
    return [...groups.entries()];
}

// Record a finished round of `theme` (afterRound, each result on its own
// theme's list, byTheme) and return the round's theme's new list. Nothing
// is written when no list changes; a theme left empty is dropped.
export function record(theme, results) {
    if (typeof theme !== 'string' || !theme) return [];
    const lists = load();
    let changed = false;
    let own = [];
    for (const [name, list] of byTheme(theme, results)) {
        const before = lists[name] || [];
        const words = afterRound(before, list);
        if (name === theme) own = words;
        if (words.length === before.length && words.every((w, i) => w === before[i])) continue;
        changed = true;
        if (words.length) lists[name] = words;
        else delete lists[name];
    }
    if (changed) save(lists);
    return own;
}
